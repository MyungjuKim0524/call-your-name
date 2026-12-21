package com.gureumegidae.notification;

import java.time.Instant;
import java.util.UUID;

/**
 * Minimal DTO contracts for V2 Web Push subscription endpoints.
 * Matches docs/openapi/v2-reminders-openapi.yaml.
 * Contains no name, worry, emotion, letter, or routine record fields (AGENTS R19, NTF-05).
 */
public final class ReminderDtos {

    private ReminderDtos() {}

    public record PushKeysDto(String p256dh, String auth) {}

    public record CreateReminderRequest(
            String endpoint,
            PushKeysDto keys,
            String remindTime,
            String timeZone,
            Long expirationTime) {}

    public record UpdateReminderRequest(String remindTime, String timeZone) {}

    public record ReminderConfigResponse(boolean pushEnabled, String vapidPublicKey) {}

    public record ReminderRegistrationResponse(
            UUID id,
            String remindTime,
            String timeZone,
            boolean active,
            String manageToken,
            Instant updatedAt) {}

    public record ReminderSummaryResponse(
            UUID id,
            String remindTime,
            String timeZone,
            boolean active,
            Instant updatedAt) {}

    public record ErrorDetail(String code, String message) {}

    public record ErrorResponse(ErrorDetail error) {
        public static ErrorResponse of(String code, String message) {
            return new ErrorResponse(new ErrorDetail(code, message));
        }
    }
}
