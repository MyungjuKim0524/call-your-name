package com.gureumegidae.notification;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Base64;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Explicit zero-dependency validator for reminder subscription payloads.
 * Error messages intentionally never echo raw endpoint, keys, or tokens (AGENTS R19).
 */
@Component
public class ReminderInputValidator {

    private static final int MAX_ENDPOINT_LENGTH = 2048;
    private static final int MAX_TIME_ZONE_LENGTH = 64;
    private static final Pattern REMIND_TIME_PATTERN = Pattern.compile("^([01][0-9]|2[0-3]):[0-5][0-9]$");
    private static final Pattern TIME_ZONE_CHARS_PATTERN = Pattern.compile("^[A-Za-z0-9_+\\-/]+$");
    private static final Pattern BASE64URL_PATTERN = Pattern.compile("^[A-Za-z0-9_\\-]+$");
    private static final Set<String> VALID_ZONE_IDS = Set.copyOf(ZoneId.getAvailableZoneIds());
    private static final Set<String> LOOPBACK_HOSTS = Set.of("localhost", "127.0.0.1", "::1", "[::1]");
    private static final Set<String> EXPIRATION_REASONS = Set.of("EXPIRED_404", "EXPIRED_410", "CLIENT_EXPIRED");

    private final boolean allowInsecureEndpoint;

    public ReminderInputValidator(
            @Value("${app.push.allow-insecure-endpoint:false}") boolean allowInsecureEndpoint) {
        this.allowInsecureEndpoint = allowInsecureEndpoint;
    }

    public ValidatedRegistration validateCreate(ReminderDtos.CreateReminderRequest request, Instant now) {
        if (request == null) {
            throw ReminderApiException.invalidInput("Request body is required");
        }
        String endpoint = validateEndpoint(request.endpoint());
        if (request.keys() == null) {
            throw ReminderApiException.invalidInput("Subscription keys are required");
        }
        String p256dh = validateP256dh(request.keys().p256dh());
        String auth = validateAuth(request.keys().auth());
        String remindTime = validateRemindTime(request.remindTime());
        String timeZone = validateTimeZone(request.timeZone());
        Instant expirationTime = validateExpirationTime(request.expirationTime(), now);
        return new ValidatedRegistration(endpoint, p256dh, auth, remindTime, timeZone, expirationTime);
    }

    public ValidatedUpdate validateUpdate(ReminderDtos.UpdateReminderRequest request) {
        if (request == null) {
            throw ReminderApiException.invalidInput("Request body is required");
        }
        if (request.remindTime() == null && request.timeZone() == null) {
            throw ReminderApiException.invalidInput("At least one of remindTime or timeZone is required");
        }
        String remindTime = request.remindTime() != null ? validateRemindTime(request.remindTime()) : null;
        String timeZone = request.timeZone() != null ? validateTimeZone(request.timeZone()) : null;
        return new ValidatedUpdate(remindTime, timeZone);
    }

    public String extractBearerToken(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            throw ReminderApiException.unauthorized("Authorization header is required");
        }
        String trimmed = authorizationHeader.trim();
        if (trimmed.length() <= 7 || !trimmed.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw ReminderApiException.unauthorized("Authorization header must use Bearer scheme");
        }
        String token = trimmed.substring(7).trim();
        if (token.isEmpty() || token.length() > 256 || !BASE64URL_PATTERN.matcher(token).matches()) {
            throw ReminderApiException.unauthorized("Malformed bearer token");
        }
        return token;
    }

    public String validateExpirationReason(String reason) {
        if (reason == null || !EXPIRATION_REASONS.contains(reason)) {
            throw ReminderApiException.invalidInput("Unsupported expiration reason");
        }
        return reason;
    }

    private String validateEndpoint(String rawEndpoint) {
        if (rawEndpoint == null || rawEndpoint.isBlank()) {
            throw ReminderApiException.invalidInput("Push endpoint is required");
        }
        String endpoint = rawEndpoint.trim();
        if (endpoint.length() > MAX_ENDPOINT_LENGTH) {
            throw ReminderApiException.invalidInput("Push endpoint exceeds maximum length");
        }
        URI uri;
        try {
            uri = new URI(endpoint);
        } catch (URISyntaxException ex) {
            throw ReminderApiException.invalidInput("Push endpoint must be a valid URI");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        if (host.isEmpty()) {
            throw ReminderApiException.invalidInput("Push endpoint must include a host");
        }
        if (uri.getRawUserInfo() != null || uri.getRawFragment() != null) {
            throw ReminderApiException.invalidInput("Push endpoint must not include credentials or fragment");
        }
        boolean isHttps = "https".equals(scheme);
        boolean isAllowedLocalHttp = allowInsecureEndpoint && "http".equals(scheme) && LOOPBACK_HOSTS.contains(host);
        if (!isHttps && !isAllowedLocalHttp) {
            throw ReminderApiException.invalidInput("Push endpoint must use HTTPS");
        }
        return endpoint;
    }

    private String validateP256dh(String raw) {
        byte[] decoded = decodeBase64Url(raw, "p256dh");
        if (decoded.length != 65 || decoded[0] != 0x04) {
            throw ReminderApiException.invalidInput("Invalid p256dh key format");
        }
        return raw.trim();
    }

    private String validateAuth(String raw) {
        byte[] decoded = decodeBase64Url(raw, "auth");
        if (decoded.length != 16) {
            throw ReminderApiException.invalidInput("Invalid auth key format");
        }
        return raw.trim();
    }

    private byte[] decodeBase64Url(String raw, String fieldName) {
        if (raw == null || raw.isBlank()) {
            throw ReminderApiException.invalidInput("Key field " + fieldName + " is required");
        }
        String value = raw.trim();
        if (!BASE64URL_PATTERN.matcher(value).matches()) {
            throw ReminderApiException.invalidInput("Key field " + fieldName + " must be Base64URL");
        }
        try {
            return Base64.getUrlDecoder().decode(value);
        } catch (IllegalArgumentException ex) {
            throw ReminderApiException.invalidInput("Key field " + fieldName + " must be valid Base64URL");
        }
    }

    private String validateRemindTime(String raw) {
        if (raw == null || !REMIND_TIME_PATTERN.matcher(raw).matches()) {
            throw ReminderApiException.invalidInput("remindTime must match HH:mm (24-hour)");
        }
        return raw;
    }

    private String validateTimeZone(String raw) {
        if (raw == null || raw.isBlank() || raw.length() > MAX_TIME_ZONE_LENGTH) {
            throw ReminderApiException.invalidInput("timeZone must be a valid IANA identifier");
        }
        String tz = raw.trim();
        if (!TIME_ZONE_CHARS_PATTERN.matcher(tz).matches() || !VALID_ZONE_IDS.contains(tz)) {
            throw ReminderApiException.invalidInput("timeZone must be a valid IANA identifier");
        }
        return tz;
    }

    private Instant validateExpirationTime(Long epochMillis, Instant now) {
        if (epochMillis == null) {
            return null;
        }
        Instant expiration;
        try {
            expiration = Instant.ofEpochMilli(epochMillis);
        } catch (RuntimeException ex) {
            throw ReminderApiException.invalidInput("expirationTime is out of range");
        }
        if (!expiration.isAfter(now)) {
            throw ReminderApiException.invalidInput("expirationTime must be in the future");
        }
        return expiration;
    }

    public record ValidatedRegistration(
            String endpoint,
            String p256dh,
            String auth,
            String remindTime,
            String timeZone,
            Instant expirationTime) {}

    public record ValidatedUpdate(String remindTime, String timeZone) {}
}
