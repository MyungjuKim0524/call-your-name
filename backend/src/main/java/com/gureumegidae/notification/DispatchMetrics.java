package com.gureumegidae.notification;

import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Component;

/**
 * Thread-safe dispatch counters for QA16~18 and D-027 ambiguous-outcome separation.
 * Contains aggregate integers only — no PII, endpoints, or tokens.
 */
@Component
public class DispatchMetrics {

    private final AtomicLong enqueuedPending = new AtomicLong();
    private final AtomicLong windowMissed = new AtomicLong();
    private final AtomicLong clientExpired = new AtomicLong();
    private final AtomicLong claimed = new AtomicLong();
    private final AtomicLong reclaimedPreSend = new AtomicLong();
    private final AtomicLong httpAttempts = new AtomicLong();
    private final AtomicLong sent = new AtomicLong();
    private final AtomicLong retried = new AtomicLong();
    private final AtomicLong failedRetryExhausted = new AtomicLong();
    private final AtomicLong failedPermanent = new AtomicLong();
    private final AtomicLong ambiguousCount = new AtomicLong();
    private final AtomicLong expiredUnsubscribed = new AtomicLong();
    private final AtomicLong expired404 = new AtomicLong();
    private final AtomicLong expired410 = new AtomicLong();
    private final AtomicLong staleWriteBlocked = new AtomicLong();

    public void reset() {
        enqueuedPending.set(0);
        windowMissed.set(0);
        clientExpired.set(0);
        claimed.set(0);
        reclaimedPreSend.set(0);
        httpAttempts.set(0);
        sent.set(0);
        retried.set(0);
        failedRetryExhausted.set(0);
        failedPermanent.set(0);
        ambiguousCount.set(0);
        expiredUnsubscribed.set(0);
        expired404.set(0);
        expired410.set(0);
        staleWriteBlocked.set(0);
    }

    public void recordEnqueuedPending() {
        enqueuedPending.incrementAndGet();
    }

    public void recordWindowMissed() {
        windowMissed.incrementAndGet();
    }

    public void recordClientExpired() {
        clientExpired.incrementAndGet();
    }

    public void recordClaimed() {
        claimed.incrementAndGet();
    }

    public void recordReclaimedPreSend() {
        reclaimedPreSend.incrementAndGet();
    }

    public void recordHttpAttempt() {
        httpAttempts.incrementAndGet();
    }

    public void recordSent() {
        sent.incrementAndGet();
    }

    public void recordRetried() {
        retried.incrementAndGet();
    }

    public void recordFailedRetryExhausted() {
        failedRetryExhausted.incrementAndGet();
    }

    public void recordFailedPermanent() {
        failedPermanent.incrementAndGet();
    }

    public void recordAmbiguous() {
        ambiguousCount.incrementAndGet();
    }

    public void recordExpiredUnsubscribed() {
        expiredUnsubscribed.incrementAndGet();
    }

    public void recordExpired404() {
        expired404.incrementAndGet();
    }

    public void recordExpired410() {
        expired410.incrementAndGet();
    }

    public void recordStaleWriteBlocked() {
        staleWriteBlocked.incrementAndGet();
    }

    public long getEnqueuedPending() {
        return enqueuedPending.get();
    }

    public long getWindowMissed() {
        return windowMissed.get();
    }

    public long getClientExpired() {
        return clientExpired.get();
    }

    public long getClaimed() {
        return claimed.get();
    }

    public long getReclaimedPreSend() {
        return reclaimedPreSend.get();
    }

    public long getHttpAttempts() {
        return httpAttempts.get();
    }

    public long getSent() {
        return sent.get();
    }

    public long getRetried() {
        return retried.get();
    }

    public long getFailedRetryExhausted() {
        return failedRetryExhausted.get();
    }

    public long getFailedPermanent() {
        return failedPermanent.get();
    }

    public long getAmbiguousCount() {
        return ambiguousCount.get();
    }

    public long getExpiredUnsubscribed() {
        return expiredUnsubscribed.get();
    }

    public long getExpired404() {
        return expired404.get();
    }

    public long getExpired410() {
        return expired410.get();
    }

    public long getStaleWriteBlocked() {
        return staleWriteBlocked.get();
    }

    public Snapshot snapshot() {
        return new Snapshot(
                enqueuedPending.get(),
                windowMissed.get(),
                clientExpired.get(),
                claimed.get(),
                reclaimedPreSend.get(),
                httpAttempts.get(),
                sent.get(),
                retried.get(),
                failedRetryExhausted.get(),
                failedPermanent.get(),
                ambiguousCount.get(),
                expiredUnsubscribed.get(),
                expired404.get(),
                expired410.get(),
                staleWriteBlocked.get());
    }

    public record Snapshot(
            long enqueuedPending,
            long windowMissed,
            long clientExpired,
            long claimed,
            long reclaimedPreSend,
            long httpAttempts,
            long sent,
            long retried,
            long failedRetryExhausted,
            long failedPermanent,
            long ambiguousCount,
            long expiredUnsubscribed,
            long expired404,
            long expired410,
            long staleWriteBlocked) {
    }
}
