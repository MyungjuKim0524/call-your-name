package com.gureumegidae.notification;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Stage 2 of the V2-P3-03 dispatch pipeline:
 * 1. Short TX claim (PENDING due or expired CLAIMED lease) with FOR UPDATE SKIP LOCKED + lease_token fencing.
 * 2. D-027 Option A: expired CLAIMED rows with dispatch_started_at IS NOT NULL (U1) are isolated as
 *    non-retryable FAILED (OUTCOME_AMBIGUOUS_NO_RETRY) and counted in ambiguousCount.
 * 3. Pre-send short TX marks dispatch_started_at, attempts, first_attempted_at (after re-checking R2 active state).
 * 4. HTTP POST executes strictly outside DB transactions using PushTransport.
 * 5. Short TX finalizes state fenced by (id, status='CLAIMED', lease_token).
 */
@Service
public class ReminderDispatchService {

    private static final Logger log = LoggerFactory.getLogger(ReminderDispatchService.class);

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final PushSecretCrypto crypto;
    private final PushTransport pushTransport;
    private final PushSubscriptionService subscriptionService;
    private final DispatchProperties properties;
    private final DispatchMetrics metrics;
    private final Clock clock;

    /** Optional test-only hook invoked immediately before committing SENT (for U1 transient DB failure / crash tests). */
    private volatile Consumer<UUID> beforeSentCommitHook;

    @Autowired
    public ReminderDispatchService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            PushSecretCrypto crypto,
            PushTransport pushTransport,
            PushSubscriptionService subscriptionService,
            DispatchProperties properties,
            DispatchMetrics metrics) {
        this(
                jdbcTemplate,
                transactionTemplate,
                crypto,
                pushTransport,
                subscriptionService,
                properties,
                metrics,
                Clock.systemUTC());
    }

    ReminderDispatchService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            PushSecretCrypto crypto,
            PushTransport pushTransport,
            PushSubscriptionService subscriptionService,
            DispatchProperties properties,
            DispatchMetrics metrics,
            Clock clock) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = transactionTemplate;
        this.crypto = crypto;
        this.pushTransport = pushTransport;
        this.subscriptionService = subscriptionService;
        this.properties = properties;
        this.metrics = metrics;
        this.clock = clock;
    }

    void setBeforeSentCommitHook(Consumer<UUID> hook) {
        this.beforeSentCommitHook = hook;
    }

    public int dispatchBatch() {
        return dispatchBatch(properties.getWorkerId(), properties.getBatchSize());
    }

    public int dispatchBatch(String workerId, int batchSize) {
        return dispatchBatch(workerId, batchSize, () -> true);
    }

    int dispatchBatch(String workerId, int batchSize, BooleanSupplier canStartDelivery) {
        Instant now = Instant.now(clock);
        List<ClaimedDelivery> claimed = claimBatch(workerId, now, batchSize);
        for (ClaimedDelivery delivery : claimed) {
            try {
                processClaimed(delivery, Instant.now(clock), canStartDelivery);
            } catch (RuntimeException ex) {
                // Isolate per-item failures so healthy items already CLAIMED in the batch finish without starvation.
                log.error(
                        "event=delivery_item_error deliveryId={} subscriptionId={} hashPrefix={} errorType={}",
                        delivery.id(),
                        delivery.subscriptionId(),
                        delivery.endpointHashPrefix(),
                        ex.getClass().getSimpleName());
            }
        }
        return claimed.size();
    }

    int dispatchBatch(String workerId, Instant now, int batchSize) {
        List<ClaimedDelivery> claimed = claimBatch(workerId, now, batchSize);
        for (ClaimedDelivery delivery : claimed) {
            try {
                processClaimed(delivery, now);
            } catch (RuntimeException ex) {
                log.error(
                        "event=delivery_item_error deliveryId={} subscriptionId={} hashPrefix={} errorType={}",
                        delivery.id(),
                        delivery.subscriptionId(),
                        delivery.endpointHashPrefix(),
                        ex.getClass().getSimpleName());
            }
        }
        return claimed.size();
    }

    /**
     * Step 1: Reclaim/isolate expired CLAIMED leases first, then claim due PENDING rows.
     * Kept as separate partial-index queries so PostgreSQL avoids OR index degradation.
     */
    List<ClaimedDelivery> claimBatch(String workerId, Instant now, int batchSize) {
        Timestamp nowTs = Timestamp.from(now);
        Instant leaseUntil = now.plus(properties.getLeaseDuration());
        Timestamp leaseUntilTs = Timestamp.from(leaseUntil);

        List<ClaimedDelivery> reclaimed = transactionTemplate.execute(status -> {
            List<Map<String, Object>> expiredRows = jdbcTemplate.queryForList(
                    """
                    SELECT d.id, d.subscription_id, d.scheduled_at, d.attempts, d.dispatch_started_at,
                           s.endpoint_hash, s.endpoint_ciphertext, s.p256dh_ciphertext, s.auth_ciphertext,
                           s.active, s.deactivation_reason, s.expiration_time, s.next_due_at, s.updated_at AS sub_updated_at
                    FROM reminder_deliveries d
                    JOIN push_subscriptions s ON s.id = d.subscription_id
                    WHERE d.status = 'CLAIMED'
                      AND d.lease_until <= ?
                    ORDER BY d.lease_until, d.id
                    LIMIT ?
                    FOR UPDATE OF d SKIP LOCKED
                    """,
                    nowTs,
                    batchSize);

            List<ClaimedDelivery> ready = new ArrayList<>();
            for (Map<String, Object> row : expiredRows) {
                UUID deliveryId = (UUID) row.get("id");
                UUID subId = (UUID) row.get("subscription_id");
                String hashPrefix = hashPrefix((String) row.get("endpoint_hash"));
                Timestamp dispatchStartedTs = (Timestamp) row.get("dispatch_started_at");

                if (dispatchStartedTs != null) {
                    // D-027 Option A (U1): HTTP dispatch may already have been accepted — isolate, never retry.
                    jdbcTemplate.update(
                            """
                            UPDATE reminder_deliveries
                            SET status = 'FAILED',
                                failure_reason = 'OUTCOME_AMBIGUOUS_NO_RETRY',
                                completed_at = ?,
                                lease_token = NULL,
                                lease_until = NULL,
                                updated_at = ?
                            WHERE id = ? AND status = 'CLAIMED'
                            """,
                            nowTs,
                            nowTs,
                            deliveryId);
                    metrics.recordAmbiguous();
                    log.warn(
                            "event=delivery_ambiguous_isolated kind=U1 deliveryId={} subscriptionId={} hashPrefix={}",
                            deliveryId,
                            subId,
                            hashPrefix);
                    continue;
                }

                // Pre-send crash (dispatch_started_at IS NULL): 0 external HTTP calls guaranteed.
                boolean subActive = Boolean.TRUE.equals(row.get("active"));
                Timestamp expTs = (Timestamp) row.get("expiration_time");
                boolean expiredByClient = expTs != null && !expTs.toInstant().isAfter(now);
                if (!subActive || expiredByClient) {
                    String reason = subActive ? "CLIENT_EXPIRED" : nonNullReason((String) row.get("deactivation_reason"));
                    markExpiredInline(deliveryId, reason, nowTs);
                    continue;
                }

                UUID newToken = UUID.randomUUID();
                jdbcTemplate.update(
                        """
                        UPDATE reminder_deliveries
                        SET claimed_by = ?,
                            lease_token = ?,
                            lease_until = ?,
                            claimed_sub_updated_at = ?,
                            updated_at = ?
                        WHERE id = ? AND status = 'CLAIMED'
                        """,
                        workerId,
                        newToken,
                        leaseUntilTs,
                        row.get("sub_updated_at"),
                        nowTs,
                        deliveryId);
                metrics.recordReclaimedPreSend();
                metrics.recordClaimed();
                log.info(
                        "event=delivery_reclaimed_presend deliveryId={} subscriptionId={} hashPrefix={} workerId={}",
                        deliveryId,
                        subId,
                        hashPrefix,
                        workerId);
                ready.add(toClaimedDelivery(row, newToken, leaseUntil));
            }
            return ready;
        });

        int remaining = batchSize - (reclaimed == null ? 0 : reclaimed.size());
        List<ClaimedDelivery> result = new ArrayList<>();
        if (reclaimed != null) {
            result.addAll(reclaimed);
        }
        if (remaining <= 0) {
            return result;
        }

        List<ClaimedDelivery> pendingClaimed = transactionTemplate.execute(status -> {
            List<Map<String, Object>> pendingRows = jdbcTemplate.queryForList(
                    """
                    SELECT d.id, d.subscription_id, d.scheduled_at, d.attempts,
                           s.endpoint_hash, s.endpoint_ciphertext, s.p256dh_ciphertext, s.auth_ciphertext,
                           s.active, s.deactivation_reason, s.expiration_time, s.next_due_at, s.updated_at AS sub_updated_at
                    FROM reminder_deliveries d
                    JOIN push_subscriptions s ON s.id = d.subscription_id
                    WHERE d.status = 'PENDING'
                      AND d.next_attempt_at <= ?
                    ORDER BY d.next_attempt_at, d.id
                    LIMIT ?
                    FOR UPDATE OF d SKIP LOCKED
                    """,
                    nowTs,
                    remaining);

            List<ClaimedDelivery> ready = new ArrayList<>();
            for (Map<String, Object> row : pendingRows) {
                UUID deliveryId = (UUID) row.get("id");
                boolean subActive = Boolean.TRUE.equals(row.get("active"));
                Timestamp expTs = (Timestamp) row.get("expiration_time");
                boolean expiredByClient = expTs != null && !expTs.toInstant().isAfter(now);
                if (!subActive || expiredByClient) {
                    String reason = subActive ? "CLIENT_EXPIRED" : nonNullReason((String) row.get("deactivation_reason"));
                    markExpiredInline(deliveryId, reason, nowTs);
                    continue;
                }

                UUID newToken = UUID.randomUUID();
                jdbcTemplate.update(
                        """
                        UPDATE reminder_deliveries
                        SET status = 'CLAIMED',
                            claimed_by = ?,
                            lease_token = ?,
                            lease_until = ?,
                            claimed_sub_updated_at = ?,
                            dispatch_started_at = NULL,
                            updated_at = ?
                        WHERE id = ? AND status = 'PENDING'
                        """,
                        workerId,
                        newToken,
                        leaseUntilTs,
                        row.get("sub_updated_at"),
                        nowTs,
                        deliveryId);
                metrics.recordClaimed();
                ready.add(toClaimedDelivery(row, newToken, leaseUntil));
            }
            return ready;
        });

        if (pendingClaimed != null) {
            result.addAll(pendingClaimed);
        }
        return result;
    }

    /**
     * Step 2~4: Decrypt outside TX, mark dispatch_started_at (TX), send HTTP outside TX, finalize fenced (TX).
     * Decrypting before markDispatchStarted prevents false U1 (OUTCOME_AMBIGUOUS_NO_RETRY) isolation
     * on encryption key mismatches or corrupted ciphertexts.
     */
    void processClaimed(ClaimedDelivery delivery) {
        processClaimed(delivery, Instant.now(clock));
    }

    void processClaimed(ClaimedDelivery delivery, Instant startNow) {
        processClaimed(delivery, startNow, () -> true);
    }

    private void processClaimed(ClaimedDelivery delivery, Instant startNow, BooleanSupplier canStartDelivery) {
        // Decrypt strictly outside DB transactions and before markDispatchStarted.
        String endpoint;
        String p256dh;
        String auth;
        try {
            endpoint = crypto.decrypt(delivery.endpointCiphertext());
            p256dh = crypto.decrypt(delivery.p256dhCiphertext());
            auth = crypto.decrypt(delivery.authCiphertext());
        } catch (IllegalStateException ex) {
            handleDecryptFailure(delivery, startNow);
            return;
        }

        if (!canStartDelivery.getAsBoolean()) {
            // The next cycle can reclaim this lease without consuming an attempt.
            return;
        }
        StartResult start = markDispatchStarted(delivery, startNow);
        if (start == null || !start.proceed()) {
            return;
        }

        metrics.recordHttpAttempt();
        PushTransport.PushSendResult sendResult = pushTransport.send(new PushTransport.PushSendRequest(
                endpoint,
                p256dh,
                auth,
                properties.getMessageCode(),
                delivery.id().toString()));

        finalizeDelivery(delivery, start.attempts(), start.leaseUntil(), sendResult);
    }

    /**
     * Handles pre-send decryption failure without modifying V3 schema or incrementing attempts/ambiguousCount.
     * Defers back to PENDING by maxBackoff if within retryDeadline (scheduled_at + retryMaxWindow),
     * otherwise terminates as FAILED (RETRY_EXHAUSTED). Never logs ciphertext, keys, or stack traces.
     */
    private void handleDecryptFailure(ClaimedDelivery delivery, Instant now) {
        Timestamp nowTs = Timestamp.from(now);
        Instant retryDeadline = delivery.scheduledAt().plus(properties.getRetryMaxWindow());
        Instant nextAttemptAt = now.plus(properties.getMaxBackoff());
        boolean shouldDefer = !nextAttemptAt.isAfter(retryDeadline);

        Boolean updated = transactionTemplate.execute(status -> {
            if (shouldDefer) {
                int rows = jdbcTemplate.update(
                        """
                        UPDATE reminder_deliveries
                        SET status = 'PENDING',
                            next_attempt_at = ?,
                            dispatch_started_at = NULL,
                            lease_token = NULL,
                            lease_until = NULL,
                            failure_reason = NULL,
                            updated_at = ?
                        WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                        """,
                        Timestamp.from(nextAttemptAt),
                        nowTs,
                        delivery.id(),
                        delivery.leaseToken());
                if (rows == 0) {
                    recordStale("decrypt_defer", delivery);
                    return false;
                }
                return true;
            }

            int rows = jdbcTemplate.update(
                    """
                    UPDATE reminder_deliveries
                    SET status = 'FAILED',
                        failure_reason = 'RETRY_EXHAUSTED',
                        dispatch_started_at = NULL,
                        completed_at = ?,
                        lease_token = NULL,
                        lease_until = NULL,
                        updated_at = ?
                    WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                    """,
                    nowTs,
                    nowTs,
                    delivery.id(),
                    delivery.leaseToken());
            if (rows == 0) {
                recordStale("decrypt_exhausted", delivery);
                return false;
            }
            metrics.recordFailedRetryExhausted();
            return true;
        });

        if (Boolean.TRUE.equals(updated)) {
            log.error(
                    "event=delivery_decrypt_failed deliveryId={} subscriptionId={} hashPrefix={} action={}",
                    delivery.id(),
                    delivery.subscriptionId(),
                    delivery.endpointHashPrefix(),
                    shouldDefer ? "defer_pending" : "retry_exhausted");
        }
    }

    /**
     * Short TX immediately before HTTP send (D-027 Option A + R2 active re-check).
     * Atomically extends lease_until to now + leaseDuration so late items in a batch retain the full
     * lease invariant (no false U1 isolation during legitimate in-flight HTTP calls).
     */
    StartResult markDispatchStarted(ClaimedDelivery delivery, Instant now) {
        Timestamp nowTs = Timestamp.from(now);
        Timestamp extendedLeaseUntilTs = Timestamp.from(now.plus(properties.getLeaseDuration()));
        return transactionTemplate.execute(status -> {
            List<Map<String, Object>> subRows = jdbcTemplate.queryForList(
                    "SELECT active, deactivation_reason, expiration_time FROM push_subscriptions WHERE id = ? FOR SHARE",
                    delivery.subscriptionId());
            if (subRows.isEmpty()) {
                return new StartResult(false, delivery.attempts(), delivery.leaseUntil());
            }
            Map<String, Object> sub = subRows.get(0);
            boolean active = Boolean.TRUE.equals(sub.get("active"));
            Timestamp expTs = (Timestamp) sub.get("expiration_time");
            boolean expiredByClient = expTs != null && !expTs.toInstant().isAfter(now);
            if (!active || expiredByClient) {
                String reason = active ? "CLIENT_EXPIRED" : nonNullReason((String) sub.get("deactivation_reason"));
                int expiredRows = jdbcTemplate.update(
                        """
                        UPDATE reminder_deliveries
                        SET status = 'EXPIRED',
                            failure_reason = ?,
                            completed_at = ?,
                            lease_token = NULL,
                            lease_until = NULL,
                            updated_at = ?
                        WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                        """,
                        reason,
                        nowTs,
                        nowTs,
                        delivery.id(),
                        delivery.leaseToken());
                if (expiredRows > 0 && "UNSUBSCRIBED".equals(reason)) {
                    metrics.recordExpiredUnsubscribed();
                } else if (expiredRows > 0) {
                    metrics.recordClientExpired();
                }
                return new StartResult(false, delivery.attempts(), delivery.leaseUntil());
            }

            List<StartResult> updated = jdbcTemplate.query(
                    """
                    UPDATE reminder_deliveries
                    SET dispatch_started_at = ?,
                        attempts = attempts + 1,
                        first_attempted_at = COALESCE(first_attempted_at, ?),
                        attempted_at = ?,
                        lease_until = ?,
                        updated_at = ?
                    WHERE id = ?
                      AND status = 'CLAIMED'
                      AND lease_token = ?
                      AND lease_until > ?
                    RETURNING attempts, lease_until
                    """,
                    (rs, rowNum) -> new StartResult(true, rs.getInt(1), rs.getTimestamp(2).toInstant()),
                    nowTs,
                    nowTs,
                    nowTs,
                    extendedLeaseUntilTs,
                    nowTs,
                    delivery.id(),
                    delivery.leaseToken(),
                    nowTs);
            if (updated.isEmpty()) {
                metrics.recordStaleWriteBlocked();
                log.warn(
                        "event=dispatch_stale_write_blocked phase=start deliveryId={} subscriptionId={} hashPrefix={}",
                        delivery.id(),
                        delivery.subscriptionId(),
                        delivery.endpointHashPrefix());
                return new StartResult(false, delivery.attempts(), delivery.leaseUntil());
            }
            return updated.get(0);
        });
    }

    /**
     * Fenced finalization after HTTP completes. For ACCEPTED_2XX, retries transient DB failures
     * idempotently inside the remaining lease window (reducing U1 likelihood).
     */
    boolean finalizeDelivery(ClaimedDelivery delivery, int attempts, PushTransport.PushSendResult result) {
        return finalizeDelivery(delivery, attempts, delivery.leaseUntil(), result);
    }

    boolean finalizeDelivery(
            ClaimedDelivery delivery,
            int attempts,
            Instant leaseUntil,
            PushTransport.PushSendResult result) {
        Instant retryWindowEnd = leaseUntil != null ? leaseUntil : delivery.leaseUntil();
        if (result.outcome() == PushTransport.Outcome.ACCEPTED_2XX) {
            int maxRetries = Math.max(1, properties.getFinalizeMaxRetries());
            for (int i = 1; i <= maxRetries; i++) {
                try {
                    return applySentFenced(delivery, result.httpStatus(), Instant.now(clock));
                } catch (RuntimeException ex) {
                    log.warn(
                            "event=delivery_sent_finalize_retry attempt={}/{} deliveryId={} subscriptionId={} hashPrefix={}",
                            i,
                            maxRetries,
                            delivery.id(),
                            delivery.subscriptionId(),
                            delivery.endpointHashPrefix());
                    if (i == maxRetries || !Instant.now(clock).isBefore(retryWindowEnd)) {
                        throw ex;
                    }
                    sleepQuietly(properties.getFinalizeRetryDelay());
                }
            }
            return false;
        }

        Instant now = Instant.now(clock);
        Timestamp nowTs = Timestamp.from(now);

        return Boolean.TRUE.equals(transactionTemplate.execute(status -> {
            return switch (result.outcome()) {
                case ACCEPTED_2XX -> throw new IllegalStateException("Handled above");
                case EXPIRED_ENDPOINT -> {
                    int rows = jdbcTemplate.update(
                            """
                            UPDATE reminder_deliveries
                            SET status = 'EXPIRED',
                                failure_reason = ?,
                                last_http_status = ?,
                                completed_at = ?,
                                lease_token = NULL,
                                lease_until = NULL,
                                updated_at = ?
                            WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                            """,
                            result.reasonCode(),
                            result.httpStatus() == null ? null : result.httpStatus().shortValue(),
                            nowTs,
                            nowTs,
                            delivery.id(),
                            delivery.leaseToken());
                    if (rows == 0) {
                        recordStale("expired", delivery);
                        yield false;
                    }
                    // R3: delegate conditional deactivation so a stale 404/410 never clobbers a concurrent POST re-registration.
                    subscriptionService.deactivateAsExpiredIfUnchanged(
                            delivery.subscriptionId(), result.reasonCode(), delivery.claimedSubUpdatedAt());
                    if ("EXPIRED_404".equals(result.reasonCode())) {
                        metrics.recordExpired404();
                    } else {
                        metrics.recordExpired410();
                    }
                    log.info(
                            "event=delivery_expired_endpoint deliveryId={} subscriptionId={} hashPrefix={} httpStatus={} reason={}",
                            delivery.id(),
                            delivery.subscriptionId(),
                            delivery.endpointHashPrefix(),
                            result.httpStatus(),
                            result.reasonCode());
                    yield true;
                }
                case PERMANENT_4XX -> {
                    int rows = jdbcTemplate.update(
                            """
                            UPDATE reminder_deliveries
                            SET status = 'FAILED',
                                failure_reason = 'PERMANENT_HTTP_4XX',
                                last_http_status = ?,
                                completed_at = ?,
                                lease_token = NULL,
                                lease_until = NULL,
                                updated_at = ?
                            WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                            """,
                            result.httpStatus() == null ? null : result.httpStatus().shortValue(),
                            nowTs,
                            nowTs,
                            delivery.id(),
                            delivery.leaseToken());
                    if (rows == 0) {
                        recordStale("permanent_4xx", delivery);
                        yield false;
                    }
                    metrics.recordFailedPermanent();
                    log.warn(
                            "event=delivery_failed_permanent deliveryId={} subscriptionId={} hashPrefix={} httpStatus={} reason={}",
                            delivery.id(),
                            delivery.subscriptionId(),
                            delivery.endpointHashPrefix(),
                            result.httpStatus(),
                            result.reasonCode());
                    yield true;
                }
                case AMBIGUOUS_IO -> {
                    // D-027 Option A (U2): isolate as non-retryable FAILED, never retry.
                    int rows = jdbcTemplate.update(
                            """
                            UPDATE reminder_deliveries
                            SET status = 'FAILED',
                                failure_reason = 'OUTCOME_AMBIGUOUS_NO_RETRY',
                                completed_at = ?,
                                lease_token = NULL,
                                lease_until = NULL,
                                updated_at = ?
                            WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                            """,
                            nowTs,
                            nowTs,
                            delivery.id(),
                            delivery.leaseToken());
                    if (rows == 0) {
                        recordStale("ambiguous_io", delivery);
                        yield false;
                    }
                    metrics.recordAmbiguous();
                    log.warn(
                            "event=delivery_ambiguous_isolated kind=U2 deliveryId={} subscriptionId={} hashPrefix={} reason={}",
                            delivery.id(),
                            delivery.subscriptionId(),
                            delivery.endpointHashPrefix(),
                            result.reasonCode());
                    yield true;
                }
                case RETRYABLE_HTTP, PRE_SEND_ERROR -> handleRetryableFailure(delivery, attempts, result, now, nowTs);
            };
        }));
    }

    private boolean handleRetryableFailure(
            ClaimedDelivery delivery,
            int attempts,
            PushTransport.PushSendResult result,
            Instant now,
            Timestamp nowTs) {
        // Check R2: if the user unsubscribed while HTTP was in flight, stop retrying immediately.
        List<Map<String, Object>> subRows = jdbcTemplate.queryForList(
                "SELECT active, deactivation_reason, next_due_at FROM push_subscriptions WHERE id = ? FOR SHARE",
                delivery.subscriptionId());
        boolean subActive = !subRows.isEmpty() && Boolean.TRUE.equals(subRows.get(0).get("active"));
        if (!subActive) {
            String reason = subRows.isEmpty()
                    ? "UNSUBSCRIBED"
                    : nonNullReason((String) subRows.get(0).get("deactivation_reason"));
            int rows = jdbcTemplate.update(
                    """
                    UPDATE reminder_deliveries
                    SET status = 'EXPIRED',
                        failure_reason = ?,
                        last_http_status = ?,
                        completed_at = ?,
                        lease_token = NULL,
                        lease_until = NULL,
                        updated_at = ?
                    WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                    """,
                    reason,
                    result.httpStatus() == null ? null : result.httpStatus().shortValue(),
                    nowTs,
                    nowTs,
                    delivery.id(),
                    delivery.leaseToken());
            if (rows == 0) {
                recordStale("retryable_unsub", delivery);
                return false;
            }
            metrics.recordExpiredUnsubscribed();
            return true;
        }

        Timestamp nextDueTs = (Timestamp) subRows.get(0).get("next_due_at");
        Instant nextDaySlot = nextDueTs == null ? null : nextDueTs.toInstant();
        Instant retryDeadline = ReminderScheduleCalculator.computeRetryDeadline(
                delivery.scheduledAt(), nextDaySlot, properties.getRetryMaxWindow());

        Duration backoff = null;
        if ("HTTP_429".equals(result.reasonCode()) || "HTTP_5XX".equals(result.reasonCode())) {
            backoff = ReminderScheduleCalculator.parseRetryAfter(
                    result.retryAfterHeader(), now, properties.getMinBackoff(), properties.getMaxBackoff());
        }
        if (backoff == null) {
            backoff = ReminderScheduleCalculator.computeExponentialBackoff(
                    attempts, properties.getMinBackoff(), properties.getMaxBackoff());
        }
        Instant nextAttemptAt = now.plus(backoff);

        if (attempts < properties.getMaxAttempts() && !nextAttemptAt.isAfter(retryDeadline)) {
            int rows = jdbcTemplate.update(
                    """
                    UPDATE reminder_deliveries
                    SET status = 'PENDING',
                        next_attempt_at = ?,
                        dispatch_started_at = NULL,
                        lease_token = NULL,
                        lease_until = NULL,
                        last_http_status = ?,
                        failure_reason = ?,
                        updated_at = ?
                    WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                    """,
                    Timestamp.from(nextAttemptAt),
                    result.httpStatus() == null ? null : result.httpStatus().shortValue(),
                    result.reasonCode(),
                    nowTs,
                    delivery.id(),
                    delivery.leaseToken());
            if (rows == 0) {
                recordStale("retry_pending", delivery);
                return false;
            }
            metrics.recordRetried();
            log.info(
                    "event=delivery_retry_scheduled deliveryId={} subscriptionId={} hashPrefix={} httpStatus={} reason={} attempt={} backoffMs={}",
                    delivery.id(),
                    delivery.subscriptionId(),
                    delivery.endpointHashPrefix(),
                    result.httpStatus(),
                    result.reasonCode(),
                    attempts,
                    backoff.toMillis());
            return true;
        }

        int rows = jdbcTemplate.update(
                """
                UPDATE reminder_deliveries
                SET status = 'FAILED',
                    failure_reason = 'RETRY_EXHAUSTED',
                    last_http_status = ?,
                    completed_at = ?,
                    lease_token = NULL,
                    lease_until = NULL,
                    updated_at = ?
                WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                """,
                result.httpStatus() == null ? null : result.httpStatus().shortValue(),
                nowTs,
                nowTs,
                delivery.id(),
                delivery.leaseToken());
        if (rows == 0) {
            recordStale("retry_exhausted", delivery);
            return false;
        }
        metrics.recordFailedRetryExhausted();
        log.warn(
                "event=delivery_failed_exhausted deliveryId={} subscriptionId={} hashPrefix={} httpStatus={} attempts={}",
                delivery.id(),
                delivery.subscriptionId(),
                delivery.endpointHashPrefix(),
                result.httpStatus(),
                attempts);
        return true;
    }

    private boolean applySentFenced(ClaimedDelivery delivery, Integer httpStatus, Instant now) {
        Consumer<UUID> hook = this.beforeSentCommitHook;
        if (hook != null) {
            hook.accept(delivery.id());
        }
        Timestamp nowTs = Timestamp.from(now);
        return Boolean.TRUE.equals(transactionTemplate.execute(status -> {
            int rows = jdbcTemplate.update(
                    """
                    UPDATE reminder_deliveries
                    SET status = 'SENT',
                        last_http_status = ?,
                        completed_at = ?,
                        lease_token = NULL,
                        lease_until = NULL,
                        updated_at = ?
                    WHERE id = ? AND status = 'CLAIMED' AND lease_token = ?
                    """,
                    httpStatus == null ? null : httpStatus.shortValue(),
                    nowTs,
                    nowTs,
                    delivery.id(),
                    delivery.leaseToken());
            if (rows == 0) {
                recordStale("sent", delivery);
                return false;
            }
            metrics.recordSent();
            log.info(
                    "event=delivery_sent deliveryId={} subscriptionId={} hashPrefix={} httpStatus={}",
                    delivery.id(),
                    delivery.subscriptionId(),
                    delivery.endpointHashPrefix(),
                    httpStatus);
            return true;
        }));
    }

    private void markExpiredInline(UUID deliveryId, String reason, Timestamp nowTs) {
        jdbcTemplate.update(
                """
                UPDATE reminder_deliveries
                SET status = 'EXPIRED',
                    failure_reason = ?,
                    completed_at = ?,
                    lease_token = NULL,
                    lease_until = NULL,
                    updated_at = ?
                WHERE id = ?
                """,
                reason,
                nowTs,
                nowTs,
                deliveryId);
        if ("UNSUBSCRIBED".equals(reason)) {
            metrics.recordExpiredUnsubscribed();
        } else {
            metrics.recordClientExpired();
        }
    }

    private void recordStale(String phase, ClaimedDelivery delivery) {
        metrics.recordStaleWriteBlocked();
        log.warn(
                "event=dispatch_stale_write_blocked phase={} deliveryId={} subscriptionId={} hashPrefix={}",
                phase,
                delivery.id(),
                delivery.subscriptionId(),
                delivery.endpointHashPrefix());
    }

    private static ClaimedDelivery toClaimedDelivery(Map<String, Object> row, UUID newToken, Instant leaseUntil) {
        return new ClaimedDelivery(
                (UUID) row.get("id"),
                (UUID) row.get("subscription_id"),
                ((Timestamp) row.get("scheduled_at")).toInstant(),
                ((Number) row.get("attempts")).intValue(),
                hashPrefix((String) row.get("endpoint_hash")),
                (String) row.get("endpoint_ciphertext"),
                (String) row.get("p256dh_ciphertext"),
                (String) row.get("auth_ciphertext"),
                (Timestamp) row.get("sub_updated_at"),
                newToken,
                leaseUntil);
    }

    private static String nonNullReason(String reason) {
        return reason == null ? "UNSUBSCRIBED" : reason;
    }

    private static String hashPrefix(String hexHash) {
        if (hexHash == null || hexHash.length() < 8) {
            return "unknown";
        }
        return hexHash.substring(0, 8);
    }

    private static void sleepQuietly(Duration delay) {
        try {
            Thread.sleep(Math.max(1L, delay.toMillis()));
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    record ClaimedDelivery(
            UUID id,
            UUID subscriptionId,
            Instant scheduledAt,
            int attempts,
            String endpointHashPrefix,
            String endpointCiphertext,
            String p256dhCiphertext,
            String authCiphertext,
            Timestamp claimedSubUpdatedAt,
            UUID leaseToken,
            Instant leaseUntil) {
    }

    record StartResult(boolean proceed, int attempts, Instant leaseUntil) {
    }
}
