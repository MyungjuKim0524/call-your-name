-- V2-P3-02: Web Push notification subscription storage.
-- No user name, worry, emotion, letter, or activity data is stored on the server (AGENTS R19, PRD_V2 NTF-05).
-- Do not touch v1 guestbook schema (supabase/schema.sql).

CREATE TABLE push_subscriptions (
    id                  UUID PRIMARY KEY,
    endpoint_hash       VARCHAR(64) NOT NULL,
    endpoint_ciphertext TEXT NOT NULL,
    p256dh_ciphertext   TEXT NOT NULL,
    auth_ciphertext     TEXT NOT NULL,
    remind_time         VARCHAR(5) NOT NULL,
    time_zone           VARCHAR(64) NOT NULL,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    deactivation_reason VARCHAR(32),
    deactivated_at      TIMESTAMPTZ,
    expiration_time     TIMESTAMPTZ,
    manage_token_hash   VARCHAR(64) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_push_subscriptions_endpoint_hash UNIQUE (endpoint_hash),
    CONSTRAINT chk_push_subscriptions_endpoint_hash_hex
        CHECK (endpoint_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT chk_push_subscriptions_manage_token_hash_hex
        CHECK (manage_token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT chk_push_subscriptions_remind_time
        CHECK (remind_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    CONSTRAINT chk_push_subscriptions_time_zone
        CHECK (char_length(time_zone) BETWEEN 1 AND 64 AND time_zone ~ '^[A-Za-z0-9_+\-/]+$'),
    CONSTRAINT chk_push_subscriptions_deactivation_reason
        CHECK (
            deactivation_reason IS NULL
            OR deactivation_reason IN ('UNSUBSCRIBED', 'EXPIRED_404', 'EXPIRED_410', 'CLIENT_EXPIRED')
        ),
    CONSTRAINT chk_push_subscriptions_active_state
        CHECK (
            (active = TRUE AND deactivated_at IS NULL AND deactivation_reason IS NULL)
            OR (active = FALSE AND deactivated_at IS NOT NULL AND deactivation_reason IS NOT NULL)
        )
);

CREATE INDEX idx_push_subscriptions_active_time_zone
    ON push_subscriptions (active, time_zone, remind_time)
    WHERE active = TRUE;
