package com.gureumegidae.notification;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * JPA entity for V2 Web Push subscriptions.
 * Sensitive push capability values (endpoint, p256dh, auth) are stored AES-256-GCM encrypted.
 * Only SHA-256 hashes of endpoint and manageToken are stored in plain hex.
 */
@Entity
@Table(name = "push_subscriptions")
public class PushSubscriptionEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "endpoint_hash", nullable = false, unique = true, length = 64)
    private String endpointHash;

    @Column(name = "endpoint_ciphertext", nullable = false, columnDefinition = "TEXT")
    private String endpointCiphertext;

    @Column(name = "p256dh_ciphertext", nullable = false, columnDefinition = "TEXT")
    private String p256dhCiphertext;

    @Column(name = "auth_ciphertext", nullable = false, columnDefinition = "TEXT")
    private String authCiphertext;

    @Column(name = "remind_time", nullable = false, length = 5)
    private String remindTime;

    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone;

    @Column(name = "active", nullable = false)
    private boolean active;

    @Column(name = "deactivation_reason", length = 32)
    private String deactivationReason;

    @Column(name = "deactivated_at")
    private Instant deactivatedAt;

    @Column(name = "expiration_time")
    private Instant expirationTime;

    @Column(name = "manage_token_hash", nullable = false, length = 64)
    private String manageTokenHash;

    @Column(name = "next_due_at")
    private Instant nextDueAt;

    @Column(name = "next_due_local_date")
    private LocalDate nextDueLocalDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PushSubscriptionEntity() {
        // JPA
    }

    public PushSubscriptionEntity(
            UUID id,
            String endpointHash,
            String endpointCiphertext,
            String p256dhCiphertext,
            String authCiphertext,
            String remindTime,
            String timeZone,
            Instant expirationTime,
            String manageTokenHash,
            Instant nextDueAt,
            LocalDate nextDueLocalDate,
            Instant now) {
        this.id = id;
        this.endpointHash = endpointHash;
        this.endpointCiphertext = endpointCiphertext;
        this.p256dhCiphertext = p256dhCiphertext;
        this.authCiphertext = authCiphertext;
        this.remindTime = remindTime;
        this.timeZone = timeZone;
        this.active = true;
        this.deactivationReason = null;
        this.deactivatedAt = null;
        this.expirationTime = expirationTime;
        this.manageTokenHash = manageTokenHash;
        this.nextDueAt = nextDueAt;
        this.nextDueLocalDate = nextDueLocalDate;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void reregister(
            String endpointCiphertext,
            String p256dhCiphertext,
            String authCiphertext,
            String remindTime,
            String timeZone,
            Instant expirationTime,
            String newManageTokenHash,
            Instant nextDueAt,
            LocalDate nextDueLocalDate,
            Instant now) {
        this.endpointCiphertext = endpointCiphertext;
        this.p256dhCiphertext = p256dhCiphertext;
        this.authCiphertext = authCiphertext;
        this.remindTime = remindTime;
        this.timeZone = timeZone;
        this.active = true;
        this.deactivationReason = null;
        this.deactivatedAt = null;
        this.expirationTime = expirationTime;
        this.manageTokenHash = newManageTokenHash;
        this.nextDueAt = nextDueAt;
        this.nextDueLocalDate = nextDueLocalDate;
        this.updatedAt = now;
    }

    public void updateSchedule(
            String remindTime,
            String timeZone,
            Instant nextDueAt,
            LocalDate nextDueLocalDate,
            Instant now) {
        if (remindTime != null) {
            this.remindTime = remindTime;
        }
        if (timeZone != null) {
            this.timeZone = timeZone;
        }
        this.nextDueAt = nextDueAt;
        this.nextDueLocalDate = nextDueLocalDate;
        this.updatedAt = now;
    }

    public void deactivate(String reason, Instant now) {
        this.active = false;
        this.deactivationReason = reason;
        this.deactivatedAt = now;
        this.nextDueAt = null;
        this.nextDueLocalDate = null;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getEndpointHash() {
        return endpointHash;
    }

    public String getEndpointCiphertext() {
        return endpointCiphertext;
    }

    public String getP256dhCiphertext() {
        return p256dhCiphertext;
    }

    public String getAuthCiphertext() {
        return authCiphertext;
    }

    public String getRemindTime() {
        return remindTime;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public boolean isActive() {
        return active;
    }

    public String getDeactivationReason() {
        return deactivationReason;
    }

    public Instant getDeactivatedAt() {
        return deactivatedAt;
    }

    public Instant getExpirationTime() {
        return expirationTime;
    }

    public String getManageTokenHash() {
        return manageTokenHash;
    }

    public Instant getNextDueAt() {
        return nextDueAt;
    }

    public LocalDate getNextDueLocalDate() {
        return nextDueLocalDate;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
