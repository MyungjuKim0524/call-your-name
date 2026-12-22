package com.gureumegidae.notification;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Stage 1 of the V2-P3-03 dispatch pipeline: select due active subscriptions with
 * FOR UPDATE SKIP LOCKED, insert DAILY reminder_deliveries rows idempotently
 * (ON CONFLICT DO NOTHING), and advance push_subscriptions.next_due_at in the same TX.
 */
@Service
public class ReminderEnqueueService {

    private static final Logger log = LoggerFactory.getLogger(ReminderEnqueueService.class);
    static final String KIND_DAILY = "DAILY";

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final DispatchProperties properties;
    private final DispatchMetrics metrics;
    private final Clock clock;

    @Autowired
    public ReminderEnqueueService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            DispatchProperties properties,
            DispatchMetrics metrics) {
        this(jdbcTemplate, transactionTemplate, properties, metrics, Clock.systemUTC());
    }

    ReminderEnqueueService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            DispatchProperties properties,
            DispatchMetrics metrics,
            Clock clock) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = transactionTemplate;
        this.properties = properties;
        this.metrics = metrics;
        this.clock = clock;
    }

    public int enqueueBatch() {
        return enqueueBatch(Instant.now(clock), properties.getBatchSize());
    }

    public int enqueueBatch(Instant now, int batchSize) {
        // Truncate to PostgreSQL TIMESTAMPTZ microsecond precision to avoid sub-microsecond rounding skew.
        Instant effectiveNow = now.truncatedTo(ChronoUnit.MICROS);
        Duration allowedWindow = properties.getAllowedWindow();
        Timestamp nowTs = Timestamp.from(effectiveNow);

        Integer processed = transactionTemplate.execute(status -> {
            List<DueSubscription> dueRows = jdbcTemplate.query(
                    """
                    SELECT id, endpoint_hash, remind_time, time_zone, expiration_time, next_due_at, next_due_local_date
                    FROM push_subscriptions
                    WHERE active = TRUE
                      AND next_due_at <= ?
                    ORDER BY next_due_at, id
                    LIMIT ?
                    FOR UPDATE SKIP LOCKED
                    """,
                    (rs, rowNum) -> {
                        Timestamp expTs = rs.getTimestamp("expiration_time");
                        return new DueSubscription(
                                rs.getObject("id", UUID.class),
                                rs.getString("endpoint_hash"),
                                rs.getString("remind_time"),
                                rs.getString("time_zone"),
                                expTs == null ? null : expTs.toInstant(),
                                rs.getTimestamp("next_due_at").toInstant(),
                                rs.getDate("next_due_local_date").toLocalDate());
                    },
                    nowTs,
                    batchSize);

            int count = 0;
            for (DueSubscription sub : dueRows) {
                count++;
                if (sub.expirationTime() != null && !sub.expirationTime().isAfter(effectiveNow)) {
                    jdbcTemplate.update(
                            """
                            UPDATE push_subscriptions
                            SET active = FALSE,
                                deactivation_reason = 'CLIENT_EXPIRED',
                                deactivated_at = ?,
                                next_due_at = NULL,
                                next_due_local_date = NULL,
                                updated_at = ?
                            WHERE id = ? AND active = TRUE
                            """,
                            nowTs,
                            nowTs,
                            sub.id());
                    metrics.recordClientExpired();
                    log.info(
                            "event=subscription_client_expired id={} hashPrefix={}",
                            sub.id(),
                            hashPrefix(sub.endpointHash()));
                    continue;
                }

                if (effectiveNow.isBefore(sub.nextDueAt())) {
                    // Not due yet (guards against sub-microsecond rounding); never misclassify as WINDOW_MISSED.
                    continue;
                }

                boolean withinWindow = ReminderScheduleCalculator.isWithinAllowedWindow(
                        sub.nextDueAt(), effectiveNow, allowedWindow);

                if (withinWindow) {
                    int inserted = jdbcTemplate.update(
                            """
                            INSERT INTO reminder_deliveries (
                                id, subscription_id, kind, local_date, scheduled_at,
                                status, attempts, next_attempt_at, created_at, updated_at
                            ) VALUES (?, ?, ?, ?, ?, 'PENDING', 0, ?, ?, ?)
                            ON CONFLICT (subscription_id, kind, local_date) DO NOTHING
                            """,
                            UUID.randomUUID(),
                            sub.id(),
                            KIND_DAILY,
                            Date.valueOf(sub.nextDueLocalDate()),
                            Timestamp.from(sub.nextDueAt()),
                            nowTs,
                            nowTs,
                            nowTs);
                    if (inserted > 0) {
                        metrics.recordEnqueuedPending();
                    }
                } else {
                    int inserted = jdbcTemplate.update(
                            """
                            INSERT INTO reminder_deliveries (
                                id, subscription_id, kind, local_date, scheduled_at,
                                status, attempts, completed_at, failure_reason, created_at, updated_at
                            ) VALUES (?, ?, ?, ?, ?, 'EXPIRED', 0, ?, 'WINDOW_MISSED', ?, ?)
                            ON CONFLICT (subscription_id, kind, local_date) DO NOTHING
                            """,
                            UUID.randomUUID(),
                            sub.id(),
                            KIND_DAILY,
                            Date.valueOf(sub.nextDueLocalDate()),
                            Timestamp.from(sub.nextDueAt()),
                            nowTs,
                            nowTs,
                            nowTs);
                    if (inserted > 0) {
                        metrics.recordWindowMissed();
                        log.info(
                                "event=delivery_window_missed subscriptionId={} hashPrefix={} localDate={}",
                                sub.id(),
                                hashPrefix(sub.endpointHash()),
                                sub.nextDueLocalDate());
                    }
                }

                ReminderScheduleCalculator.NextSlot nextSlot = ReminderScheduleCalculator.nextSlotAfterDate(
                        sub.nextDueLocalDate(), effectiveNow, sub.remindTime(), sub.timeZone());

                jdbcTemplate.update(
                        """
                        UPDATE push_subscriptions
                        SET next_due_at = ?,
                            next_due_local_date = ?,
                            updated_at = ?
                        WHERE id = ? AND active = TRUE
                        """,
                        Timestamp.from(nextSlot.dueAtUtc()),
                        Date.valueOf(nextSlot.localDate()),
                        nowTs,
                        sub.id());
            }
            return count;
        });

        return processed == null ? 0 : processed;
    }

    private static String hashPrefix(String hexHash) {
        if (hexHash == null || hexHash.length() < 8) {
            return "unknown";
        }
        return hexHash.substring(0, 8);
    }

    private record DueSubscription(
            UUID id,
            String endpointHash,
            String remindTime,
            String timeZone,
            Instant expirationTime,
            Instant nextDueAt,
            LocalDate nextDueLocalDate) {
    }
}
