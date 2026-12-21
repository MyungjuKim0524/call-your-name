package com.gureumegidae.notification;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Cryptographic helpers for push subscriptions using JDK standard APIs only.
 * - SHA-256 hex hashing for endpoint lookup and manageToken verification (constant-time compare).
 * - AES-256-GCM encryption at rest for endpoint, p256dh, and auth capability fields.
 */
@Component
public class PushSecretCrypto {

    private static final String CIPHER_ALGO = "AES/GCM/NoPadding";
    private static final String VERSION_PREFIX = "v1:";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final int TOKEN_BYTES = 32;
    private static final int HASH_PREFIX_LEN = 8;

    private final SecretKeySpec secretKey;
    private final SecureRandom secureRandom = new SecureRandom();

    public PushSecretCrypto(@Value("${app.push.encryption-key:}") String base64Key) {
        if (base64Key == null || base64Key.isBlank()) {
            throw new IllegalStateException(
                    "PUSH_ENDPOINT_ENCRYPTION_KEY must be set to a Base64-encoded 32-byte key");
        }
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(base64Key.trim());
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("PUSH_ENDPOINT_ENCRYPTION_KEY must be valid Base64", ex);
        }
        if (keyBytes.length != 32) {
            throw new IllegalStateException("PUSH_ENDPOINT_ENCRYPTION_KEY must decode to exactly 32 bytes");
        }
        this.secretKey = new SecretKeySpec(keyBytes, "AES");
    }

    public String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    public String hashPrefix(String hexHash) {
        if (hexHash == null || hexHash.length() < HASH_PREFIX_LEN) {
            return "unknown";
        }
        return hexHash.substring(0, HASH_PREFIX_LEN);
    }

    public String generateManageToken() {
        byte[] tokenBytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(tokenBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
    }

    public boolean constantTimeHashEquals(String expectedHexHash, String candidateRawToken) {
        if (expectedHexHash == null || candidateRawToken == null || candidateRawToken.isBlank()) {
            return false;
        }
        String candidateHex = sha256Hex(candidateRawToken);
        return MessageDigest.isEqual(
                expectedHexHash.getBytes(StandardCharsets.US_ASCII),
                candidateHex.getBytes(StandardCharsets.US_ASCII));
    }

    public String encrypt(String plaintext) {
        try {
            byte[] iv = new byte[IV_BYTES];
            secureRandom.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(CIPHER_ALGO);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(TAG_BITS, iv));
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            return VERSION_PREFIX
                    + Base64.getEncoder().encodeToString(iv)
                    + ":"
                    + Base64.getEncoder().encodeToString(ciphertext);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Failed to encrypt subscription field", ex);
        }
    }

    public String decrypt(String encoded) {
        if (encoded == null || !encoded.startsWith(VERSION_PREFIX)) {
            throw new IllegalStateException("Unsupported ciphertext format");
        }
        String[] parts = encoded.substring(VERSION_PREFIX.length()).split(":", 2);
        if (parts.length != 2) {
            throw new IllegalStateException("Malformed ciphertext envelope");
        }
        try {
            byte[] iv = Base64.getDecoder().decode(parts[0]);
            byte[] ciphertext = Base64.getDecoder().decode(parts[1]);
            Cipher cipher = Cipher.getInstance(CIPHER_ALGO);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(TAG_BITS, iv));
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException ex) {
            throw new IllegalStateException("Failed to decrypt subscription field", ex);
        }
    }
}
