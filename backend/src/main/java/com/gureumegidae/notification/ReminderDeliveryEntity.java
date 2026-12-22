package com.gureumegidae.notification;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * JPA entity matching V3 reminder_deliveries schema.
 * Never duplicates endpoint/keys/user content; references push_subscriptions by UUID FK only (R19).
 */
@Entity
@Table(name = "reminder_deliveries")
public class ReminderDeliveryEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "subscription_id", nullable = false, updatable = false)
    private UUID subscriptionId;

    @Column(name = "kind", nullable = false, length = 16, updatable = false)
    private String kind;

    @Column(name = "local_date", nullable = false, updatable = false)
    private LocalDate localDate;

    @Column(name = "scheduled_at", nullable = false, updatable = false)
    private Instant scheduledAt;

    @Column(name = "status", nullable = false, length = 16)
    private String status;

    @Column(name = "attempts", nullable = false)
    private int attempts;

    @Column(name = "next_attempt_at")
    private Instant nextAttemptAt;

    @Column(name = "claimed_by", length = 64)
    private String claimedBy;

    @Column(name = "lease_token")
    private UUID leaseToken;

    @Column(name = "lease_until")
    private Instant leaseUntil;

    @Column(name = "claimed_sub_updated_at")
    private Instant claimedSubUpdatedAt;

    @Column(name = "dispatch_started_at")
    private Instant dispatchStartedAt;

    @Column(name = "first_attempted_at")
    private Instant firstAttemptedAt;

    @Column(name = "attempted_at")
    private Instant attemptedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "last_http_status")
    private Short lastHttpStatus;

    @Column(name = "failure_reason", length = 64)
    private String failureReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ReminderDeliveryEntity() {
        // JPA
    }

    public UUID getId() {
        return id;
    }

    public UUID getSubscriptionId() {
        return subscriptionId;
    }

    public String getKind() {
        return kind;
    }

    public LocalDate getLocalDate() {
        return localDate;
    }

    public Instant getScheduledAt() {
        return scheduledAt;
    }

    public String getStatus() {
        return status;
    }

    public int getAttempts() {
        return attempts;
    }

    public Instant getNextAttemptAt() {
        return nextAttemptAt;
    }

    public String getClaimedBy() {
        return claimedBy;
    }

    public UUID getLeaseToken() {
        return leaseToken;
    }

    public Instant getLeaseUntil() {
        return leaseUntil;
    }

    public Instant getClaimedSubUpdatedAt() {
        return claimedSubUpdatedAt;
    }

    public Instant getDispatchStartedAt() {
        return dispatchStartedAt;
    }

    public Instant getFirstAttemptedAt() {
        return firstAttemptedAt;
    }

    public Instant getAttemptedAt() {
        return attemptedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public Short getLastHttpStatus() {
        return lastHttpStatus;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
