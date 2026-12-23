package com.gureumegidae.notification;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPrivateKeySpec;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Web Push message encryption (RFC 8291) using the "aes128gcm" content coding (RFC 8188).
 * Pure JDK 21 (java.security / javax.crypto) — no third-party dependency (D-028).
 *
 * <p>Only a single record is produced (payload is a tiny {@code {"messageCode":"..."}} JSON, NTF-05).
 * Key material and plaintext are never logged.
 */
final class WebPushCrypto {

    static final int RECORD_SIZE = 4096;
    private static final int SALT_LENGTH = 16;
    private static final int UNCOMPRESSED_POINT_LENGTH = 65;
    private static final int AUTH_SECRET_LENGTH = 16;
    private static final int TAG_LENGTH_BITS = 128;
    private static final byte[] KEY_INFO_PREFIX = "WebPush: info\0".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] CEK_INFO = "Content-Encoding: aes128gcm\0".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] NONCE_INFO = "Content-Encoding: nonce\0".getBytes(StandardCharsets.US_ASCII);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final ECParameterSpec P256 = loadP256();

    private WebPushCrypto() {
    }

    /** Encrypts with a fresh ephemeral key pair and random salt. */
    static byte[] encrypt(byte[] uaPublic, byte[] authSecret, byte[] plaintext) {
        byte[] salt = new byte[SALT_LENGTH];
        RANDOM.nextBytes(salt);
        return encrypt(uaPublic, authSecret, plaintext, generateKeyPair(), salt);
    }

    /** Deterministic variant for RFC 8291 Appendix A test vectors. */
    static byte[] encrypt(byte[] uaPublic, byte[] authSecret, byte[] plaintext, KeyPair asKeyPair, byte[] salt) {
        if (uaPublic == null || uaPublic.length != UNCOMPRESSED_POINT_LENGTH || uaPublic[0] != 0x04) {
            throw new IllegalArgumentException("Invalid user agent public key");
        }
        if (authSecret == null || authSecret.length != AUTH_SECRET_LENGTH) {
            throw new IllegalArgumentException("Invalid auth secret");
        }
        if (salt == null || salt.length != SALT_LENGTH) {
            throw new IllegalArgumentException("Invalid salt");
        }
        // Single record: header(86) + plaintext + delimiter(1) + tag(16) must fit in rs.
        if (plaintext.length + 1 + 16 > RECORD_SIZE - 86) {
            throw new IllegalArgumentException("Payload too large");
        }
        try {
            byte[] asPublic = encodePoint((ECPublicKey) asKeyPair.getPublic());

            KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
            agreement.init(asKeyPair.getPrivate());
            agreement.doPhase(decodePublicKey(uaPublic), true);
            byte[] ecdhSecret = agreement.generateSecret();

            // RFC 8291 §3.3-3.4
            byte[] prkKey = hmac(authSecret, ecdhSecret);
            byte[] keyInfo = concat(KEY_INFO_PREFIX, uaPublic, asPublic, new byte[] {0x01});
            byte[] ikm = hmac(prkKey, keyInfo);

            // RFC 8188 §2.2-2.3
            byte[] prk = hmac(salt, ikm);
            byte[] cek = Arrays.copyOf(hmac(prk, concat(CEK_INFO, new byte[] {0x01})), 16);
            byte[] nonce = Arrays.copyOf(hmac(prk, concat(NONCE_INFO, new byte[] {0x01})), 12);

            byte[] padded = Arrays.copyOf(plaintext, plaintext.length + 1);
            padded[plaintext.length] = 0x02; // last-record delimiter, no padding

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(TAG_LENGTH_BITS, nonce));
            byte[] ciphertext = cipher.doFinal(padded);

            ByteBuffer header = ByteBuffer.allocate(SALT_LENGTH + 4 + 1 + asPublic.length);
            header.put(salt).putInt(RECORD_SIZE).put((byte) asPublic.length).put(asPublic);
            return concat(header.array(), ciphertext);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Web Push encryption failed", ex);
        }
    }

    static KeyPair generateKeyPair() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(new ECGenParameterSpec("secp256r1"), RANDOM);
            return generator.generateKeyPair();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("EC key generation failed", ex);
        }
    }

    static ECPublicKey decodePublicKey(byte[] uncompressed) throws GeneralSecurityException {
        if (uncompressed.length != UNCOMPRESSED_POINT_LENGTH || uncompressed[0] != 0x04) {
            throw new GeneralSecurityException("Invalid uncompressed P-256 point");
        }
        BigInteger x = new BigInteger(1, Arrays.copyOfRange(uncompressed, 1, 33));
        BigInteger y = new BigInteger(1, Arrays.copyOfRange(uncompressed, 33, 65));
        // KeyFactory rejects points that are not on the curve.
        return (ECPublicKey) KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), P256));
    }

    static java.security.interfaces.ECPrivateKey decodePrivateKey(byte[] scalar) throws GeneralSecurityException {
        if (scalar.length != 32) {
            throw new GeneralSecurityException("Invalid P-256 private key length");
        }
        return (java.security.interfaces.ECPrivateKey) KeyFactory.getInstance("EC")
                .generatePrivate(new ECPrivateKeySpec(new BigInteger(1, scalar), P256));
    }

    static byte[] encodePoint(ECPublicKey key) {
        byte[] out = new byte[UNCOMPRESSED_POINT_LENGTH];
        out[0] = 0x04;
        writeFixed(key.getW().getAffineX(), out, 1);
        writeFixed(key.getW().getAffineY(), out, 33);
        return out;
    }

    private static void writeFixed(BigInteger value, byte[] out, int offset) {
        byte[] raw = value.toByteArray();
        int copy = Math.min(raw.length, 32);
        System.arraycopy(raw, raw.length - copy, out, offset + 32 - copy, copy);
    }

    static byte[] hmac(byte[] key, byte[] data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data);
    }

    private static byte[] concat(byte[]... parts) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.writeBytes(part);
        }
        return out.toByteArray();
    }

    private static ECParameterSpec loadP256() {
        try {
            AlgorithmParameters parameters = AlgorithmParameters.getInstance("EC");
            parameters.init(new ECGenParameterSpec("secp256r1"));
            return parameters.getParameterSpec(ECParameterSpec.class);
        } catch (GeneralSecurityException ex) {
            throw new ExceptionInInitializerError(ex);
        }
    }
}
