package com.gureumegidae.notification;

import java.io.IOException;
import java.io.InputStream;
import java.net.ConnectException;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * JDK 21 HttpClient implementation of PushTransport (zero third-party dependencies).
 * - Sends minimal JSON payload {"messageCode":"..."} only (R19, NTF-05).
 * - Production mode (D-028): when a VAPID key pair is configured the payload is encrypted with
 *   RFC 8291 "aes128gcm" and authorized with an RFC 8292 VAPID header. No delivery id is sent to the push service.
 * - Local mode: without VAPID keys, plaintext delivery is allowed only when
 *   {@code app.push.allow-insecure-endpoint=true} (local fake push server). Otherwise sending fails closed
 *   before any network call.
 * - Never includes raw exception messages or endpoint URLs in results or logs (QA11).
 * - Distinguishes pre-send failures (safe retry) from post-send read timeouts/EOF (D-027 Option A).
 */
@Component
public class JdkHttpPushTransport implements PushTransport {

    private final HttpClient httpClient;
    private final Duration requestTimeout;
    private final VapidSigner vapidSigner;
    private final boolean allowPlaintextLocal;
    private final Clock clock;

    @Autowired
    public JdkHttpPushTransport(
            DispatchProperties properties,
            @Value("${app.push.vapid-public-key:}") String vapidPublicKey,
            @Value("${app.push.vapid-private-key:}") String vapidPrivateKey,
            @Value("${app.push.vapid-subject:https://gureume-gidae.vercel.app}") String vapidSubject,
            @Value("${app.push.allow-insecure-endpoint:false}") boolean allowInsecureEndpoint) {
        this(properties, createSigner(vapidPublicKey, vapidPrivateKey, vapidSubject, allowInsecureEndpoint),
                allowInsecureEndpoint, Clock.systemUTC());
    }

    JdkHttpPushTransport(DispatchProperties properties, VapidSigner vapidSigner, boolean allowInsecureEndpoint, Clock clock) {
        this.vapidSigner = vapidSigner;
        this.allowPlaintextLocal = vapidSigner == null && allowInsecureEndpoint;
        this.clock = clock;
        this.requestTimeout = properties.getHttpRequestTimeout();
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(properties.getHttpConnectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    @Override
    public PushSendResult send(PushSendRequest request) {
        URI uri;
        try {
            uri = URI.create(request.endpoint());
        } catch (IllegalArgumentException ex) {
            return PushSendResult.permanent4xx(400);
        }

        String escapedCode = request.messageCode().replace("\"", "").replace("\\", "");
        byte[] payload = ("{\"messageCode\":\"" + escapedCode + "\"}").getBytes(StandardCharsets.UTF_8);

        HttpRequest.Builder builder = HttpRequest.newBuilder(uri)
                .timeout(requestTimeout)
                .header("TTL", "3600");
        if (vapidSigner != null) {
            byte[] body;
            String authorization;
            try {
                Base64.Decoder decoder = Base64.getUrlDecoder();
                body = WebPushCrypto.encrypt(
                        decoder.decode(request.p256dh()), decoder.decode(request.auth()), payload);
                authorization = vapidSigner.authorizationHeader(uri, clock.instant());
            } catch (RuntimeException ex) {
                // Pre-send local failure (invalid stored key / endpoint): retrying cannot help.
                return PushSendResult.permanentLocal("PAYLOAD_ENCRYPTION_FAILED");
            }
            builder.header("Content-Type", "application/octet-stream")
                    .header("Content-Encoding", "aes128gcm")
                    .header("Urgency", "normal")
                    .header("Authorization", authorization)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body));
        } else if (allowPlaintextLocal) {
            builder.header("Content-Type", "application/json")
                    .header("X-Delivery-Id", request.deliveryId())
                    .POST(HttpRequest.BodyPublishers.ofByteArray(payload));
        } else {
            return PushSendResult.permanentLocal("PUSH_NOT_CONFIGURED");
        }
        HttpRequest httpRequest = builder.build();

        try {
            HttpResponse<InputStream> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofInputStream());
            // The status and headers determine the outcome. Do not wait for an unused body.
            try {
                response.body().close();
            } catch (IOException ignored) {
                // The response status is already known.
            }
            int status = response.statusCode();
            if (status >= 200 && status < 300) {
                return PushSendResult.accepted(status);
            }
            if (status == 429) {
                String retryAfter = response.headers().firstValue("Retry-After").orElse(null);
                return PushSendResult.retryableHttp(status, retryAfter, "HTTP_429");
            }
            if (status == 404 || status == 410) {
                return PushSendResult.expired(status);
            }
            if (status >= 500) {
                String retryAfter = response.headers().firstValue("Retry-After").orElse(null);
                return PushSendResult.retryableHttp(status, retryAfter, "HTTP_5XX");
            }
            return PushSendResult.permanent4xx(status);
        } catch (HttpConnectTimeoutException | ConnectException ex) {
            return PushSendResult.preSendError();
        } catch (HttpTimeoutException ex) {
            return PushSendResult.ambiguousIo("READ_TIMEOUT");
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return PushSendResult.ambiguousIo("OUTCOME_AMBIGUOUS_NO_RETRY");
        } catch (IOException ex) {
            if (hasPreSendCause(ex)) {
                return PushSendResult.preSendError();
            }
            return PushSendResult.ambiguousIo("OUTCOME_AMBIGUOUS_NO_RETRY");
        }
    }

    static VapidSigner createSigner(
            String publicKey, String privateKey, String subject, boolean allowInsecureEndpoint) {
        boolean hasPublic = publicKey != null && !publicKey.isBlank();
        boolean hasPrivate = privateKey != null && !privateKey.isBlank();
        if (hasPrivate) {
            return new VapidSigner(publicKey, privateKey, subject);
        }
        if (hasPublic && !allowInsecureEndpoint) {
            // Fail closed: subscriptions would be created for a key we cannot sign with.
            throw new IllegalStateException("VAPID_PRIVATE_KEY is required when VAPID_PUBLIC_KEY is configured");
        }
        return null;
    }

    private boolean hasPreSendCause(Throwable error) {
        Throwable cursor = error;
        int depth = 0;
        while (cursor != null && depth < 6) {
            if (cursor instanceof UnknownHostException
                    || cursor instanceof ConnectException
                    || cursor instanceof HttpConnectTimeoutException) {
                return true;
            }
            cursor = cursor.getCause();
            depth++;
        }
        return false;
    }
}
