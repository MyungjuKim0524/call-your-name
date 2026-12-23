package com.gureumegidae.notification;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;

/**
 * VAPID (RFC 8292) authorization header builder using ES256 (P-256 + SHA-256), pure JDK 21 (D-028).
 *
 * <p>Key format follows the common Web Push convention: base64url public key = 65-byte uncompressed point,
 * base64url private key = 32-byte scalar. The pair is verified at construction (sign → verify) so a mismatch
 * fails at startup instead of on every send. Keys and JWTs are never logged.
 */
final class VapidSigner {

    static final Duration TOKEN_TTL = Duration.ofHours(12); // RFC 8292 §2: exp must be ≤ 24h ahead

    private static final Base64.Encoder B64URL = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64URL_DEC = Base64.getUrlDecoder();
    private static final String JWT_HEADER = B64URL.encodeToString(
            "{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));

    private final ECPrivateKey privateKey;
    private final ECPublicKey publicKey;
    private final String publicKeyB64;
    private final String subject;

    VapidSigner(String publicKeyB64, String privateKeyB64, String subject) {
        if (publicKeyB64 == null || publicKeyB64.isBlank() || privateKeyB64 == null || privateKeyB64.isBlank()) {
            throw new IllegalStateException("VAPID public and private keys are both required");
        }
        String trimmedSubject = subject == null ? "" : subject.trim();
        String lowered = trimmedSubject.toLowerCase(Locale.ROOT);
        if (!(lowered.startsWith("mailto:") || lowered.startsWith("https://")) || trimmedSubject.contains("\"")) {
            throw new IllegalStateException("VAPID subject must be a mailto: or https: URI");
        }
        try {
            this.publicKey = WebPushCrypto.decodePublicKey(B64URL_DEC.decode(publicKeyB64.trim()));
            this.privateKey = WebPushCrypto.decodePrivateKey(B64URL_DEC.decode(privateKeyB64.trim()));
            this.publicKeyB64 = B64URL.encodeToString(WebPushCrypto.encodePoint(publicKey));
            this.subject = trimmedSubject;
            verifyPair();
        } catch (GeneralSecurityException | IllegalArgumentException ex) {
            // Do not include key material in the message.
            throw new IllegalStateException("Invalid VAPID key configuration");
        }
    }

    /** Returns {@code vapid t=<jwt>, k=<publicKey>} for the endpoint's origin. */
    String authorizationHeader(URI endpoint, Instant now) {
        String audience = origin(endpoint);
        long exp = now.plus(TOKEN_TTL).getEpochSecond();
        String claims = "{\"aud\":\"" + audience + "\",\"exp\":" + exp + ",\"sub\":\"" + subject + "\"}";
        String signingInput = JWT_HEADER + "." + B64URL.encodeToString(claims.getBytes(StandardCharsets.UTF_8));
        try {
            Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
            signature.initSign(privateKey);
            signature.update(signingInput.getBytes(StandardCharsets.US_ASCII));
            String jwt = signingInput + "." + B64URL.encodeToString(signature.sign());
            return "vapid t=" + jwt + ", k=" + publicKeyB64;
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("VAPID signing failed", ex);
        }
    }

    ECPublicKey publicKey() {
        return publicKey;
    }

    static String origin(URI endpoint) {
        String scheme = endpoint.getScheme();
        String host = endpoint.getHost();
        if (scheme == null || host == null) {
            throw new IllegalArgumentException("Endpoint has no origin");
        }
        int port = endpoint.getPort();
        String origin = scheme.toLowerCase(Locale.ROOT) + "://" + host.toLowerCase(Locale.ROOT);
        boolean defaultPort = ("https".equalsIgnoreCase(scheme) && port == 443)
                || ("http".equalsIgnoreCase(scheme) && port == 80);
        return port == -1 || defaultPort ? origin : origin + ":" + port;
    }

    private void verifyPair() throws GeneralSecurityException {
        byte[] probe = "vapid-key-pair-check".getBytes(StandardCharsets.US_ASCII);
        Signature signer = Signature.getInstance("SHA256withECDSAinP1363Format");
        signer.initSign(privateKey);
        signer.update(probe);
        byte[] sig = signer.sign();
        Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
        verifier.initVerify(publicKey);
        verifier.update(probe);
        if (!verifier.verify(sig)) {
            throw new GeneralSecurityException("VAPID key pair mismatch");
        }
    }
}
