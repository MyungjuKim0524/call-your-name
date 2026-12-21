package com.gureumegidae.notification;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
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
    private final Clock clock;
    private final String vapidPublicKey;

    @Autowired
    public PushSubscriptionService(
            PushSubscriptionRepository repository,
            PushSecretCrypto crypto,
            ReminderInputValidator validator,
            TransactionTemplate transactionTemplate,
            @Value("${app.push.vapid-public-key:}") String vapidPublicKey) {
        this(repository, crypto, validator, transactionTemplate, Clock.systemUTC(), vapidPublicKey);
    }

    PushSubscriptionService(
            PushSubscriptionRepository repository,
            PushSecretCrypto crypto,
            ReminderInputValidator validator,
            TransactionTemplate transactionTemplate,
            Clock clock,
            String vapidPublicKey) {
        this.repository = repository;
        this.crypto = crypto;
        this.validator = validator;
        this.transactionTemplate = transactionTemplate;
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
                existing.reregister(
                        endpointCiphertext,
                        p256dhCiphertext,
                        authCiphertext,
                        validated.remindTime(),
                        validated.timeZone(),
                        validated.expirationTime(),
                        manageTokenHash,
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

            entity.updateSchedule(validated.remindTime(), validated.timeZone(), now);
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
            log.info(
                    "event=subscription_unsubscribed id={} hashPrefix={} reason={}",
                    entity.getId(),
                    crypto.hashPrefix(entity.getEndpointHash()),
                    REASON_UNSUBSCRIBED);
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

    public record RegistrationResult(boolean created, ReminderDtos.ReminderRegistrationResponse body) {}
}
