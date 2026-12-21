package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class ReminderInputValidatorTest {

    private static final Instant NOW = Instant.parse("2026-12-21T12:00:00Z");
    private static final String VALID_ENDPOINT = "https://fcm.googleapis.com/fcm/send/example-token-123";
    private static final String VALID_P256DH = validP256dh();
    private static final String VALID_AUTH = validAuth();

    static String validP256dh() {
        byte[] bytes = new byte[65];
        bytes[0] = 0x04;
        for (int i = 1; i < bytes.length; i++) {
            bytes[i] = (byte) (i + 1);
        }
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String validAuth() {
        byte[] bytes = new byte[16];
        for (int i = 0; i < bytes.length; i++) {
            bytes[i] = (byte) (0x20 + i);
        }
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Test
    void acceptsValidHttpsSubscription() {
        ReminderInputValidator validator = new ReminderInputValidator(false);
        ReminderDtos.CreateReminderRequest req = new ReminderDtos.CreateReminderRequest(
                VALID_ENDPOINT,
                new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH),
                "21:30",
                "Asia/Seoul",
                NOW.plusSeconds(3600).toEpochMilli());

        var validated = validator.validateCreate(req, NOW);
        assertEquals(VALID_ENDPOINT, validated.endpoint());
        assertEquals("21:30", validated.remindTime());
        assertEquals("Asia/Seoul", validated.timeZone());
        assertNotNull(validated.expirationTime());
    }

    @Test
    void rejectsInsecureAndMalformedEndpoints() {
        ReminderInputValidator strict = new ReminderInputValidator(false);
        ReminderInputValidator allowLoopback = new ReminderInputValidator(true);

        String[] badStrict = {
            "",
            "http://example.com/push",
            "http://127.0.0.1:9999/push",
            "https://user:pass@example.com/push",
            "https://example.com/push#frag",
            "ftp://example.com/push",
            "https://example.com/" + "a".repeat(2040),
        };
        for (String endpoint : badStrict) {
            ReminderDtos.CreateReminderRequest req = new ReminderDtos.CreateReminderRequest(
                    endpoint, new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH), "09:00", "UTC", null);
            assertThrows(ReminderApiException.class, () -> strict.validateCreate(req, NOW), endpoint);
        }

        // Loopback HTTP allowed ONLY when flag enabled
        ReminderDtos.CreateReminderRequest loopbackReq = new ReminderDtos.CreateReminderRequest(
                "http://127.0.0.1:19000/push",
                new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH),
                "00:00",
                "America/New_York",
                null);
        assertEquals("http://127.0.0.1:19000/push", allowLoopback.validateCreate(loopbackReq, NOW).endpoint());

        // Remote HTTP still rejected even when loopback flag enabled
        ReminderDtos.CreateReminderRequest remoteHttpReq = new ReminderDtos.CreateReminderRequest(
                "http://evil.example/push",
                new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH),
                "00:00",
                "UTC",
                null);
        assertThrows(ReminderApiException.class, () -> allowLoopback.validateCreate(remoteHttpReq, NOW));
    }

    @Test
    void rejectsInvalidKeysTimeTimeZoneAndPastExpiration() {
        ReminderInputValidator validator = new ReminderInputValidator(false);

        byte[] wrongPrefix = new byte[65];
        wrongPrefix[0] = 0x02;
        String badP256dh = Base64.getUrlEncoder().withoutPadding().encodeToString(wrongPrefix);
        String shortAuth = Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[8]);

        assertThrows(
                ReminderApiException.class,
                () -> validator.validateCreate(
                        new ReminderDtos.CreateReminderRequest(
                                VALID_ENDPOINT, new ReminderDtos.PushKeysDto(badP256dh, VALID_AUTH), "21:00", "UTC", null),
                        NOW));
        assertThrows(
                ReminderApiException.class,
                () -> validator.validateCreate(
                        new ReminderDtos.CreateReminderRequest(
                                VALID_ENDPOINT, new ReminderDtos.PushKeysDto(VALID_P256DH, shortAuth), "21:00", "UTC", null),
                        NOW));
        for (String badTime : new String[] {"24:00", "9:00", "12:60", "ab:cd", ""}) {
            assertThrows(
                    ReminderApiException.class,
                    () -> validator.validateCreate(
                            new ReminderDtos.CreateReminderRequest(
                                    VALID_ENDPOINT, new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH), badTime, "UTC", null),
                            NOW),
                    badTime);
        }
        for (String badTz : new String[] {"", "Mars/Olympus", "Asia/Seoul;DROP", " "}) {
            assertThrows(
                    ReminderApiException.class,
                    () -> validator.validateCreate(
                            new ReminderDtos.CreateReminderRequest(
                                    VALID_ENDPOINT, new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH), "23:59", badTz, null),
                            NOW),
                    badTz);
        }
        assertThrows(
                ReminderApiException.class,
                () -> validator.validateCreate(
                        new ReminderDtos.CreateReminderRequest(
                                VALID_ENDPOINT,
                                new ReminderDtos.PushKeysDto(VALID_P256DH, VALID_AUTH),
                                "21:00",
                                "Asia/Seoul",
                                NOW.minusSeconds(1).toEpochMilli()),
                        NOW));
    }

    @Test
    void validatesUpdateAndBearerHeaderAndExpirationReason() {
        ReminderInputValidator validator = new ReminderInputValidator(false);

        assertThrows(
                ReminderApiException.class,
                () -> validator.validateUpdate(new ReminderDtos.UpdateReminderRequest(null, null)));
        var timeOnly = validator.validateUpdate(new ReminderDtos.UpdateReminderRequest("08:15", null));
        assertEquals("08:15", timeOnly.remindTime());
        assertNull(timeOnly.timeZone());

        assertEquals("abc_def-123", validator.extractBearerToken("Bearer abc_def-123"));
        assertThrows(ReminderApiException.class, () -> validator.extractBearerToken(null));
        assertThrows(ReminderApiException.class, () -> validator.extractBearerToken("Basic abc"));
        assertThrows(ReminderApiException.class, () -> validator.extractBearerToken("Bearer bad token!"));

        assertEquals("EXPIRED_410", validator.validateExpirationReason("EXPIRED_410"));
        assertThrows(ReminderApiException.class, () -> validator.validateExpirationReason("UNSUBSCRIBED"));
    }
}
