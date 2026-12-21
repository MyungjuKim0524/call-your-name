-- V2-P3-01 baseline migration.
-- Notification domain tables (push_subscriptions, reminder_deliveries, etc.) are added in V2-P3-02+.
-- Do not touch v1 guestbook schema (supabase/schema.sql).

CREATE TABLE IF NOT EXISTS v2_bootstrap_marker (
    marker_key   VARCHAR(64) PRIMARY KEY,
    marker_value VARCHAR(64) NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO v2_bootstrap_marker (marker_key, marker_value)
VALUES ('baseline', 'v2-p3-01')
ON CONFLICT (marker_key) DO NOTHING;
