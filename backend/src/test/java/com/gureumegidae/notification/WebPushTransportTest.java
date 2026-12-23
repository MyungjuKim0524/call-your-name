package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

/**
 * VAPID (RFC 8292) header and encrypted transport mode against a local JDK HTTP server (V2-P3-04 G2, D-028).
 * Never targets a real push service.
 */
class WebPushTransportTest {

    private static final Base64.Encoder E = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder D = Base64.getUrlDecoder();
    private static final Instant NOW = Instant.parse("2026-12-23T12:00:00Z");

    record VapidKeys(String publicKey, String privateKey, ECPublicKey ecPublic) {
    }

    static VapidKeys newVapidKeys() {
        KeyPair pair = WebPushCrypto.generateKeyPair();
        byte[] d = ((ECPrivateKey) pair.getPrivate()).getS().toByteArray();
        byte[] scalar = new byte[32];
        int copy = Math.min(d.length, 32);
        System.arraycopy(d, d.length - copy, scalar, 32 - copy, copy);
        ECPublicKey pub = (ECPublicKey) pair.getPublic();
        return new VapidKeys(E.encodeToString(WebPushCrypto.encodePoint(pub)), E.encodeToString(scalar), pub);
    }

    @Test
    void vapidAudienceOmitsExplicitDefaultPort() {
        assertEquals("https://push.example.test", VapidSigner.origin(URI.create("https://push.example.test:443/send")));
        assertEquals("http://localhost", VapidSigner.origin(URI.create("http://localhost:80/send")));
    }

    @Test
    void transportReturnsAfterHeadersWhileResponseBodyIsPending() throws Exception {
        CountDownLatch releaseBody = new CountDownLatch(1);
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/push", exchange -> {
            try {
                exchange.getRequestBody().readAllBytes();
                exchange.sendResponseHeaders(201, 1);
                if (releaseBody.await(15, TimeUnit.SECONDS)) {
                    exchange.getResponseBody().write(0);
                }
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            } finally {
                exchange.close();
            }
        });
        server.start();
        try (var caller = Executors.newSingleThreadExecutor()) {
            try {
                var transport = new JdkHttpPushTransport(new DispatchProperties(), null, true, Clock.systemUTC());
                var request = new PushTransport.PushSendRequest(
                        "http://127.0.0.1:" + server.getAddress().getPort() + "/push", "", "", "daily.gentle.1", "test");
                assertEquals(PushTransport.Outcome.ACCEPTED_2XX,
                        caller.submit(() -> transport.send(request)).get(5, TimeUnit.SECONDS).outcome());
            } finally {
                releaseBody.countDown();
            }
        } finally {
            server.stop(0);
        }
    }

    @Test
    void vapidHeaderIsSignedEs256JwtWithOriginAudienceAndBoundedExpiry() throws Exception {
        VapidKeys keys = newVapidKeys();
        VapidSigner signer = new VapidSigner(keys.publicKey(), keys.privateKey(), "https://gureume-gidae.vercel.app");

        String header = signer.authorizationHeader(URI.create("https://push.example.test:8443/send/abc?x=1"), NOW);
        assertTrue(header.startsWith("vapid t="));
        String[] parts = header.substring("vapid t=".length()).split(", k=");
        assertEquals(keys.publicKey(), parts[1]);

        String[] jwt = parts[0].split("\\.");
        assertEquals(3, jwt.length);
        assertEquals("{\"typ\":\"JWT\",\"alg\":\"ES256\"}", new String(D.decode(jwt[0]), StandardCharsets.UTF_8));
        String claims = new String(D.decode(jwt[1]), StandardCharsets.UTF_8);
        assertTrue(claims.contains("\"aud\":\"https://push.example.test:8443\""), claims);
        assertTrue(claims.contains("\"sub\":\"https://gureume-gidae.vercel.app\""), claims);
        long exp = NOW.plus(VapidSigner.TOKEN_TTL).getEpochSecond();
        assertTrue(claims.contains("\"exp\":" + exp), claims);
        assertTrue(exp - NOW.getEpochSecond() <= 24 * 3600, "RFC 8292: exp within 24h");

        byte[] sig = D.decode(jwt[2]);
        assertEquals(64, sig.length, "JOSE ES256 signature is r||s (64 bytes)");
        Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
        verifier.initVerify(keys.ecPublic());
        verifier.update((jwt[0] + "." + jwt[1]).getBytes(StandardCharsets.US_ASCII));
        assertTrue(verifier.verify(sig));
    }

    @Test
    void rejectsMismatchedOrInvalidVapidConfiguration() {
        VapidKeys a = newVapidKeys();
        VapidKeys b = newVapidKeys();
        assertThrows(IllegalStateException.class, () -> new VapidSigner(a.publicKey(), b.privateKey(), "https://x.test"));
        assertThrows(IllegalStateException.class, () -> new VapidSigner(a.publicKey(), a.privateKey(), "http://x.test"));
        assertThrows(IllegalStateException.class, () -> new VapidSigner(a.publicKey(), a.privateKey(), "x@example.test"));
        assertThrows(IllegalStateException.class, () -> new VapidSigner("not-a-key", a.privateKey(), "https://x.test"));
        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> new VapidSigner(a.publicKey(), b.privateKey(), "https://x.test"));
        assertFalse(ex.getMessage().contains(b.privateKey()), "key material must not leak into messages");

        // Fail closed: public key without private key in non-local mode.
        assertThrows(IllegalStateException.class,
                () -> JdkHttpPushTransport.createSigner(a.publicKey(), "", "https://x.test", false));
        assertNull(JdkHttpPushTransport.createSigner(a.publicKey(), "", "https://x.test", true));
        assertNull(JdkHttpPushTransport.createSigner("", "", "https://x.test", false));
        assertThrows(IllegalStateException.class,
                () -> JdkHttpPushTransport.createSigner("", a.privateKey(), "https://x.test", false));
    }

    @Test
    void encryptedModeSendsAes128gcmWithVapidAndNoDeliveryId() throws Exception {
        VapidKeys vapid = newVapidKeys();
        KeyPair ua = WebPushCrypto.generateKeyPair();
        byte[] uaPublic = WebPushCrypto.encodePoint((ECPublicKey) ua.getPublic());
        byte[] auth = new byte[16];
        new java.security.SecureRandom().nextBytes(auth);

        List<Map<String, List<String>>> headers = new CopyOnWriteArrayList<>();
        List<byte[]> bodies = new CopyOnWriteArrayList<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/push", exchange -> {
            headers.add(Map.copyOf(exchange.getRequestHeaders()));
            bodies.add(exchange.getRequestBody().readAllBytes());
            exchange.sendResponseHeaders(201, -1);
            exchange.close();
        });
        server.start();
        try {
            JdkHttpPushTransport transport = new JdkHttpPushTransport(
                    new DispatchProperties(),
                    new VapidSigner(vapid.publicKey(), vapid.privateKey(), "https://gureume-gidae.vercel.app"),
                    false,
                    Clock.fixed(NOW, ZoneOffset.UTC));
            String endpoint = "http://127.0.0.1:" + server.getAddress().getPort() + "/push/sub-1";

            PushTransport.PushSendResult result = transport.send(new PushTransport.PushSendRequest(
                    endpoint, E.encodeToString(uaPublic), E.encodeToString(auth), "daily.gentle.1", "delivery-canary-id"));

            assertEquals(PushTransport.Outcome.ACCEPTED_2XX, result.outcome());
            assertEquals(1, bodies.size());
            Map<String, List<String>> h = headers.get(0);
            assertEquals("aes128gcm", h.get("Content-encoding").get(0));
            assertEquals("application/octet-stream", h.get("Content-type").get(0));
            assertEquals("3600", h.get("Ttl").get(0));
            assertTrue(h.get("Authorization").get(0).startsWith("vapid t="));
            assertTrue(h.get("Authorization").get(0).endsWith(", k=" + vapid.publicKey()));
            assertFalse(h.containsKey("X-delivery-id"), "delivery id must not be sent to external push services");

            byte[] plaintext = WebPushCryptoTest.decrypt(bodies.get(0), ua.getPrivate(), uaPublic, auth);
            assertArrayEquals("{\"messageCode\":\"daily.gentle.1\"}".getBytes(StandardCharsets.UTF_8), plaintext);
            String raw = new String(bodies.get(0), StandardCharsets.ISO_8859_1);
            assertFalse(raw.contains("messageCode"), "payload must not travel in plaintext");
        } finally {
            server.stop(0);
        }
    }

    @Test
    void invalidStoredKeyFailsBeforeNetworkAndMissingConfigFailsClosed() throws Exception {
        VapidKeys vapid = newVapidKeys();
        AtomicInteger hits = new AtomicInteger();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/push", exchange -> {
            hits.incrementAndGet();
            exchange.sendResponseHeaders(201, -1);
            exchange.close();
        });
        server.start();
        try {
            String endpoint = "http://127.0.0.1:" + server.getAddress().getPort() + "/push/sub-1";
            JdkHttpPushTransport encrypted = new JdkHttpPushTransport(
                    new DispatchProperties(),
                    new VapidSigner(vapid.publicKey(), vapid.privateKey(), "https://x.test"),
                    false,
                    Clock.fixed(NOW, ZoneOffset.UTC));
            PushTransport.PushSendResult bad = encrypted.send(new PushTransport.PushSendRequest(
                    endpoint, E.encodeToString(new byte[65]), E.encodeToString(new byte[16]), "daily.gentle.1", "d1"));
            assertEquals(PushTransport.Outcome.PERMANENT_4XX, bad.outcome());
            assertNull(bad.httpStatus());
            assertEquals("PAYLOAD_ENCRYPTION_FAILED", bad.reasonCode());

            JdkHttpPushTransport unconfigured = new JdkHttpPushTransport(
                    new DispatchProperties(), null, false, Clock.fixed(NOW, ZoneOffset.UTC));
            PushTransport.PushSendResult blocked = unconfigured.send(new PushTransport.PushSendRequest(
                    endpoint, vapid.publicKey(), E.encodeToString(new byte[16]), "daily.gentle.1", "d2"));
            assertEquals(PushTransport.Outcome.PERMANENT_4XX, blocked.outcome());
            assertEquals("PUSH_NOT_CONFIGURED", blocked.reasonCode());

            assertEquals(0, hits.get(), "no network call for local pre-send failures");

            JdkHttpPushTransport localPlain = new JdkHttpPushTransport(
                    new DispatchProperties(), null, true, Clock.fixed(NOW, ZoneOffset.UTC));
            assertEquals(PushTransport.Outcome.ACCEPTED_2XX, localPlain.send(new PushTransport.PushSendRequest(
                    endpoint, vapid.publicKey(), E.encodeToString(new byte[16]), "daily.gentle.1", "d3")).outcome());
            assertEquals(1, hits.get());
        } finally {
            server.stop(0);
        }
    }
}
