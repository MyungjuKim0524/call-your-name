package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.PrivateKey;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;

/**
 * RFC 8291 Appendix A test vector (independent oracle) + receiver-side round trip (V2-P3-04 G2, D-028).
 * Source: https://www.rfc-editor.org/rfc/rfc8291.txt Appendix A (fetched 2026-12-23).
 */
class WebPushCryptoTest {

    private static final Base64.Decoder D = Base64.getUrlDecoder();
    private static final Base64.Encoder E = Base64.getUrlEncoder().withoutPadding();

    // RFC 8291 Appendix A
    static final String PLAINTEXT = "V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24";
    static final String AS_PUBLIC =
            "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    static final String AS_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
    static final String UA_PUBLIC =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    static final String UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
    static final String SALT = "DGv6ra1nlYgDCS1FRnbzlw";
    static final String AUTH_SECRET = "BTBZMqHH6r4Tts7J_aSIgg";
    static final String HEADER =
            "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    static final String CIPHERTEXT =
            "8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ";

    @Test
    void matchesRfc8291AppendixAVector() throws Exception {
        assertEquals("When I grow up, I want to be a watermelon", new String(D.decode(PLAINTEXT), StandardCharsets.UTF_8));
        KeyPair asKeyPair = new KeyPair(
                WebPushCrypto.decodePublicKey(D.decode(AS_PUBLIC)),
                WebPushCrypto.decodePrivateKey(D.decode(AS_PRIVATE)));

        byte[] message = WebPushCrypto.encrypt(
                D.decode(UA_PUBLIC), D.decode(AUTH_SECRET), D.decode(PLAINTEXT), asKeyPair, D.decode(SALT));

        byte[] header = D.decode(HEADER);
        byte[] ciphertext = D.decode(CIPHERTEXT);
        assertEquals(86, header.length);
        assertEquals(HEADER, E.encodeToString(Arrays.copyOfRange(message, 0, header.length)));
        assertEquals(CIPHERTEXT, E.encodeToString(Arrays.copyOfRange(message, header.length, message.length)));
    }

    @Test
    void randomEphemeralMessagesDecryptOnReceiverSide() throws Exception {
        KeyPair ua = WebPushCrypto.generateKeyPair();
        byte[] uaPublic = WebPushCrypto.encodePoint((ECPublicKey) ua.getPublic());
        byte[] auth = new byte[16];
        new java.security.SecureRandom().nextBytes(auth);
        byte[] plaintext = "{\"messageCode\":\"daily.gentle.1\"}".getBytes(StandardCharsets.UTF_8);

        byte[] first = WebPushCrypto.encrypt(uaPublic, auth, plaintext);
        byte[] second = WebPushCrypto.encrypt(uaPublic, auth, plaintext);
        assertNotEquals(E.encodeToString(first), E.encodeToString(second), "salt/ephemeral key must differ per message");

        assertArrayEquals(plaintext, decrypt(first, ua.getPrivate(), uaPublic, auth));
        assertArrayEquals(plaintext, decrypt(second, ua.getPrivate(), uaPublic, auth));
    }

    @Test
    void rfcVectorAlsoDecryptsWithUserAgentPrivateKey() throws Exception {
        byte[] message = concat(D.decode(HEADER), D.decode(CIPHERTEXT));
        byte[] plaintext = decrypt(
                message, WebPushCrypto.decodePrivateKey(D.decode(UA_PRIVATE)), D.decode(UA_PUBLIC), D.decode(AUTH_SECRET));
        assertArrayEquals(D.decode(PLAINTEXT), plaintext);
    }

    @Test
    void rejectsInvalidKeys() {
        byte[] auth = new byte[16];
        byte[] notOnCurve = new byte[65];
        notOnCurve[0] = 0x04;
        notOnCurve[64] = 0x01;
        assertThrows(IllegalArgumentException.class, () -> WebPushCrypto.encrypt(new byte[64], auth, new byte[1]));
        assertThrows(IllegalArgumentException.class,
                () -> WebPushCrypto.encrypt(D.decode(UA_PUBLIC), new byte[15], new byte[1]));
        assertThrows(IllegalStateException.class, () -> WebPushCrypto.encrypt(notOnCurve, auth, new byte[1]));
        assertThrows(IllegalArgumentException.class,
                () -> WebPushCrypto.encrypt(D.decode(UA_PUBLIC), auth, new byte[5000]));
    }

    /** Receiver-side aes128gcm decryption (RFC 8291 §3.4 / RFC 8188), single record. */
    static byte[] decrypt(byte[] message, PrivateKey uaPrivate, byte[] uaPublic, byte[] auth) throws Exception {
        ByteBuffer buffer = ByteBuffer.wrap(message);
        byte[] salt = new byte[16];
        buffer.get(salt);
        int rs = buffer.getInt();
        assertEquals(WebPushCrypto.RECORD_SIZE, rs);
        int idLen = buffer.get() & 0xff;
        byte[] asPublic = new byte[idLen];
        buffer.get(asPublic);
        byte[] ciphertext = new byte[buffer.remaining()];
        buffer.get(ciphertext);

        KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
        agreement.init(uaPrivate);
        agreement.doPhase(WebPushCrypto.decodePublicKey(asPublic), true);
        byte[] ecdh = agreement.generateSecret();

        byte[] prkKey = WebPushCrypto.hmac(auth, ecdh);
        byte[] keyInfo = concat("WebPush: info\0".getBytes(StandardCharsets.US_ASCII), uaPublic, asPublic, new byte[] {1});
        byte[] ikm = WebPushCrypto.hmac(prkKey, keyInfo);
        byte[] prk = WebPushCrypto.hmac(salt, ikm);
        byte[] cek = Arrays.copyOf(WebPushCrypto.hmac(prk,
                concat("Content-Encoding: aes128gcm\0".getBytes(StandardCharsets.US_ASCII), new byte[] {1})), 16);
        byte[] nonce = Arrays.copyOf(WebPushCrypto.hmac(prk,
                concat("Content-Encoding: nonce\0".getBytes(StandardCharsets.US_ASCII), new byte[] {1})), 12);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] padded = cipher.doFinal(ciphertext);
        int end = padded.length - 1;
        while (end >= 0 && padded[end] == 0) {
            end--;
        }
        assertEquals(0x02, padded[end], "last record delimiter");
        return Arrays.copyOf(padded, end);
    }

    static byte[] concat(byte[]... parts) {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        for (byte[] p : parts) {
            out.writeBytes(p);
        }
        return out.toByteArray();
    }
}
