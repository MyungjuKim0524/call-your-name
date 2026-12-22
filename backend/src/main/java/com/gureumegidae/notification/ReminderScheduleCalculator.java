package com.gureumegidae.notification;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Deterministic UTC/local schedule calculator for daily reminders (NTF-02, NTF-03, QA10).
 * Uses java.time.ZoneId rules:
 * - Spring DST gap: ZonedDateTime.of shifts forward deterministically by the gap length.
 * - Fall DST overlap: ZonedDateTime.of picks the earlier offset; UNIQUE(sub, kind, local_date) prevents duplicates.
 */
public final class ReminderScheduleCalculator {

    public static final Duration DEFAULT_ALLOWED_WINDOW = Duration.ofMinutes(5);

    private ReminderScheduleCalculator() {
    }

    public record NextSlot(Instant dueAtUtc, LocalDate localDate) {
    }

    public static Instant slotInstant(LocalDate localDate, String remindTime, ZoneId zone) {
        LocalTime time = LocalTime.parse(remindTime);
        return ZonedDateTime.of(localDate, time, zone).toInstant();
    }

    /**
     * Earliest slot S(d) >= now (and strictly after minLocalDateInclusive when provided).
     * Prevents retroactive same-day firing after POST/PATCH (P3-WIN-01, R4).
     */
    public static NextSlot nextSlotAtOrAfter(
            Instant now, String remindTime, String timeZone, LocalDate minLocalDateInclusive) {
        ZoneId zone = ZoneId.of(timeZone);
        LocalDate candidateDate = now.atZone(zone).toLocalDate();
        if (minLocalDateInclusive != null && !candidateDate.isAfter(minLocalDateInclusive)) {
            candidateDate = minLocalDateInclusive.plusDays(1);
        }
        // Check yesterday only if local timezone/date math could place today earlier (normally unnecessary, safe guard).
        Instant candidateInstant = slotInstant(candidateDate, remindTime, zone);
        while (candidateInstant.isBefore(now)) {
            candidateDate = candidateDate.plusDays(1);
            candidateInstant = slotInstant(candidateDate, remindTime, zone);
        }
        return new NextSlot(candidateInstant, candidateDate);
    }

    /**
     * Next slot after processing currentLocalDate, guaranteed strictly after now.
     * If the server missed multiple days, jumps straight to the next valid future day.
     */
    public static NextSlot nextSlotAfterDate(
            LocalDate currentLocalDate, Instant now, String remindTime, String timeZone) {
        ZoneId zone = ZoneId.of(timeZone);
        LocalDate candidateDate = currentLocalDate.plusDays(1);
        Instant candidateInstant = slotInstant(candidateDate, remindTime, zone);
        while (!candidateInstant.isAfter(now)) {
            candidateDate = candidateDate.plusDays(1);
            candidateInstant = slotInstant(candidateDate, remindTime, zone);
        }
        return new NextSlot(candidateInstant, candidateDate);
    }

    public static boolean isWithinAllowedWindow(Instant scheduledAt, Instant now, Duration allowedWindow) {
        if (now.isBefore(scheduledAt)) {
            return false;
        }
        return !now.isAfter(scheduledAt.plus(allowedWindow));
    }

    public static Instant computeRetryDeadline(
            Instant scheduledAt, Instant nextDaySlot, Duration retryMaxWindow) {
        Instant windowCap = scheduledAt.plus(retryMaxWindow);
        if (nextDaySlot == null) {
            return windowCap;
        }
        Instant beforeNextDay = nextDaySlot.minusSeconds(60);
        if (beforeNextDay.isBefore(scheduledAt)) {
            return windowCap;
        }
        return windowCap.isBefore(beforeNextDay) ? windowCap : beforeNextDay;
    }

    /**
     * Parses HTTP Retry-After (integer seconds or RFC 1123 HTTP-date) and clamps to [minBackoff, maxBackoff].
     */
    public static Duration parseRetryAfter(
            String headerValue, Instant now, Duration minBackoff, Duration maxBackoff) {
        if (headerValue == null || headerValue.isBlank()) {
            return null;
        }
        String trimmed = headerValue.trim();
        try {
            long seconds = Long.parseLong(trimmed);
            if (seconds < 0) {
                return minBackoff;
            }
            return clamp(Duration.ofSeconds(seconds), minBackoff, maxBackoff);
        } catch (NumberFormatException ignored) {
            // Fall through to HTTP-date parsing
        }
        try {
            Instant retryInstant = ZonedDateTime.parse(trimmed, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
            Duration delta = Duration.between(now, retryInstant);
            if (delta.isNegative()) {
                return minBackoff;
            }
            return clamp(delta, minBackoff, maxBackoff);
        } catch (DateTimeParseException ignored) {
            return null;
        }
    }

    /**
     * Exponential backoff with 0..20% jitter, capped at maxBackoff.
     */
    public static Duration computeExponentialBackoff(
            int attempt, Duration baseBackoff, Duration maxBackoff) {
        double jitter = ThreadLocalRandom.current().nextDouble(0.0, 0.20);
        return computeExponentialBackoff(attempt, baseBackoff, maxBackoff, jitter);
    }

    static Duration computeExponentialBackoff(
            int attempt, Duration baseBackoff, Duration maxBackoff, double jitterFraction) {
        int exp = Math.max(0, Math.min(attempt - 1, 16));
        long baseMs = Math.max(1L, baseBackoff.toMillis());
        long maxMs = Math.max(baseMs, maxBackoff.toMillis());
        long factor = 1L << exp;
        long rawMs = factor > Long.MAX_VALUE / baseMs ? maxMs : baseMs * factor;
        long cappedMs = Math.min(rawMs, maxMs);
        double clampedJitter = Math.max(0.0, Math.min(jitterFraction, 0.20));
        long withJitterMs = cappedMs + Math.round(cappedMs * clampedJitter);
        return Duration.ofMillis(Math.min(withJitterMs, maxMs));
    }

    private static Duration clamp(Duration value, Duration min, Duration max) {
        if (value.compareTo(min) < 0) {
            return min;
        }
        if (value.compareTo(max) > 0) {
            return max;
        }
        return value;
    }
}
