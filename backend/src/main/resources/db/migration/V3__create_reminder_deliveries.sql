-- V2-P3-03: Reminder dispatch engine schema (additive to V1 and V2).
-- Uses VARCHAR(n) instead of CHAR(n) for Hibernate 7.4 ddl-auto=validate compatibility.
-- No user name, worry, emotion, letter, or plaintext endpoint/key is stored (AGENTS R19, NTF-05).

ALTER TABLE push_subscriptions
    ADD COLUMN next_due_at TIMESTAMPTZ,
    ADD COLUMN next_due_local_date DATE;

-- Backfill any pre-existing active rows with the earliest slot S(d) >= NOW() in the subscriber's zone.
WITH computed AS (
    SELECT
        id,
        (NOW() AT TIME ZONE time_zone)::date AS today_local,
        ((NOW() AT TIME ZONE time_zone)::date + remind_time::time) AT TIME ZONE time_zone AS today_slot_utc
    FROM push_subscriptions
    WHERE active = TRUE
)
UPDATE push_subscriptions s
SET
    next_due_local_date = CASE
        WHEN c.today_slot_utc >= NOW() THEN c.today_local
        ELSE c.today_local + 1
    END,
    next_due_at = CASE
        WHEN c.today_slot_utc >= NOW() THEN c.today_slot_utc
        ELSE ((c.today_local + 1) + s.remind_time::time) AT TIME ZONE s.time_zone
    END
FROM computed c
WHERE s.id = c.id;

ALTER TABLE push_subscriptions
    ADD CONSTRAINT chk_push_subscriptions_next_due_state
        CHECK (
            (active = TRUE AND next_due_at IS NOT NULL AND next_due_local_date IS NOT NULL)
            OR (active = FALSE AND next_due_at IS NULL AND next_due_local_date IS NULL)
        );

CREATE INDEX idx_push_subscriptions_active_next_due
    ON push_subscriptions (next_due_at, id)
    WHERE active = TRUE;

CREATE TABLE reminder_deliveries (
    id                  UUID PRIMARY KEY,
    subscription_id     UUID NOT NULL REFERENCES push_subscriptions(id),
    kind                VARCHAR(16) NOT NULL,
    local_date          DATE NOT NULL,
    scheduled_at        TIMESTAMPTZ NOT NULL,
    status              VARCHAR(16) NOT NULL,
    attempts            INTEGER NOT NULL DEFAULT 0,
    next_attempt_at     TIMESTAMPTZ,
    claimed_by          VARCHAR(64),
    lease_token         UUID,
    lease_until         TIMESTAMPTZ,
    claimed_sub_updated_at TIMESTAMPTZ,
    dispatch_started_at TIMESTAMPTZ,
    first_attempted_at  TIMESTAMPTZ,
    attempted_at        TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    last_http_status    SMALLINT,
    failure_reason      VARCHAR(64),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_reminder_deliveries_sub_kind_date
        UNIQUE (subscription_id, kind, local_date),
    CONSTRAINT chk_reminder_deliveries_kind
        CHECK (kind IN ('DAILY', 'ONE_OFF')),
    CONSTRAINT chk_reminder_deliveries_status
        CHECK (status IN ('PENDING', 'CLAIMED', 'SENT', 'FAILED', 'EXPIRED')),
    CONSTRAINT chk_reminder_deliveries_attempts_non_negative
        CHECK (attempts >= 0),
    CONSTRAINT chk_reminder_deliveries_failure_reason
        CHECK (
            failure_reason IS NULL
            OR failure_reason IN (
                'UNSUBSCRIBED',
                'EXPIRED_404',
                'EXPIRED_410',
                'CLIENT_EXPIRED',
                'WINDOW_MISSED',
                'HTTP_429',
                'HTTP_5XX',
                'CONNECT_ERROR',
                'READ_TIMEOUT',
                'RETRY_EXHAUSTED',
                'PERMANENT_HTTP_4XX',
                'OUTCOME_AMBIGUOUS_NO_RETRY'
            )
        ),
    CONSTRAINT chk_reminder_deliveries_state_invariants
        CHECK (
            (
                status = 'PENDING'
                AND next_attempt_at IS NOT NULL
                AND lease_token IS NULL
                AND lease_until IS NULL
                AND completed_at IS NULL
            )
            OR (
                status = 'CLAIMED'
                AND claimed_by IS NOT NULL
                AND lease_token IS NOT NULL
                AND lease_until IS NOT NULL
                AND completed_at IS NULL
            )
            OR (
                status IN ('SENT', 'FAILED', 'EXPIRED')
                AND lease_token IS NULL
                AND lease_until IS NULL
                AND completed_at IS NOT NULL
                AND (status <> 'SENT' OR first_attempted_at IS NOT NULL)
            )
        )
);

CREATE INDEX idx_reminder_deliveries_pending_due
    ON reminder_deliveries (next_attempt_at, id)
    WHERE status = 'PENDING';

CREATE INDEX idx_reminder_deliveries_claimed_lease
    ON reminder_deliveries (lease_until, id)
    WHERE status = 'CLAIMED';

CREATE INDEX idx_reminder_deliveries_sub_pending
    ON reminder_deliveries (subscription_id)
    WHERE status = 'PENDING';
