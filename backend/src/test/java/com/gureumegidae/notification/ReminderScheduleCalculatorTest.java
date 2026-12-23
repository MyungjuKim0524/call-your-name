package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import org.junit.jupiter.api.Test;

class ReminderScheduleCalculatorTest {

    @Test
    void handlesMidnightAndExtremeOffsets() {
        ZoneId seoul = ZoneId.of("Asia/Seoul");
        Instant now = Instant.parse("2026-12-22T15:01:00Z"); // 2026-12-23 00:01 KST
        Instant dec22Slot = ReminderScheduleCalculator.slotInstant(LocalDate.of(2026, 12, 22), "23:58", seoul);
        assertEquals(Instant.parse("2026-12-22T14:58:00Z"), dec22Slot);
        assertTrue(ReminderScheduleCalculator.isWithinAllowedWindow(dec22Slot, now, Duration.ofMinutes(5)));

        // Extreme offsets: UTC-10, UTC+14, UTC+05:45
        ReminderScheduleCalculator.NextSlot hnl = ReminderScheduleCalculator.nextSlotAtOrAfter(
                now, "05:30", "Pacific/Honolulu", null);
        assertEquals(LocalDate.of(2026, 12, 22), hnl.localDate());

        ReminderScheduleCalculator.NextSlot cx = ReminderScheduleCalculator.nextSlotAtOrAfter(
                now, "05:30", "Pacific/Kiritimati", null);
        assertEquals(LocalDate.of(2026, 12, 23), cx.localDate());

        ReminderScheduleCalculator.NextSlot ktm = ReminderScheduleCalculator.nextSlotAtOrAfter(
                now, "20:45", "Asia/Kathmandu", null);
        // 2026-12-22T15:01:00Z = 2026-12-22 20:46 NPT (1m past 20:45), so next slot is 2026-12-23 20:45 NPT
        assertEquals(LocalDate.of(2026, 12, 23), ktm.localDate());
        assertEquals(Instant.parse("2026-12-23T15:00:00Z"), ktm.dueAtUtc());

        ReminderScheduleCalculator.NextSlot ktmBefore = ReminderScheduleCalculator.nextSlotAtOrAfter(
                now, "20:46", "Asia/Kathmandu", null);
        assertEquals(LocalDate.of(2026, 12, 22), ktmBefore.localDate());
        assertEquals(Instant.parse("2026-12-22T15:01:00Z"), ktmBefore.dueAtUtc());
    }

    @Test
    void handlesDstSpringGapAndFallOverlapDeterministically() {
        ZoneId ny = ZoneId.of("America/New_York");

        // Spring gap: 2026-03-08 02:30 does not exist -> shifts forward to 03:30 EDT (07:30Z)
        Instant springGap = ReminderScheduleCalculator.slotInstant(LocalDate.of(2026, 3, 8), "02:30", ny);
        assertEquals(Instant.parse("2026-03-08T07:30:00Z"), springGap);

        // Fall overlap: 2026-11-01 01:30 occurs twice -> picks earlier offset 01:30 EDT (05:30Z)
        Instant fallOverlap = ReminderScheduleCalculator.slotInstant(LocalDate.of(2026, 11, 1), "01:30", ny);
        assertEquals(Instant.parse("2026-11-01T05:30:00Z"), fallOverlap);

        // After firing 2026-11-01, even if now is the second 01:30 EST (06:30Z), next slot must be 2026-11-02
        Instant secondOverlapNow = Instant.parse("2026-11-01T06:30:00Z");
        ReminderScheduleCalculator.NextSlot nextAfterOverlap = ReminderScheduleCalculator.nextSlotAfterDate(
                LocalDate.of(2026, 11, 1), secondOverlapNow, "01:30", "America/New_York");
        assertEquals(LocalDate.of(2026, 11, 2), nextAfterOverlap.localDate());
        assertEquals(Instant.parse("2026-11-02T06:30:00Z"), nextAfterOverlap.dueAtUtc());
    }

    @Test
    void enforcesWindowBoundariesAndPreventsRetroactiveSameDaySlots() {
        Instant slot = Instant.parse("2026-12-22T12:00:00Z"); // 21:00 KST
        Duration window = Duration.ofMinutes(5);

        assertFalse(ReminderScheduleCalculator.isWithinAllowedWindow(slot, slot.minusMillis(1), window));
        assertTrue(ReminderScheduleCalculator.isWithinAllowedWindow(slot, slot, window));
        assertTrue(ReminderScheduleCalculator.isWithinAllowedWindow(slot, slot.plus(window), window));
        assertFalse(ReminderScheduleCalculator.isWithinAllowedWindow(slot, slot.plus(window).plusMillis(1), window));

        // Registering at 21:02 KST for 21:00 KST must schedule next day (no retroactive firing)
        Instant at2102 = Instant.parse("2026-12-22T12:02:00Z");
        ReminderScheduleCalculator.NextSlot next = ReminderScheduleCalculator.nextSlotAtOrAfter(
                at2102, "21:00", "Asia/Seoul", null);
        assertEquals(LocalDate.of(2026, 12, 23), next.localDate());
        assertEquals(Instant.parse("2026-12-23T12:00:00Z"), next.dueAtUtc());

        // Min local date guard (R4) skips today even if today's time is still in the future
        Instant at1000 = Instant.parse("2026-12-22T01:00:00Z");
        ReminderScheduleCalculator.NextSlot afterTodayDone = ReminderScheduleCalculator.nextSlotAtOrAfter(
                at1000, "21:00", "Asia/Seoul", LocalDate.of(2026, 12, 22));
        assertEquals(LocalDate.of(2026, 12, 23), afterTodayDone.localDate());
    }

    @Test
    void parsesRetryAfterAndClampsBackoff() {
        Instant now = Instant.parse("2026-12-22T12:00:00Z");
        Duration min = Duration.ofSeconds(2);
        Duration max = Duration.ofSeconds(60);

        assertEquals(Duration.ofSeconds(10), ReminderScheduleCalculator.parseRetryAfter("10", now, min, max));
        assertEquals(min, ReminderScheduleCalculator.parseRetryAfter("0", now, min, max));
        assertEquals(max, ReminderScheduleCalculator.parseRetryAfter("999", now, min, max));

        String httpDate = DateTimeFormatter.RFC_1123_DATE_TIME.format(
                ZonedDateTime.ofInstant(now.plusSeconds(15), ZoneId.of("GMT")));
        assertEquals(Duration.ofSeconds(15), ReminderScheduleCalculator.parseRetryAfter(httpDate, now, min, max));
        assertNull(ReminderScheduleCalculator.parseRetryAfter("not-a-date", now, min, max));

        assertEquals(Duration.ofSeconds(2), ReminderScheduleCalculator.computeExponentialBackoff(1, min, max, 0.0));
        assertEquals(Duration.ofSeconds(4), ReminderScheduleCalculator.computeExponentialBackoff(2, min, max, 0.0));
        assertEquals(Duration.ofSeconds(60), ReminderScheduleCalculator.computeExponentialBackoff(10, min, max, 0.2));
    }

    @Test
    void validatesDispatchLeaseInvariant() {
        DispatchProperties props = new DispatchProperties();
        props.validateLeaseInvariant(); // defaults: 3 + 10 + 5 < 30

        props.setLeaseDuration(Duration.ofSeconds(18));
        assertThrows(IllegalStateException.class, props::validateLeaseInvariant);
    }

    @Test
    void resolvesWorkerIdWithHostnameFallbackAndLengthCap() {
        assertEquals("worker-explicit", DispatchProperties.resolveWorkerId(" worker-explicit ", "abc123def456"));
        assertEquals("worker-abc123def456", DispatchProperties.resolveWorkerId("", "abc123def456"));
        assertEquals("worker-abc123def456", DispatchProperties.resolveWorkerId("   ", "abc123def456"));
        assertEquals("worker-local", DispatchProperties.resolveWorkerId(null, ""));
        assertEquals("worker-host-1", DispatchProperties.resolveWorkerId(null, "host 1"));

        String longHost = "h".repeat(100);
        String resolved = DispatchProperties.resolveWorkerId("", longHost);
        assertEquals(DispatchProperties.MAX_WORKER_ID_LENGTH, resolved.length());
        assertTrue(resolved.startsWith("worker-"));

        DispatchProperties props = new DispatchProperties();
        props.setWorkerId("worker-custom-01");
        assertEquals("worker-custom-01", props.getWorkerId());

        // Explicit DISPATCH_WORKER_ID longer than claimed_by VARCHAR(64) fails fast (R32 2nd observation #2).
        String exact = "w".repeat(DispatchProperties.MAX_WORKER_ID_LENGTH);
        assertEquals(exact, DispatchProperties.resolveWorkerId(exact, "host"));
        org.junit.jupiter.api.Assertions.assertThrows(
                IllegalArgumentException.class,
                () -> DispatchProperties.resolveWorkerId(exact + "x", "host"));
    }
}
