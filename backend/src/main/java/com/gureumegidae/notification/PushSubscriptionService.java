package com.gureumegidae.notification;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Business logic for Web Push subscription registration, update, unsubscribe, and expiry.
 * Logging strictly emits event metadata and 8-char hash prefix only (AGENTS R19, NTF-05).
 */
@Service
public class PushSubscriptionService {

    private static final Logger log = LoggerFactory.getLogger(PushSubscriptionService.class);
    private static final String REASON_UNSUBSCRIBED = "UNSUBSCRIBED";

    private final PushSubscriptionRepository repository;
    private final PushSecretCrypto crypto;
    private final ReminderInputValidator validator;
    private final TransactionTemplate transactionTemplate;
    private final JdbcTemplate jdbcTemplate;
    private final Clock clock;
    private final String vapidPublicKey;

    @Autowired
    public PushSubscriptionService(
            PushSubscriptionRepository repository,
            PushSecretCrypto crypto,
            ReminderInputValidator validator,
            TransactionTemplate transactionTemplate,
            JdbcTemplate jdbcTemplate,
            @Value("${app.push.vapid-public-key:}") String vapidPublicKey) {
        this(repository, crypto, validator, transactionTemplate, jdbcTemplate, Clock.systemUTC(), vapidPublicKey);
    }

    PushSubscriptionService(
            PushSubscriptionRepository repository,
            PushSecretCrypto crypto,
            ReminderInputValidator validator,
            TransactionTemplate transactionTemplate,
            JdbcTemplate jdbcTemplate,
            Clock clock,
            String vapidPublicKey) {
        this.repository = repository;
        this.crypto = crypto;
        this.validator = validator;
        this.transactionTemplate = transactionTemplate;
        this.jdbcTemplate = jdbcTemplate;
        this.clock = clock;
        this.vapidPublicKey = vapidPublicKey == null ? "" : vapidPublicKey.trim();
    }

    public ReminderDtos.ReminderConfigResponse getPublicConfig() {
        boolean enabled = !vapidPublicKey.isEmpty();
        return new ReminderDtos.ReminderConfigResponse(enabled, enabled ? vapidPublicKey : null);
    }

    public RegistrationResult register(ReminderDtos.CreateReminderRequest request) {
        Instant now = Instant.now(clock);
        ReminderInputValidator.ValidatedRegistration validated = validator.validateCreate(request, now);
        try {
            return registerOnce(validated, now);
        } catch (DataIntegrityViolationException ex) {
            // Concurrent initial registration for the same endpoint_hash: retry once as update.
            return registerOnce(validated, Instant.now(clock));
        }
    }

    private RegistrationResult registerOnce(ReminderInputValidator.ValidatedRegistration validated, Instant now) {
        return transactionTemplate.execute(status -> {
            String endpointHash = crypto.sha256Hex(validated.endpoint());
            String rawManageToken = crypto.generateManageToken();
            String manageTokenHash = crypto.sha256Hex(rawManageToken);
            String endpointCiphertext = crypto.encrypt(validated.endpoint());
            String p256dhCiphertext = crypto.encrypt(validated.p256dh());
            String authCiphertext = crypto.encrypt(validated.auth());

            Optional<PushSubscriptionEntity> existingOpt = repository.findByEndpointHash(endpointHash);
            boolean created;
            PushSubscriptionEntity saved;

            if (existingOpt.isPresent()) {
                created = false;
                PushSubscriptionEntity existing = existingOpt.get();
                ReminderScheduleCalculator.NextSlot nextSlot = resolveNextSlot(
                        existing.getId(), now, validated.remindTime(), validated.timeZone());
                existing.reregister(
                        endpointCiphertext,
                        p256dhCiphertext,
                        authCiphertext,
                        validated.remindTime(),
                        validated.timeZone(),
                        validated.expirationTime(),
                        manageTokenHash,
                        nextSlot.dueAtUtc(),
                        nextSlot.localDate(),
                        now);
                saved = repository.saveAndFlush(existing);
                log.info(
                        "event=subscription_reregistered id={} hashPrefix={} remindTime={} timeZone={} active=true",
                        saved.getId(),
                        crypto.hashPrefix(endpointHash),
                        saved.getRemindTime(),
                        saved.getTimeZone());
            } else {
                created = true;
                ReminderScheduleCalculator.NextSlot nextSlot = ReminderScheduleCalculator.nextSlotAtOrAfter(
                        now, validated.remindTime(), validated.timeZone(), null);
                PushSubscriptionEntity entity = new PushSubscriptionEntity(
                        UUID.randomUUID(),
                        endpointHash,
                        endpointCiphertext,
                        p256dhCiphertext,
                        authCiphertext,
                        validated.remindTime(),
                        validated.timeZone(),
                        validated.expirationTime(),
                        manageTokenHash,
                        nextSlot.dueAtUtc(),
                        nextSlot.localDate(),
                        now);
                saved = repository.saveAndFlush(entity);
                log.info(
                        "event=subscription_registered id={} hashPrefix={} remindTime={} timeZone={} active=true",
                        saved.getId(),
                        crypto.hashPrefix(endpointHash),
                        saved.getRemindTime(),
                        saved.getTimeZone());
            }

            ReminderDtos.ReminderRegistrationResponse body = new ReminderDtos.ReminderRegistrationResponse(
                    saved.getId(),
                    saved.getRemindTime(),
                    saved.getTimeZone(),
                    saved.isActive(),
                    rawManageToken,
                    saved.getUpdatedAt());
            return new RegistrationResult(created, body);
        });
    }

    public ReminderDtos.ReminderSummaryResponse update(
            UUID id, String authorizationHeader, ReminderDtos.UpdateReminderRequest request) {
        String rawToken = validator.extractBearerToken(authorizationHeader);
        ReminderInputValidator.ValidatedUpdate validated = validator.validateUpdate(request);
        Instant now = Instant.now(clock);

        return transactionTemplate.execute(status -> {
            PushSubscriptionEntity entity = repository
                    .findById(id)
                    .orElseThrow(() -> ReminderApiException.notFound("Subscription not found"));

            if (!crypto.constantTimeHashEquals(entity.getManageTokenHash(), rawToken)) {
                log.warn("event=subscription_auth_failed action=update id={}", id);
                throw ReminderApiException.forbidden("Invalid manage token");
            }

            if (!entity.isActive()) {
                log.info(
                        "event=subscription_update_conflict id={} reason={}",
                        id,
                        entity.getDeactivationReason());
                throw ReminderApiException.conflict("Subscription is inactive or expired");
            }

            String targetRemindTime = validated.remindTime() != null ? validated.remindTime() : entity.getRemindTime();
            String targetTimeZone = validated.timeZone() != null ? validated.timeZone() : entity.getTimeZone();
            ReminderScheduleCalculator.NextSlot nextSlot =
                    resolveNextSlot(entity.getId(), now, targetRemindTime, targetTimeZone);

            entity.updateSchedule(
                    validated.remindTime(),
                    validated.timeZone(),
                    nextSlot.dueAtUtc(),
                    nextSlot.localDate(),
                    now);
            PushSubscriptionEntity saved = repository.saveAndFlush(entity);
            log.info(
                    "event=subscription_updated id={} hashPrefix={} remindTime={} timeZone={}",
                    saved.getId(),
                    crypto.hashPrefix(saved.getEndpointHash()),
                    saved.getRemindTime(),
                    saved.getTimeZone());
            return new ReminderDtos.ReminderSummaryResponse(
                    saved.getId(),
                    saved.getRemindTime(),
                    saved.getTimeZone(),
                    saved.isActive(),
                    saved.getUpdatedAt());
        });
    }

    public void unsubscribe(UUID id, String authorizationHeader) {
        String rawToken = validator.extractBearerToken(authorizationHeader);
        Instant now = Instant.now(clock);

        transactionTemplate.executeWithoutResult(status -> {
            PushSubscriptionEntity entity = repository
                    .findById(id)
                    .orElseThrow(() -> ReminderApiException.notFound("Subscription not found"));

            if (!crypto.constantTimeHashEquals(entity.getManageTokenHash(), rawToken)) {
                log.warn("event=subscription_auth_failed action=unsubscribe id={}", id);
                throw ReminderApiException.forbidden("Invalid manage token");
            }

            if (!entity.isActive()) {
                log.info(
                        "event=subscription_unsubscribe_idempotent id={} reason={}",
                        id,
                        entity.getDeactivationReason());
                return;
            }

            entity.deactivate(REASON_UNSUBSCRIBED, now);
            repository.saveAndFlush(entity);
            // R1: atomically expire all PENDING deliveries in the same TX so retries stop immediately.
            int cancelled = jdbcTemplate.update(
                    """
                    UPDATE reminder_deliveries
                    SET status = 'EXPIRED',
                        failure_reason = ?,
                        completed_at = ?,
                        lease_token = NULL,
                        lease_until = NULL,
                        updated_at = ?
                    WHERE subscription_id = ?
                      AND status = 'PENDING'
                    """,
                    REASON_UNSUBSCRIBED,
                    Timestamp.from(now),
                    Timestamp.from(now),
                    entity.getId());
            log.info(
                    "event=subscription_unsubscribed id={} hashPrefix={} reason={} cancelledPending={}",
                    entity.getId(),
                    crypto.hashPrefix(entity.getEndpointHash()),
                    REASON_UNSUBSCRIBED,
                    cancelled);
        });
    }

    /**
     * Service-level deactivation hook for V2-P3-03 dispatch workers handling 404/410 responses
     * or client expiration metadata. Intentionally not exposed as a public HTTP endpoint.
     */
    public boolean deactivateAsExpired(UUID id, String reason) {
        String validReason = validator.validateExpirationReason(reason);
        Instant now = Instant.now(clock);
        return Boolean.TRUE.equals(transactionTemplate.execute(status -> {
            Optional<PushSubscriptionEntity> entityOpt = repository.findById(id);
            if (entityOpt.isEmpty()) {
                return false;
            }
            PushSubscriptionEntity entity = entityOpt.get();
            if (!entity.isActive()) {
                return false;
            }
            entity.deactivate(validReason, now);
            repository.saveAndFlush(entity);
            log.info(
                    "event=subscription_expired id={} hashPrefix={} reason={}",
                    entity.getId(),
                    crypto.hashPrefix(entity.getEndpointHash()),
                    validReason);
            return true;
        }));
    }

    /**
     * R3 conditional expiration guard for dispatch workers handling 404/410:
     * only deactivates if the subscription has not been updated/re-registered after claimedSubUpdatedAt.
     */
    public boolean deactivateAsExpiredIfUnchanged(UUID id, String reason, Timestamp claimedSubUpdatedAt) {
        String validReason = validator.validateExpirationReason(reason);
        Instant now = Instant.now(clock);
        Timestamp nowTs = Timestamp.from(now);
        return Boolean.TRUE.equals(transactionTemplate.execute(status -> {
            int updated = jdbcTemplate.update(
                    """
                    UPDATE push_subscriptions
                    SET active = FALSE,
                        deactivation_reason = ?,
                        deactivated_at = ?,
                        next_due_at = NULL,
                        next_due_local_date = NULL,
                        updated_at = ?
                    WHERE id = ?
                      AND active = TRUE
                      AND updated_at <= ?
                    """,
                    validReason,
                    nowTs,
                    nowTs,
                    id,
                    claimedSubUpdatedAt);
            if (updated > 0) {
                log.info("event=subscription_expired id={} reason={} guarded=true", id, validReason);
            }
            return updated > 0;
        }));
    }

    /**
     * R4 guard: if a delivery row already exists for today's local date in the target zone,
     * schedule the next slot starting from tomorrow so we never fire twice on the same local date.
     */
    private ReminderScheduleCalculator.NextSlot resolveNextSlot(
            UUID subscriptionId, Instant now, String remindTime, String timeZone) {
        LocalDate targetLocalToday = now.atZone(ZoneId.of(timeZone)).toLocalDate();
        List<Integer> existing = jdbcTemplate.query(
                """
                SELECT 1
                FROM reminder_deliveries
                WHERE subscription_id = ?
                  AND kind = 'DAILY'
                  AND local_date = ?
                LIMIT 1
                """,
                (rs, rowNum) -> rs.getInt(1),
                subscriptionId,
                Date.valueOf(targetLocalToday));
        LocalDate minExclusive = existing.isEmpty() ? null : targetLocalToday;
        return ReminderScheduleCalculator.nextSlotAtOrAfter(now, remindTime, timeZone, minExclusive);
    }

    public record RegistrationResult(boolean created, ReminderDtos.ReminderRegistrationResponse body) {}
}
