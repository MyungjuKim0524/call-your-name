package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.io.IOException;
import java.net.ServerSocket;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * QA10·QA11·QA16·QA17 real PostgreSQL 17.6 + JDK fake push server integration tests
 * implementing TEST_PLAN verification matrix P3-TZ-01 through P3-SEC-01 (and D-027 Option A).
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".+")
class ReminderDispatchPostgresIT {

    private static final String TEST_ENC_KEY = Base64.getEncoder().encodeToString(new byte[32]);
    private static FakePushServer fakePush;
    private static FakePushServer.RawDropServer rawDrop;

    @BeforeAll
    static void startServers() throws IOException {
        fakePush = new FakePushServer();
        rawDrop = new FakePushServer.RawDropServer();
    }

    @AfterAll
    static void stopServers() throws IOException {
        if (fakePush != null) {
            fakePush.close();
        }
        if (rawDrop != null) {
            rawDrop.close();
        }
    }

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "gureum"));
        registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "local_dev_only"));
        registry.add("app.push.encryption-key", () -> TEST_ENC_KEY);
        registry.add("app.push.allow-insecure-endpoint", () -> "true");
        registry.add("app.dispatch.enabled", () -> "false");
        registry.add("app.dispatch.batch-size", () -> "50");
        registry.add("app.dispatch.http-connect-timeout", () -> "500ms");
        registry.add("app.dispatch.http-request-timeout", () -> "800ms");
        registry.add("app.dispatch.finalize-margin", () -> "400ms");
        registry.add("app.dispatch.lease-duration", () -> "2s");
        registry.add("app.dispatch.min-backoff", () -> "100ms");
        registry.add("app.dispatch.max-backoff", () -> "1s");
        registry.add("app.dispatch.max-attempts", () -> "3");
        registry.add("app.dispatch.finalize-max-retries", () -> "3");
        registry.add("app.dispatch.finalize-retry-delay", () -> "20ms");
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PushSecretCrypto crypto;

    @Autowired
    private PushSubscriptionService subscriptionService;

    @Autowired
    private ReminderEnqueueService enqueueService;

    @Autowired
    private ReminderDispatchService dispatchService;

    @Autowired
    private DispatchMetrics metrics;

    @Autowired
    private ReminderDispatchEngine engine;

    @BeforeEach
    void resetState() {
        jdbcTemplate.execute("DELETE FROM reminder_deliveries");
        jdbcTemplate.execute("DELETE FROM push_subscriptions");
        dispatchService.setBeforeSentCommitHook(null);
        metrics.reset();
        fakePush.resetCounters();
        rawDrop.resetCounters();
    }

    @Test
    void cronStopsClaimingAfterSlowDeliveryAndNextRunDrainsPendingRows() {
        Instant due = Instant.now().minusSeconds(5);
        for (int i = 0; i < 3; i++) {
            insertSubscription(fakePush.endpoint("cron-budget-" + i), "21:00", "Asia/Seoul", due, LocalDate.now());
        }
        DispatchProperties pilot = new DispatchProperties();
        AtomicLong elapsed = new AtomicLong();
        String token = "synthetic-cron-budget-token-for-test";
        InternalDispatchController controller = new InternalDispatchController(
                engine, pilot, true, token, Duration.ofSeconds(20), elapsed::get);
        dispatchService.setBeforeSentCommitHook(id -> elapsed.addAndGet(Duration.ofSeconds(9).toNanos()));

        var first = controller.run("Bearer " + token);
        assertEquals(200, first.getStatusCode().value());
        assertEquals(1, first.getBody().get("dispatched"));
        assertEquals(1, fakePush.totalHttpAttempts());
        assertEquals(2, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM reminder_deliveries WHERE status = 'PENDING' AND attempts = 0", Integer.class));

        dispatchService.setBeforeSentCommitHook(null);
        var second = controller.run("Bearer " + token);
        assertEquals(200, second.getStatusCode().value());
        assertEquals(2, second.getBody().get("dispatched"));
        assertEquals(3, fakePush.totalHttpAttempts());
        assertEquals(3, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM reminder_deliveries WHERE status = 'SENT' AND attempts = 1", Integer.class));
    }

    @Test
    void cronClaimWithoutTimeToStartIsReclaimedWithoutConsumingAttempt() {
        Instant now = Instant.now();
        UUID subId = insertSubscription(fakePush.endpoint("cron-lease"), "21:00", "Asia/Seoul",
                now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch();
        assertEquals(1, dispatchService.dispatchBatch("first-cron", 1, () -> false));
        assertEquals(0, fakePush.totalHttpAttempts());
        var claimed = deliveryFor(subId);
        assertEquals("CLAIMED", claimed.get("status"));
        assertNull(claimed.get("dispatch_started_at"));
        assertEquals(0, ((Number) claimed.get("attempts")).intValue());

        jdbcTemplate.update("UPDATE reminder_deliveries SET lease_until = now() - interval '1 second'");
        assertEquals(1, dispatchService.dispatchBatch("next-cron", 1, () -> true));
        assertEquals(1, fakePush.totalHttpAttempts());
        assertEquals("SENT", deliveryFor(subId).get("status"));
    }

    private UUID insertSubscription(
            String endpoint, String remindTime, String timeZone, Instant nextDueAt, LocalDate nextDueLocalDate) {
        UUID id = UUID.randomUUID();
        String endpointHash = crypto.sha256Hex(endpoint);
        String tokenHash = crypto.sha256Hex("token-" + id);
        jdbcTemplate.update(
                """
                INSERT INTO push_subscriptions (
                    id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                    remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, NOW(), NOW())
                """,
                id,
                endpointHash,
                crypto.encrypt(endpoint),
                crypto.encrypt(ReminderInputValidatorTest.validP256dh()),
                crypto.encrypt(ReminderInputValidatorTest.validAuth()),
                remindTime,
                timeZone,
                tokenHash,
                Timestamp.from(nextDueAt),
                Date.valueOf(nextDueLocalDate));
        return id;
    }

    private Map<String, Object> deliveryFor(UUID subId) {
        return jdbcTemplate.queryForMap("SELECT * FROM reminder_deliveries WHERE subscription_id = ?", subId);
    }

    private int unusedPort() throws IOException {
        try (ServerSocket socket = new ServerSocket(0)) {
            return socket.getLocalPort();
        }
    }

    @Test
    void p3Tz01_midnightBoundaryAndExtremeOffsets() {
        Instant slotDec22 = Instant.parse("2026-12-22T14:58:00Z"); // 23:58 KST
        Instant nowDec23 = Instant.parse("2026-12-22T15:01:00Z"); // 00:01 KST next day (+3m)
        UUID subId = insertSubscription(fakePush.endpoint("tz01"), "23:58", "Asia/Seoul", slotDec22, LocalDate.of(2026, 12, 22));

        assertEquals(1, enqueueService.enqueueBatch(nowDec23, 10));
        Map<String, Object> delivery = deliveryFor(subId);
        assertEquals("PENDING", delivery.get("status"));
        assertEquals(LocalDate.of(2026, 12, 22), ((Date) delivery.get("local_date")).toLocalDate());
        assertEquals(slotDec22, ((Timestamp) delivery.get("scheduled_at")).toInstant());

        Map<String, Object> sub = jdbcTemplate.queryForMap("SELECT next_due_local_date FROM push_subscriptions WHERE id = ?", subId);
        assertEquals(LocalDate.of(2026, 12, 23), ((Date) sub.get("next_due_local_date")).toLocalDate());

        // Extreme offsets verified end-to-end
        UUID hnl = insertSubscription(fakePush.endpoint("tz-hnl"), "05:00", "Pacific/Honolulu", nowDec23.minusSeconds(60), LocalDate.of(2026, 12, 22));
        UUID cx = insertSubscription(fakePush.endpoint("tz-cx"), "05:00", "Pacific/Kiritimati", nowDec23.minusSeconds(60), LocalDate.of(2026, 12, 23));
        UUID ktm = insertSubscription(fakePush.endpoint("tz-ktm"), "20:45", "Asia/Kathmandu", nowDec23.minusSeconds(60), LocalDate.of(2026, 12, 22));
        assertEquals(3, enqueueService.enqueueBatch(nowDec23, 10));
        assertEquals(LocalDate.of(2026, 12, 23), jdbcTemplate.queryForObject("SELECT next_due_local_date FROM push_subscriptions WHERE id = ?", Date.class, hnl).toLocalDate());
        assertEquals(LocalDate.of(2026, 12, 24), jdbcTemplate.queryForObject("SELECT next_due_local_date FROM push_subscriptions WHERE id = ?", Date.class, cx).toLocalDate());
        assertEquals(LocalDate.of(2026, 12, 23), jdbcTemplate.queryForObject("SELECT next_due_local_date FROM push_subscriptions WHERE id = ?", Date.class, ktm).toLocalDate());

        // Dispatch all 4 at simulated instant nowDec23
        assertEquals(4, dispatchService.dispatchBatch("w-tz", nowDec23, 10));
        assertEquals(4, fakePush.totalHttpAttempts());
        assertEquals(4, fakePush.acceptedCount());
    }

    @Test
    void p3Tz02_dstSpringGapAndFallOverlap() {
        ZoneId ny = ZoneId.of("America/New_York");
        Instant springSlot = ReminderScheduleCalculator.slotInstant(LocalDate.of(2026, 3, 8), "02:30", ny);
        UUID springSub = insertSubscription(fakePush.endpoint("dst-spring"), "02:30", "America/New_York", springSlot, LocalDate.of(2026, 3, 8));

        assertEquals(1, enqueueService.enqueueBatch(springSlot.plusSeconds(30), 10));
        assertEquals(1, dispatchService.dispatchBatch("w-dst", 10));
        assertEquals("SENT", deliveryFor(springSub).get("status"));

        // Fall overlap: 2026-11-01 01:30 EDT (05:30Z) and again 1h later at 01:30 EST (06:30Z)
        // Advance springSub past fall window so this enqueue step isolates fallSub cleanly.
        jdbcTemplate.update("UPDATE push_subscriptions SET active = FALSE, deactivation_reason = 'UNSUBSCRIBED', deactivated_at = NOW(), next_due_at = NULL, next_due_local_date = NULL WHERE id = ?", springSub);
        Instant overlapFirst = ReminderScheduleCalculator.slotInstant(LocalDate.of(2026, 11, 1), "01:30", ny);
        UUID fallSub = insertSubscription(fakePush.endpoint("dst-fall"), "01:30", "America/New_York", overlapFirst, LocalDate.of(2026, 11, 1));
        assertEquals(1, enqueueService.enqueueBatch(overlapFirst.plusSeconds(10), 10));
        assertEquals(1, dispatchService.dispatchBatch("w-dst", overlapFirst.plusSeconds(10), 10));
        assertEquals(0, enqueueService.enqueueBatch(overlapFirst.plus(Duration.ofHours(1)).plusSeconds(10), 10));

        Integer rows = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reminder_deliveries WHERE subscription_id = ?", Integer.class, fallSub);
        assertEquals(1, rows);
        assertEquals(2, fakePush.acceptedCount());
    }

    @Test
    void p3Win01_fiveMinuteWindowAndNoRetroactiveSlot() {
        Instant slot = Instant.parse("2026-12-22T12:00:00Z"); // 21:00 KST
        UUID beforeSub = insertSubscription(fakePush.endpoint("win-before"), "21:00", "Asia/Seoul", slot, LocalDate.of(2026, 12, 22));
        assertEquals(0, enqueueService.enqueueBatch(slot.minusMillis(1), 10));
        assertEquals(0, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reminder_deliveries WHERE subscription_id = ?", Integer.class, beforeSub));

        // Exact +5m boundary -> PENDING -> SENT
        Instant exactBoundary = slot.plus(Duration.ofMinutes(5));
        assertEquals(1, enqueueService.enqueueBatch(exactBoundary, 10));
        assertEquals("PENDING", deliveryFor(beforeSub).get("status"));
        assertEquals(1, dispatchService.dispatchBatch("w-win", exactBoundary, 10));
        assertEquals("SENT", deliveryFor(beforeSub).get("status"));

        // +5m + 1ms -> EXPIRED (WINDOW_MISSED), 0 HTTP calls
        UUID missedSub = insertSubscription(fakePush.endpoint("win-miss"), "21:00", "Asia/Seoul", slot, LocalDate.of(2026, 12, 22));
        assertEquals(1, enqueueService.enqueueBatch(slot.plus(Duration.ofMinutes(5)).plusMillis(1), 10));
        Map<String, Object> missedRow = deliveryFor(missedSub);
        assertEquals("EXPIRED", missedRow.get("status"));
        assertEquals("WINDOW_MISSED", missedRow.get("failure_reason"));
        assertEquals(1L, metrics.getWindowMissed());
        assertEquals(1, fakePush.totalHttpAttempts());

        // Regression guard: sub-microsecond nanosecond instant must NEVER be misclassified as WINDOW_MISSED
        Instant subMicroSlot = Instant.parse("2026-12-22T12:10:00.123456Z");
        UUID subMicroSub = insertSubscription(fakePush.endpoint("win-submicro"), "21:10", "Asia/Seoul", subMicroSlot, LocalDate.of(2026, 12, 22));
        Instant subMicroNow = Instant.parse("2026-12-22T12:10:00.123456789Z");
        assertEquals(1, enqueueService.enqueueBatch(subMicroNow, 10));
        assertEquals("PENDING", deliveryFor(subMicroSub).get("status"));
        assertEquals(1L, metrics.getWindowMissed());
    }

    @Test
    void p3Unq01_concurrentEnqueueAndCheckConstraints() throws Exception {
        Instant due = Instant.now().minusSeconds(10);
        UUID subId = insertSubscription(fakePush.endpoint("unq01"), "21:00", "Asia/Seoul", due, LocalDate.now());

        int threads = 4;
        CountDownLatch gate = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        try {
            List<Future<Integer>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                futures.add(pool.submit(() -> {
                    gate.await();
                    return enqueueService.enqueueBatch(Instant.now(), 10);
                }));
            }
            gate.countDown();
            for (Future<Integer> f : futures) {
                f.get();
            }
        } finally {
            pool.shutdownNow();
        }

        assertEquals(1, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reminder_deliveries WHERE subscription_id = ?", Integer.class, subId));

        // Direct duplicate INSERT -> UNIQUE violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        """
                        INSERT INTO reminder_deliveries (id, subscription_id, kind, local_date, scheduled_at, status, attempts, next_attempt_at)
                        VALUES (?, ?, 'DAILY', ?, NOW(), 'PENDING', 0, NOW())
                        """,
                        UUID.randomUUID(),
                        subId,
                        Date.valueOf(LocalDate.now())));

        // Invalid status CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        """
                        INSERT INTO reminder_deliveries (id, subscription_id, kind, local_date, scheduled_at, status, attempts, next_attempt_at)
                        VALUES (?, ?, 'DAILY', ?, NOW(), 'BOGUS', 0, NOW())
                        """,
                        UUID.randomUUID(),
                        subId,
                        Date.valueOf(LocalDate.now().plusDays(1))));

        // Negative attempts CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        """
                        INSERT INTO reminder_deliveries (id, subscription_id, kind, local_date, scheduled_at, status, attempts, next_attempt_at)
                        VALUES (?, ?, 'DAILY', ?, NOW(), 'PENDING', -1, NOW())
                        """,
                        UUID.randomUUID(),
                        subId,
                        Date.valueOf(LocalDate.now().plusDays(1))));

        // SENT without first_attempted_at CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        """
                        INSERT INTO reminder_deliveries (id, subscription_id, kind, local_date, scheduled_at, status, attempts, completed_at)
                        VALUES (?, ?, 'DAILY', ?, NOW(), 'SENT', 1, NOW())
                        """,
                        UUID.randomUUID(),
                        subId,
                        Date.valueOf(LocalDate.now().plusDays(1))));
    }

    @Test
    void p3Lck01_multiWorkerClaimNoDuplicatesOrDeadlocks() throws Exception {
        int total = 200;
        Instant now = Instant.now();
        for (int i = 0; i < total; i++) {
            insertSubscription(fakePush.endpoint("lck-" + i), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        }
        assertEquals(total, enqueueService.enqueueBatch(now, total + 10));

        fakePush.setDecider((path, body, n) -> FakePushServer.FakeResponse.okDelayed(
                201, ThreadLocalRandom.current().nextLong(50, 151)));

        int workers = 4;
        CountDownLatch gate = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        try {
            List<Future<Integer>> futures = new ArrayList<>();
            for (int w = 0; w < workers; w++) {
                String workerId = "worker-" + w;
                futures.add(pool.submit(() -> {
                    gate.await();
                    int totalClaimed = 0;
                    while (true) {
                        int claimed = dispatchService.dispatchBatch(workerId, 15);
                        if (claimed == 0) {
                            break;
                        }
                        totalClaimed += claimed;
                    }
                    return totalClaimed;
                }));
            }
            gate.countDown();
            int sumClaimed = 0;
            for (Future<Integer> f : futures) {
                sumClaimed += f.get();
            }
            assertEquals(total, sumClaimed);
        } finally {
            pool.shutdownNow();
        }

        assertEquals(total, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reminder_deliveries WHERE status = 'SENT'", Integer.class));
        assertEquals(total, fakePush.totalHttpAttempts());
        assertEquals(total, fakePush.acceptedCount());
        assertEquals(0L, metrics.getAmbiguousCount());
    }

    @Test
    void p3Lse01_preSendCrashReclaimedWithZeroDuplicatesOrLoss() throws Exception {
        Instant now = Instant.now();
        UUID subId = insertSubscription(fakePush.endpoint("lse01"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);

        // Worker A claims but crashes before markDispatchStarted (dispatch_started_at IS NULL)
        List<ReminderDispatchService.ClaimedDelivery> claimed = dispatchService.claimBatch("worker-A", now, 10);
        assertEquals(1, claimed.size());
        assertEquals("CLAIMED", deliveryFor(subId).get("status"));
        assertNull(deliveryFor(subId).get("dispatch_started_at"));

        long crashAtMs = System.currentTimeMillis();
        // Wait until lease expires (2s)
        Thread.sleep(2150L);

        // Worker B reclaims and dispatches cleanly
        int recovered = dispatchService.dispatchBatch("worker-B", 10);
        long recoveredAtMs = System.currentTimeMillis();
        long recoveryMs = recoveredAtMs - crashAtMs;
        System.out.println("[P3-LSE-01] recovery_elapsed_ms=" + recoveryMs);
        assertEquals(1, recovered);
        assertTrue(recoveryMs >= 2000L);

        Map<String, Object> row = deliveryFor(subId);
        assertEquals("SENT", row.get("status"));
        assertEquals(1, ((Number) row.get("attempts")).intValue());
        assertEquals(1, fakePush.totalHttpAttempts());
        assertEquals(1, fakePush.acceptedCount());
        assertEquals(1L, metrics.getReclaimedPreSend());
    }

    @Test
    void p3Lse02_staleWorkerFencingBlocksOverwrite() throws Exception {
        Instant now = Instant.now();
        UUID subId = insertSubscription(fakePush.endpoint("lse02"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);

        // Worker A claims
        ReminderDispatchService.ClaimedDelivery staleClaim = dispatchService.claimBatch("worker-A", now, 10).get(0);
        // Simulate lease expiration in DB & Worker B reclaims + completes SENT
        jdbcTemplate.update("UPDATE reminder_deliveries SET lease_until = NOW() - INTERVAL '1 second' WHERE id = ?", staleClaim.id());
        assertEquals(1, dispatchService.dispatchBatch("worker-B", 10));
        assertEquals("SENT", deliveryFor(subId).get("status"));

        // Stale Worker A attempts to finalize FAILED / PERMANENT_4XX with old lease_token
        boolean applied = dispatchService.finalizeDelivery(
                staleClaim, 1, PushTransport.PushSendResult.permanent4xx(400));
        assertFalse(applied);
        assertEquals("SENT", deliveryFor(subId).get("status"));
        assertEquals(1L, metrics.getStaleWriteBlocked());
    }

    @Test
    void p3AmbU1_transientDbRetryAndHardCrashIsolation() {
        // (a) Transient DB failure before SENT commit recovers idempotently within remaining lease
        Instant now = Instant.now();
        UUID subRetry = insertSubscription(fakePush.endpoint("u1-retry"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);

        AtomicInteger hookCalls = new AtomicInteger();
        dispatchService.setBeforeSentCommitHook(id -> {
            if (hookCalls.incrementAndGet() == 1) {
                throw new IllegalStateException("Simulated transient DB failure");
            }
        });
        assertEquals(1, dispatchService.dispatchBatch("w-u1a", 10));
        assertEquals(2, hookCalls.get());
        assertEquals("SENT", deliveryFor(subRetry).get("status"));
        assertEquals(1, fakePush.acceptedCount());
        assertEquals(0L, metrics.getAmbiguousCount());

        // (b) Hard crash after 201 (dispatch_started_at IS NOT NULL) -> lease expires -> D-027 Option A non-retryable FAILED
        dispatchService.setBeforeSentCommitHook(id -> {
            throw new RuntimeException("Simulated SIGKILL before SENT commit");
        });
        UUID subCrash = insertSubscription(fakePush.endpoint("u1-crash"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);
        fakePush.resetCounters();

        assertEquals(1, dispatchService.dispatchBatch("w-u1b", 10));
        assertEquals("CLAIMED", deliveryFor(subCrash).get("status"));
        assertNotNull(deliveryFor(subCrash).get("dispatch_started_at"));
        assertEquals(1, fakePush.acceptedCount());

        // Lease expires -> Worker C MUST NOT retry; isolates as FAILED (OUTCOME_AMBIGUOUS_NO_RETRY)
        dispatchService.setBeforeSentCommitHook(null);
        jdbcTemplate.update("UPDATE reminder_deliveries SET lease_until = NOW() - INTERVAL '1 second' WHERE subscription_id = ?", subCrash);
        assertEquals(0, dispatchService.dispatchBatch("w-u1c", 10));

        Map<String, Object> isolated = deliveryFor(subCrash);
        assertEquals("FAILED", isolated.get("status"));
        assertEquals("OUTCOME_AMBIGUOUS_NO_RETRY", isolated.get("failure_reason"));
        assertEquals(1, fakePush.totalHttpAttempts());
        assertEquals(1, fakePush.acceptedCount()); // ZERO external duplicate acceptances
        assertEquals(1L, metrics.getAmbiguousCount());
    }

    @Test
    void p3AmbU1_markDispatchStartedExtendsLeasePreventsFalseU1AndAllowsFinalizeRetry() {
        Instant now = Instant.now();
        UUID subId = insertSubscription(fakePush.endpoint("lease-extend"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);

        // Worker A claims the batch; simulate prior items having consumed most of the initial 2s lease.
        ReminderDispatchService.ClaimedDelivery claimed = dispatchService.claimBatch("worker-A", now, 10).get(0);
        Instant pgNow = jdbcTemplate.queryForObject("SELECT NOW()", Timestamp.class).toInstant();
        Instant almostExpiredLease = pgNow.plusMillis(300);
        jdbcTemplate.update(
                "UPDATE reminder_deliveries SET lease_until = ? WHERE id = ?",
                Timestamp.from(almostExpiredLease),
                claimed.id());
        ReminderDispatchService.ClaimedDelivery nearlyExpiredClaim = new ReminderDispatchService.ClaimedDelivery(
                claimed.id(),
                claimed.subscriptionId(),
                claimed.scheduledAt(),
                claimed.attempts(),
                claimed.endpointHashPrefix(),
                claimed.endpointCiphertext(),
                claimed.p256dhCiphertext(),
                claimed.authCiphertext(),
                claimed.claimedSubUpdatedAt(),
                claimed.leaseToken(),
                almostExpiredLease);

        AtomicBoolean workerBChecked = new AtomicBoolean(false);
        AtomicInteger workerBClaimed = new AtomicInteger(-1);
        AtomicBoolean leaseExtended = new AtomicBoolean(false);
        AtomicInteger finalizeHookCalls = new AtomicInteger(0);

        fakePush.setDecider((path, body, attempt) -> {
            // Confirm markDispatchStarted atomically extended lease_until past the nearly-expired initial lease.
            Instant activeLease = jdbcTemplate.queryForObject(
                    "SELECT lease_until FROM reminder_deliveries WHERE id = ?",
                    Timestamp.class,
                    claimed.id()).toInstant();
            leaseExtended.set(activeLease.isAfter(almostExpiredLease.plusMillis(1000)));

            // Wait (using PG clock) until strictly past almostExpiredLease while HTTP POST is still in flight.
            while (!Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                    "SELECT NOW() > ?", Boolean.class, Timestamp.from(almostExpiredLease.plusMillis(40))))) {
                try {
                    Thread.sleep(20L);
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }

            // Worker B MUST NOT falsely isolate this active delivery as U1 (OUTCOME_AMBIGUOUS_NO_RETRY).
            workerBClaimed.set(dispatchService.dispatchBatch("worker-B", 10));
            workerBChecked.set(true);
            return FakePushServer.FakeResponse.ok(201);
        });

        // Also verify finalizeDelivery retry window uses the extended leaseUntil (not the expired initial lease).
        dispatchService.setBeforeSentCommitHook(id -> {
            if (finalizeHookCalls.incrementAndGet() == 1) {
                throw new IllegalStateException("Simulated transient DB failure after initial lease");
            }
        });

        dispatchService.processClaimed(nearlyExpiredClaim);

        assertTrue(leaseExtended.get(), "markDispatchStarted must extend lease_until to now + leaseDuration");
        assertTrue(workerBChecked.get(), "Worker B check must have executed while HTTP POST was in flight");
        assertEquals(0, workerBClaimed.get(), "Worker B must not reclaim or isolate an active extended lease");
        assertEquals(2, finalizeHookCalls.get(), "finalizeDelivery must retry using the extended leaseUntil");

        Map<String, Object> row = deliveryFor(subId);
        assertEquals("SENT", row.get("status"));
        assertNull(row.get("failure_reason"));
        assertNull(row.get("lease_until"));
        assertEquals(1, ((Number) row.get("attempts")).intValue());
        assertEquals(1, fakePush.totalHttpAttempts());
        assertEquals(1, fakePush.acceptedCount());
        assertEquals(0L, metrics.getAmbiguousCount());
        assertEquals(0L, metrics.getStaleWriteBlocked());
    }

    @Test
    void p3AmbU2_postSendDropAndReadTimeoutIsolatedWhilePreSendRetries() throws Exception {
        Instant now = Instant.now();

        // (a) Accepted then TCP RST/EOF -> FAILED (OUTCOME_AMBIGUOUS_NO_RETRY), 1 accept, 0 dup
        rawDrop.setAcceptBeforeDrop(true);
        UUID subAcceptDrop = insertSubscription(rawDrop.endpoint("u2a"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);
        dispatchService.dispatchBatch("w-u2a", 10);
        assertEquals("FAILED", deliveryFor(subAcceptDrop).get("status"));
        assertEquals("OUTCOME_AMBIGUOUS_NO_RETRY", deliveryFor(subAcceptDrop).get("failure_reason"));
        assertEquals(1, rawDrop.httpAttempts());
        assertEquals(1, rawDrop.acceptedCount());
        assertEquals(1L, metrics.getAmbiguousCount());

        // (b) Not accepted then TCP RST/EOF -> FAILED (OUTCOME_AMBIGUOUS_NO_RETRY), 0 accept (1 miss)
        rawDrop.resetCounters();
        rawDrop.setAcceptBeforeDrop(false);
        UUID subNoAcceptDrop = insertSubscription(rawDrop.endpoint("u2b"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);
        dispatchService.dispatchBatch("w-u2b", 10);
        assertEquals("FAILED", deliveryFor(subNoAcceptDrop).get("status"));
        assertEquals("OUTCOME_AMBIGUOUS_NO_RETRY", deliveryFor(subNoAcceptDrop).get("failure_reason"));
        assertEquals(1, rawDrop.httpAttempts());
        assertEquals(0, rawDrop.acceptedCount());
        assertEquals(2L, metrics.getAmbiguousCount());

        // (c) Read timeout (delay 1.3s > requestTimeout 800ms) -> FAILED (OUTCOME_AMBIGUOUS_NO_RETRY), 1 accept
        fakePush.setDecider((path, body, n) -> FakePushServer.FakeResponse.okDelayed(201, 1300));
        UUID subReadTimeout = insertSubscription(fakePush.endpoint("u2c"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);
        dispatchService.dispatchBatch("w-u2c", 10);
        assertEquals("FAILED", deliveryFor(subReadTimeout).get("status"));
        assertEquals("OUTCOME_AMBIGUOUS_NO_RETRY", deliveryFor(subReadTimeout).get("failure_reason"));
        assertEquals(1, fakePush.acceptedCount());
        assertEquals(3L, metrics.getAmbiguousCount());

        // (d) Pre-send ConnectException -> retries cleanly and succeeds once endpoint recovers
        int closedPort = unusedPort();
        UUID subConnRefused = insertSubscription("http://127.0.0.1:" + closedPort + "/push/refused", "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        enqueueService.enqueueBatch(now, 10);
        dispatchService.dispatchBatch("w-u2d", 10);
        Map<String, Object> retryRow = deliveryFor(subConnRefused);
        assertEquals("PENDING", retryRow.get("status"));
        assertEquals("CONNECT_ERROR", retryRow.get("failure_reason"));
        assertEquals(1, ((Number) retryRow.get("attempts")).intValue());

        // Point to healthy fake server and verify retry succeeds
        fakePush.resetCounters();
        jdbcTemplate.update(
                "UPDATE push_subscriptions SET endpoint_ciphertext = ?, updated_at = NOW() WHERE id = ?",
                crypto.encrypt(fakePush.endpoint("u2d-ok")),
                subConnRefused);
        jdbcTemplate.update("UPDATE reminder_deliveries SET next_attempt_at = NOW() - INTERVAL '1 second' WHERE subscription_id = ?", subConnRefused);
        dispatchService.dispatchBatch("w-u2d2", 10);
        assertEquals("SENT", deliveryFor(subConnRefused).get("status"));
        assertEquals(1, fakePush.acceptedCount());
    }

    @Test
    void p3Rsp01_handles429RetryAfter_503Exhaustion_404_410_AndPermanent4xx() {
        Instant now = Instant.now();

        // 1) 429 + Retry-After -> 201 SENT
        AtomicInteger r429Calls = new AtomicInteger();
        fakePush.setDecider((path, body, n) -> {
            if (path.endsWith("/429-ok")) {
                return r429Calls.incrementAndGet() == 1
                        ? FakePushServer.FakeResponse.withRetryAfter(429, "1")
                        : FakePushServer.FakeResponse.ok(201);
            }
            if (path.endsWith("/503-fail")) {
                return FakePushServer.FakeResponse.ok(503);
            }
            if (path.endsWith("/404")) {
                return FakePushServer.FakeResponse.ok(404);
            }
            if (path.endsWith("/410")) {
                return FakePushServer.FakeResponse.ok(410);
            }
            if (path.endsWith("/403")) {
                return FakePushServer.FakeResponse.ok(403);
            }
            return FakePushServer.FakeResponse.ok(201);
        });

        UUID s429 = insertSubscription(fakePush.endpoint("429-ok"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        UUID s503 = insertSubscription(fakePush.endpoint("503-fail"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        UUID s404 = insertSubscription(fakePush.endpoint("404"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        UUID s410 = insertSubscription(fakePush.endpoint("410"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
        UUID s403 = insertSubscription(fakePush.endpoint("403"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());

        enqueueService.enqueueBatch(now, 10);
        dispatchService.dispatchBatch("w-rsp", 10);

        assertEquals("PENDING", deliveryFor(s429).get("status"));
        assertEquals("HTTP_429", deliveryFor(s429).get("failure_reason"));
        assertEquals("EXPIRED", deliveryFor(s404).get("status"));
        assertEquals("EXPIRED_404", deliveryFor(s404).get("failure_reason"));
        assertEquals(false, jdbcTemplate.queryForObject("SELECT active FROM push_subscriptions WHERE id = ?", Boolean.class, s404));
        assertEquals("EXPIRED", deliveryFor(s410).get("status"));
        assertEquals("EXPIRED_410", deliveryFor(s410).get("failure_reason"));
        assertEquals(false, jdbcTemplate.queryForObject("SELECT active FROM push_subscriptions WHERE id = ?", Boolean.class, s410));
        assertEquals("FAILED", deliveryFor(s403).get("status"));
        assertEquals("PERMANENT_HTTP_4XX", deliveryFor(s403).get("failure_reason"));
        assertEquals(true, jdbcTemplate.queryForObject("SELECT active FROM push_subscriptions WHERE id = ?", Boolean.class, s403));

        // Drive retries until 429 succeeds and 503 exhausts maxAttempts=3
        for (int i = 0; i < 3; i++) {
            jdbcTemplate.update("UPDATE reminder_deliveries SET next_attempt_at = NOW() - INTERVAL '1 second' WHERE status = 'PENDING'");
            dispatchService.dispatchBatch("w-rsp", 10);
        }
        assertEquals("SENT", deliveryFor(s429).get("status"));
        assertEquals(2, ((Number) deliveryFor(s429).get("attempts")).intValue());
        assertEquals("FAILED", deliveryFor(s503).get("status"));
        assertEquals("RETRY_EXHAUSTED", deliveryFor(s503).get("failure_reason"));
        assertEquals(3, ((Number) deliveryFor(s503).get("attempts")).intValue());
    }

    @Test
    void p3Rac01_unsubscribeReregisterAndPatchRaces() {
        Instant now = Instant.now();

        // R1: DELETE while PENDING expires delivery in same TX (0 HTTP calls)
        var r1 = subscriptionService.register(new ReminderDtos.CreateReminderRequest(
                fakePush.endpoint("r1"),
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "21:00",
                "Asia/Seoul",
                null));
        UUID r1Id = r1.body().id();
        jdbcTemplate.update("UPDATE push_subscriptions SET next_due_at = NOW() - INTERVAL '5 seconds' WHERE id = ?", r1Id);
        enqueueService.enqueueBatch(Instant.now(), 10);
        subscriptionService.unsubscribe(r1Id, "Bearer " + r1.body().manageToken());
        assertEquals("EXPIRED", deliveryFor(r1Id).get("status"));
        assertEquals("UNSUBSCRIBED", deliveryFor(r1Id).get("failure_reason"));
        assertEquals(0, dispatchService.dispatchBatch("w-r1", 10));
        assertEquals(0, fakePush.totalHttpAttempts());

        // R2: DELETE after CLAIM before markDispatchStarted -> 0 HTTP calls
        var r2 = subscriptionService.register(new ReminderDtos.CreateReminderRequest(
                fakePush.endpoint("r2"),
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "21:00",
                "Asia/Seoul",
                null));
        UUID r2Id = r2.body().id();
        jdbcTemplate.update("UPDATE push_subscriptions SET next_due_at = NOW() - INTERVAL '5 seconds' WHERE id = ?", r2Id);
        enqueueService.enqueueBatch(Instant.now(), 10);
        ReminderDispatchService.ClaimedDelivery r2Claim = dispatchService.claimBatch("w-r2", Instant.now(), 10).get(0);
        subscriptionService.unsubscribe(r2Id, "Bearer " + r2.body().manageToken());
        dispatchService.processClaimed(r2Claim);
        assertEquals("EXPIRED", deliveryFor(r2Id).get("status"));
        assertEquals("UNSUBSCRIBED", deliveryFor(r2Id).get("failure_reason"));
        assertEquals(0, fakePush.totalHttpAttempts());

        // R3: 410 response must NOT deactivate a newer re-registration (updated_at > claimedSubUpdatedAt)
        var r3 = subscriptionService.register(new ReminderDtos.CreateReminderRequest(
                fakePush.endpoint("r3"),
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "21:00",
                "Asia/Seoul",
                null));
        UUID r3Id = r3.body().id();
        jdbcTemplate.update("UPDATE push_subscriptions SET next_due_at = NOW() - INTERVAL '5 seconds', updated_at = NOW() - INTERVAL '10 seconds' WHERE id = ?", r3Id);
        enqueueService.enqueueBatch(Instant.now(), 10);
        ReminderDispatchService.ClaimedDelivery r3Claim = dispatchService.claimBatch("w-r3", Instant.now(), 10).get(0);
        // Simulate concurrent POST re-registration updating updated_at
        subscriptionService.register(new ReminderDtos.CreateReminderRequest(
                fakePush.endpoint("r3"),
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "22:00",
                "Asia/Seoul",
                null));
        // Now the stale 410 finalizes
        dispatchService.finalizeDelivery(r3Claim, 1, PushTransport.PushSendResult.expired(410));
        assertEquals("EXPIRED", deliveryFor(r3Id).get("status"));
        assertEquals(true, jdbcTemplate.queryForObject("SELECT active FROM push_subscriptions WHERE id = ?", Boolean.class, r3Id));

        // R4: PATCH after today's delivery already exists schedules next local date (no same-day duplicate)
        var r4 = subscriptionService.register(new ReminderDtos.CreateReminderRequest(
                fakePush.endpoint("r4"),
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "21:00",
                "Asia/Seoul",
                null));
        UUID r4Id = r4.body().id();
        LocalDate seoulToday = Instant.now().atZone(ZoneId.of("Asia/Seoul")).toLocalDate();
        jdbcTemplate.update(
                "UPDATE push_subscriptions SET next_due_at = NOW() - INTERVAL '5 seconds', next_due_local_date = ? WHERE id = ?",
                Date.valueOf(seoulToday),
                r4Id);
        enqueueService.enqueueBatch(Instant.now(), 10);
        dispatchService.dispatchBatch("w-r4", 10);
        subscriptionService.update(r4Id, "Bearer " + r4.body().manageToken(), new ReminderDtos.UpdateReminderRequest("23:59", "Asia/Seoul"));
        LocalDate updatedDueDate = jdbcTemplate.queryForObject(
                "SELECT next_due_local_date FROM push_subscriptions WHERE id = ?", Date.class, r4Id).toLocalDate();
        assertEquals(seoulToday.plusDays(1), updatedDueDate);
    }

    @Test
    void p3Sec01_zeroSecretOrUrlLeaksInLogsDatabaseAndPushPayload() throws Exception {
        Logger dispatchLogger = (Logger) LoggerFactory.getLogger(ReminderDispatchService.class);
        Logger enqueueLogger = (Logger) LoggerFactory.getLogger(ReminderEnqueueService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        dispatchLogger.addAppender(appender);
        enqueueLogger.addAppender(appender);

        try {
            String canarySecret = "CANARY_SECRET_ENDPOINT_XYZ_789";
            String canaryUrl = fakePush.endpoint(canarySecret);
            UUID subOk = insertSubscription(canaryUrl, "21:00", "Asia/Seoul", Instant.now().minusSeconds(5), LocalDate.now());
            int deadPort = unusedPort();
            String canaryDeadUrl = "http://127.0.0.1:" + deadPort + "/push/" + canarySecret + "_DEAD";
            UUID subDead = insertSubscription(canaryDeadUrl, "21:00", "Asia/Seoul", Instant.now().minusSeconds(5), LocalDate.now());

            enqueueService.enqueueBatch(Instant.now(), 10);
            dispatchService.dispatchBatch("w-sec", 10);

            // Check fake push received body is strictly minimal JSON with messageCode only
            assertFalse(fakePush.receivedBodies().isEmpty());
            for (String body : fakePush.receivedBodies()) {
                assertEquals("{\"messageCode\":\"daily.gentle.1\"}", body);
            }

            // Check reminder_deliveries rows contain no canary secrets or URLs
            List<Map<String, Object>> rows = jdbcTemplate.queryForList("SELECT * FROM reminder_deliveries");
            for (Map<String, Object> row : rows) {
                String serialized = row.toString();
                assertFalse(serialized.contains(canarySecret));
                assertFalse(serialized.contains("127.0.0.1"));
            }

            // Check logs contain no canary URLs or secrets (even on ConnectException!)
            assertFalse(appender.list.isEmpty());
            for (ILoggingEvent event : appender.list) {
                String msg = event.getFormattedMessage();
                assertFalse(msg.contains(canarySecret), "Secret leaked in log: " + msg);
                assertFalse(msg.contains(canaryUrl), "URL leaked in log: " + msg);
                assertFalse(msg.contains(canaryDeadUrl), "Dead URL leaked in log: " + msg);
            }
            assertEquals("SENT", deliveryFor(subOk).get("status"));
            assertEquals("PENDING", deliveryFor(subDead).get("status"));
        } finally {
            dispatchLogger.detachAppender(appender);
            enqueueLogger.detachAppender(appender);
        }
    }

    @Test
    void p3Sec02_decryptFailureKeepsPreSendStateWithoutFalseAmbiguous() {
        Logger dispatchLogger = (Logger) LoggerFactory.getLogger(ReminderDispatchService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        dispatchLogger.addAppender(appender);

        try {
            String canaryCiphertext = "v1:CORRUPT_CANARY_IV:CORRUPT_CANARY_CT";
            String canaryEndpoint = fakePush.endpoint("decrypt-recovered");
            UUID subId = UUID.randomUUID();
            String endpointHash = crypto.sha256Hex(canaryEndpoint);
            Instant now = Instant.now();

            jdbcTemplate.update(
                    """
                    INSERT INTO push_subscriptions (
                        id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                        remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                        created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, '21:00', 'Asia/Seoul', TRUE, ?, ?, ?, NOW(), NOW())
                    """,
                    subId,
                    endpointHash,
                    canaryCiphertext,
                    crypto.encrypt(ReminderInputValidatorTest.validP256dh()),
                    crypto.encrypt(ReminderInputValidatorTest.validAuth()),
                    crypto.sha256Hex("token-" + subId),
                    Timestamp.from(now.minusSeconds(5)),
                    Date.valueOf(LocalDate.now()));

            assertEquals(1, enqueueService.enqueueBatch(now, 10));
            assertEquals(1, dispatchService.dispatchBatch("w-dec-fail", 10));

            Map<String, Object> row = deliveryFor(subId);
            assertEquals("PENDING", row.get("status"));
            assertNull(row.get("dispatch_started_at"), "dispatch_started_at must remain NULL when decrypt fails");
            assertNull(row.get("lease_token"));
            assertNull(row.get("lease_until"));
            assertNull(row.get("failure_reason"));
            assertEquals(0, ((Number) row.get("attempts")).intValue());
            assertTrue(((Timestamp) row.get("next_attempt_at")).toInstant().isAfter(now));
            assertEquals(0, fakePush.totalHttpAttempts());
            assertEquals(0L, metrics.getAmbiguousCount());

            // Deferred row must not spin-claim immediately before next_attempt_at.
            assertEquals(0, dispatchService.dispatchBatch("w-dec-spin-check", 10));

            // Verify log emits safe event code only (no ciphertext, key, or stack trace).
            assertTrue(appender.list.stream().anyMatch(e -> e.getFormattedMessage().contains("event=delivery_decrypt_failed")));
            for (ILoggingEvent event : appender.list) {
                assertFalse(event.getFormattedMessage().contains("CORRUPT_CANARY"));
                assertNull(event.getThrowableProxy(), "Decrypt failure log must not expose stack traces");
            }

            // Once valid ciphertext is restored and next_attempt_at arrives, worker sends cleanly (no false U1).
            jdbcTemplate.update(
                    "UPDATE push_subscriptions SET endpoint_ciphertext = ? WHERE id = ?",
                    crypto.encrypt(canaryEndpoint),
                    subId);
            jdbcTemplate.update(
                    "UPDATE reminder_deliveries SET next_attempt_at = NOW() - INTERVAL '1 second' WHERE subscription_id = ?",
                    subId);

            assertEquals(1, dispatchService.dispatchBatch("w-dec-ok", 10));
            Map<String, Object> recovered = deliveryFor(subId);
            assertEquals("SENT", recovered.get("status"));
            assertEquals(1, ((Number) recovered.get("attempts")).intValue());
            assertEquals(1, fakePush.totalHttpAttempts());
            assertEquals(1, fakePush.acceptedCount());
            assertEquals(0L, metrics.getAmbiguousCount());

            // Past retryDeadline (scheduled_at + retryMaxWindow 30m): terminates as FAILED (RETRY_EXHAUSTED).
            UUID exhaustedSubId = UUID.randomUUID();
            String exhaustedHash = crypto.sha256Hex(fakePush.endpoint("decrypt-exhausted"));
            jdbcTemplate.update(
                    """
                    INSERT INTO push_subscriptions (
                        id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                        remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                        created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, '21:00', 'Asia/Seoul', TRUE, ?, NOW() + INTERVAL '1 day', ?, NOW(), NOW())
                    """,
                    exhaustedSubId,
                    exhaustedHash,
                    canaryCiphertext,
                    crypto.encrypt(ReminderInputValidatorTest.validP256dh()),
                    crypto.encrypt(ReminderInputValidatorTest.validAuth()),
                    crypto.sha256Hex("token-" + exhaustedSubId),
                    Date.valueOf(LocalDate.now().plusDays(1)));
            jdbcTemplate.update(
                    """
                    INSERT INTO reminder_deliveries (
                        id, subscription_id, kind, local_date, scheduled_at,
                        status, attempts, next_attempt_at, created_at, updated_at
                    ) VALUES (?, ?, 'DAILY', ?, ?, 'PENDING', 0, NOW() - INTERVAL '1 second', NOW(), NOW())
                    """,
                    UUID.randomUUID(),
                    exhaustedSubId,
                    Date.valueOf(LocalDate.now()),
                    Timestamp.from(now.minus(Duration.ofMinutes(31))));

            assertEquals(1, dispatchService.dispatchBatch("w-dec-exhaust", 10));
            Map<String, Object> exhausted = deliveryFor(exhaustedSubId);
            assertEquals("FAILED", exhausted.get("status"));
            assertEquals("RETRY_EXHAUSTED", exhausted.get("failure_reason"));
            assertNotNull(exhausted.get("completed_at"));
            assertNull(exhausted.get("dispatch_started_at"));
            assertNull(exhausted.get("lease_token"));
            assertNull(exhausted.get("lease_until"));
            assertEquals(0, ((Number) exhausted.get("attempts")).intValue());
            assertEquals(0L, metrics.getAmbiguousCount());
            assertEquals(1L, metrics.getFailedRetryExhausted());
        } finally {
            dispatchLogger.detachAppender(appender);
        }
    }

    @Test
    void p3Sec03_decryptPoisonPillAndItemErrorDoNotStarveBatch() {
        Logger dispatchLogger = (Logger) LoggerFactory.getLogger(ReminderDispatchService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        dispatchLogger.addAppender(appender);

        try {
            // (a) Item #1 fails decryption; healthy items #2~#4 in the SAME batch MUST immediately complete SENT.
            Instant now = Instant.now();
            String canaryCiphertext = "v1:POISON_CANARY_IV:POISON_CANARY_CT";
            UUID poisonSub = UUID.randomUUID();
            jdbcTemplate.update(
                    """
                    INSERT INTO push_subscriptions (
                        id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                        remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                        created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, '21:00', 'Asia/Seoul', TRUE, ?, ?, ?, NOW(), NOW())
                    """,
                    poisonSub,
                    crypto.sha256Hex(fakePush.endpoint("poison-0")),
                    canaryCiphertext,
                    crypto.encrypt(ReminderInputValidatorTest.validP256dh()),
                    crypto.encrypt(ReminderInputValidatorTest.validAuth()),
                    crypto.sha256Hex("token-" + poisonSub),
                    Timestamp.from(now.minusSeconds(10)),
                    Date.valueOf(LocalDate.now()));
            UUID ok1 = insertSubscription(fakePush.endpoint("ok-batch-1"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
            UUID ok2 = insertSubscription(fakePush.endpoint("ok-batch-2"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
            UUID ok3 = insertSubscription(fakePush.endpoint("ok-batch-3"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());

            assertEquals(4, enqueueService.enqueueBatch(now, 10));
            // Force poison item to be strictly #1 in ORDER BY next_attempt_at, id.
            jdbcTemplate.update(
                    "UPDATE reminder_deliveries SET next_attempt_at = NOW() - INTERVAL '10 seconds' WHERE subscription_id = ?",
                    poisonSub);

            assertEquals(4, dispatchService.dispatchBatch("w-batch-ok", 10));

            Map<String, Object> poisonRow = deliveryFor(poisonSub);
            assertEquals("PENDING", poisonRow.get("status"));
            assertNull(poisonRow.get("dispatch_started_at"));
            assertNull(poisonRow.get("failure_reason"));
            assertEquals(0, ((Number) poisonRow.get("attempts")).intValue());
            for (UUID okSub : List.of(ok1, ok2, ok3)) {
                assertEquals("SENT", deliveryFor(okSub).get("status"));
                assertEquals(1, ((Number) deliveryFor(okSub).get("attempts")).intValue());
            }
            assertEquals(3, fakePush.acceptedCount());
            assertEquals(0L, metrics.getAmbiguousCount());
            // Deferred poison row is not immediately re-claimed in the next poll.
            assertEquals(0, dispatchService.dispatchBatch("w-batch-ok", 10));

            // (b) Non-decrypt RuntimeException on item #1 is isolated with safe event=delivery_item_error log.
            fakePush.resetCounters();
            UUID errSub = insertSubscription(fakePush.endpoint("err-item-1"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
            UUID okAfterErr = insertSubscription(fakePush.endpoint("ok-after-err"), "21:00", "Asia/Seoul", now.minusSeconds(5), LocalDate.now());
            assertEquals(2, enqueueService.enqueueBatch(now, 10));
            UUID errDeliveryId = (UUID) deliveryFor(errSub).get("id");
            jdbcTemplate.update(
                    "UPDATE reminder_deliveries SET next_attempt_at = NOW() - INTERVAL '10 seconds' WHERE id = ?",
                    errDeliveryId);

            String canaryErrorMsg = "RAW_ITEM_ERROR_CANARY_SECRET";
            dispatchService.setBeforeSentCommitHook(id -> {
                if (id.equals(errDeliveryId)) {
                    throw new RuntimeException(canaryErrorMsg);
                }
            });

            assertEquals(2, dispatchService.dispatchBatch("w-batch-err", 10));
            assertEquals("CLAIMED", deliveryFor(errSub).get("status"));
            assertNotNull(deliveryFor(errSub).get("dispatch_started_at"));
            assertEquals("SENT", deliveryFor(okAfterErr).get("status"));
            assertEquals(2, fakePush.acceptedCount());

            assertTrue(appender.list.stream().anyMatch(
                    e -> e.getFormattedMessage().contains("event=delivery_item_error")
                            && e.getFormattedMessage().contains("errorType=RuntimeException")));
            for (ILoggingEvent event : appender.list) {
                String msg = event.getFormattedMessage();
                assertFalse(msg.contains("POISON_CANARY"));
                assertFalse(msg.contains(canaryErrorMsg));
                assertNull(event.getThrowableProxy());
            }
        } finally {
            dispatchLogger.detachAppender(appender);
        }
    }
}
