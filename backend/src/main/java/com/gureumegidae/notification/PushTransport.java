package com.gureumegidae.notification;

/**
 * Abstraction for sending a minimal Web Push message.
 * Keeps HTTP transport swappable between the local JDK fake push client (V2-P3-03)
 * and VAPID/RFC 8291 encryption transport (V2-P3-04) without adding new dependencies.
 */
public interface PushTransport {

    PushSendResult send(PushSendRequest request);

    record PushSendRequest(
            String endpoint,
            String p256dh,
            String auth,
            String messageCode,
            String deliveryId) {
    }

    enum Outcome {
        /** Explicit 2xx acceptance by the push service. */
        ACCEPTED_2XX,
        /** Explicit 429 or 5xx rejection — safe to retry with backoff. */
        RETRYABLE_HTTP,
        /** Explicit 404 or 410 — endpoint expired, deactivate subscription. */
        EXPIRED_ENDPOINT,
        /** Permanent 4xx (400, 401, 403, 413, etc.) — stop retrying, keep subscription. */
        PERMANENT_4XX,
        /** Failure strictly before sending the HTTP request body (DNS, connect refused, connect timeout). */
        PRE_SEND_ERROR,
        /**
         * Ambiguous post-send I/O failure (read timeout, EOF, socket reset).
         * Per D-027 Option A, isolated as non-retryable FAILED (OUTCOME_AMBIGUOUS_NO_RETRY).
         */
        AMBIGUOUS_IO
    }

    record PushSendResult(Outcome outcome, Integer httpStatus, String retryAfterHeader, String reasonCode) {
        public static PushSendResult accepted(int status) {
            return new PushSendResult(Outcome.ACCEPTED_2XX, status, null, null);
        }

        public static PushSendResult retryableHttp(int status, String retryAfter, String reasonCode) {
            return new PushSendResult(Outcome.RETRYABLE_HTTP, status, retryAfter, reasonCode);
        }

        public static PushSendResult expired(int status) {
            String reason = status == 404 ? "EXPIRED_404" : "EXPIRED_410";
            return new PushSendResult(Outcome.EXPIRED_ENDPOINT, status, null, reason);
        }

        public static PushSendResult permanent4xx(int status) {
            return new PushSendResult(Outcome.PERMANENT_4XX, status, null, "PERMANENT_HTTP_4XX");
        }

        /**
         * Local, pre-network failure that retrying cannot fix (no VAPID configuration, invalid stored key).
         * Classified like a permanent 4xx (stop retrying, keep subscription) without an HTTP status.
         */
        public static PushSendResult permanentLocal(String reasonCode) {
            return new PushSendResult(Outcome.PERMANENT_4XX, null, null, reasonCode);
        }

        public static PushSendResult preSendError() {
            return new PushSendResult(Outcome.PRE_SEND_ERROR, null, null, "CONNECT_ERROR");
        }

        public static PushSendResult ambiguousIo(String reasonCode) {
            return new PushSendResult(Outcome.AMBIGUOUS_IO, null, null, reasonCode);
        }
    }
}
