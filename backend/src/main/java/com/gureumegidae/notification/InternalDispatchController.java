package com.gureumegidae.notification;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BooleanSupplier;
import java.util.function.LongSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated one-shot dispatch trigger for the free pilot (V2-P3-04 G1, D-028).
 *
 * <p>An external scheduler (Cloudflare Workers Cron, {@code docs/pilot/}) calls this once per minute so a single
 * Render Free web service can run the same dispatch engine the local worker uses.
 * <ul>
 *   <li>Disabled by default ({@code CRON_TRIGGER_ENABLED=false}) → 404, as if the route did not exist.</li>
 *   <li>Enabled requires a token of at least 32 characters, otherwise startup fails (fail closed).</li>
 *   <li>Bearer token compared via SHA-256 digests in constant time; the token is never logged.</li>
 *   <li>Single-flight per instance: an overlapping call returns 409 {@code skipped_in_flight}.
 *       Cross-instance safety still comes from {@code FOR UPDATE SKIP LOCKED} and leases.</li>
 *   <li>Starts work only while there is time for another delivery attempt, and returns counts only.</li>
 *   <li>Not mapped for CORS and outside the {@code /api/v1/**} browser API.</li>
 * </ul>
 */
@RestController
public class InternalDispatchController {

    static final int MIN_TOKEN_LENGTH = 32;
    private static final Logger log = LoggerFactory.getLogger(InternalDispatchController.class);

    private final ReminderDispatchEngine engine;
    private final DispatchProperties dispatchProperties;
    private final boolean enabled;
    private final byte[] tokenDigest;
    private final long maxRunNanos;
    private final LongSupplier nanoTime;
    private final AtomicBoolean inFlight = new AtomicBoolean(false);

    @Autowired
    public InternalDispatchController(
            ReminderDispatchEngine engine,
            DispatchProperties dispatchProperties,
            @Value("${app.cron-trigger.enabled:false}") boolean enabled,
            @Value("${app.cron-trigger.token:}") String token,
            @Value("${app.cron-trigger.max-run-duration:20s}") Duration maxRunDuration) {
        this(engine, dispatchProperties, enabled, token, maxRunDuration, System::nanoTime);
    }

    InternalDispatchController(
            ReminderDispatchEngine engine,
            DispatchProperties dispatchProperties,
            boolean enabled,
            String token,
            Duration maxRunDuration,
            LongSupplier nanoTime) {
        this.engine = engine;
        this.dispatchProperties = dispatchProperties;
        this.enabled = enabled;
        this.nanoTime = nanoTime;
        if (enabled) {
            String trimmed = token == null ? "" : token.trim();
            if (trimmed.length() < MIN_TOKEN_LENGTH) {
                throw new IllegalStateException(
                        "CRON_TRIGGER_TOKEN must be at least " + MIN_TOKEN_LENGTH + " characters when CRON_TRIGGER_ENABLED=true");
            }
            if (maxRunDuration == null || maxRunDuration.isNegative() || maxRunDuration.isZero()) {
                throw new IllegalStateException("app.cron-trigger.max-run-duration must be positive");
            }
            if (dispatchProperties.isEnabled() && maxRunDuration.compareTo(dispatchProperties.dispatchAttemptBudget()) <= 0) {
                throw new IllegalStateException("Cron run duration must exceed the dispatch attempt budget");
            }
            this.maxRunNanos = maxRunDuration.toNanos();
            this.tokenDigest = sha256(trimmed);
        } else {
            this.tokenDigest = null;
            this.maxRunNanos = 0;
        }
    }

    @PostMapping(path = "/internal/dispatch/run", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> run(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        if (!enabled) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
        if (!authorized(authorization)) {
            log.warn("event=cron_trigger_auth_failed");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("status", "unauthorized"));
        }
        if (!dispatchProperties.isEnabled()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "dispatch_disabled"));
        }
        if (!inFlight.compareAndSet(false, true)) {
            log.info("event=cron_trigger_skipped reason=in_flight");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("status", "skipped_in_flight"));
        }
        long start = nanoTime.getAsLong();
        int cycles = 0;
        int enqueued = 0;
        int dispatched = 0;
        try {
            long attemptNanos = dispatchProperties.dispatchAttemptBudget().toNanos();
            BooleanSupplier canStartDelivery = () -> maxRunNanos - (nanoTime.getAsLong() - start) >= attemptNanos;
            while (canStartDelivery.getAsBoolean()) {
                ReminderDispatchEngine.RunSummary summary = engine.runOnce(canStartDelivery);
                cycles++;
                enqueued += summary.enqueuedProcessed();
                dispatched += summary.dispatchedClaimed();
                boolean batchFull = summary.dispatchedClaimed() >= dispatchProperties.getBatchSize()
                        || summary.enqueuedProcessed() >= dispatchProperties.getBatchSize();
                if (!batchFull) {
                    break;
                }
            }
            long durationMs = Duration.ofNanos(nanoTime.getAsLong() - start).toMillis();
            log.info(
                    "event=cron_trigger_run cycles={} enqueued={} dispatched={} durationMs={}",
                    cycles, enqueued, dispatched, durationMs);
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("status", "ok");
            body.put("cycles", cycles);
            body.put("enqueued", enqueued);
            body.put("dispatched", dispatched);
            body.put("durationMs", durationMs);
            return ResponseEntity.ok(body);
        } catch (RuntimeException ex) {
            // Never log raw messages or stack traces (may contain URLs / SQL values; QA11, R19).
            log.error("event=cron_trigger_error cycles={} errorType={}", cycles, ex.getClass().getSimpleName());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "error"));
        } finally {
            inFlight.set(false);
        }
    }

    private boolean authorized(String authorization) {
        if (authorization == null) {
            return false;
        }
        String trimmed = authorization.trim();
        if (trimmed.length() < 7 || !trimmed.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return false;
        }
        String provided = trimmed.substring(7).trim();
        if (provided.isEmpty()) {
            return false;
        }
        return MessageDigest.isEqual(tokenDigest, sha256(provided));
    }

    private static byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
