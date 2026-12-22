package com.gureumegidae.notification;

import java.io.IOException;
import java.net.ConnectException;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.stereotype.Component;

/**
 * JDK 21 HttpClient implementation of PushTransport (zero third-party dependencies).
 * - Sends minimal JSON payload {"messageCode":"..."} only (R19, NTF-05).
 * - Never includes raw exception messages or endpoint URLs in results or logs (QA11).
 * - Distinguishes pre-send failures (safe retry) from post-send read timeouts/EOF (D-027 Option A).
 */
@Component
public class JdkHttpPushTransport implements PushTransport {

    private final HttpClient httpClient;
    private final Duration requestTimeout;

    public JdkHttpPushTransport(DispatchProperties properties) {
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

        String escapedCode = request.messageCode().replace("\"", "");
        String payload = "{\"messageCode\":\"" + escapedCode + "\"}";

        HttpRequest httpRequest = HttpRequest.newBuilder(uri)
                .timeout(requestTimeout)
                .header("Content-Type", "application/json")
                .header("TTL", "3600")
                .header("X-Delivery-Id", request.deliveryId())
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();

        try {
            HttpResponse<Void> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.discarding());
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
