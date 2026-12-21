package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class PushSecretCryptoTest {

    private static final String TEST_KEY = Base64.getEncoder().encodeToString(new byte[32]);

    @Test
    void rejectsMissingOrWrongLengthKey() {
        assertThrows(IllegalStateException.class, () -> new PushSecretCrypto(""));
        assertThrows(IllegalStateException.class, () -> new PushSecretCrypto("not-base64!!!"));
        String shortKey = Base64.getEncoder().encodeToString(new byte[16]);
        assertThrows(IllegalStateException.class, () -> new PushSecretCrypto(shortKey));
    }

    @Test
    void encryptsWithUniqueIvAndDecryptsAccurately() {
        PushSecretCrypto crypto = new PushSecretCrypto(TEST_KEY);
        String endpoint = "https://fcm.googleapis.com/fcm/send/canary-endpoint-value";

        String ct1 = crypto.encrypt(endpoint);
        String ct2 = crypto.encrypt(endpoint);
        assertNotEquals(ct1, ct2);
        assertFalse(ct1.contains(endpoint));
        assertTrue(ct1.startsWith("v1:"));
        assertEquals(endpoint, crypto.decrypt(ct1));
        assertEquals(endpoint, crypto.decrypt(ct2));

        byte[] otherKeyBytes = new byte[32];
        otherKeyBytes[0] = 1;
        PushSecretCrypto other = new PushSecretCrypto(Base64.getEncoder().encodeToString(otherKeyBytes));
        assertThrows(IllegalStateException.class, () -> other.decrypt(ct1));
    }

    @Test
    void hashesAndComparesManageTokensInConstantTime() {
        PushSecretCrypto crypto = new PushSecretCrypto(TEST_KEY);
        String token = crypto.generateManageToken();
        assertTrue(token.length() >= 40);

        String hash = crypto.sha256Hex(token);
        assertEquals(64, hash.length());
        assertTrue(hash.matches("^[0-9a-f]{64}$"));
        assertTrue(crypto.constantTimeHashEquals(hash, token));
        assertFalse(crypto.constantTimeHashEquals(hash, token + "x"));
        assertFalse(crypto.constantTimeHashEquals(hash, ""));
        assertEquals(8, crypto.hashPrefix(hash).length());
    }
}
