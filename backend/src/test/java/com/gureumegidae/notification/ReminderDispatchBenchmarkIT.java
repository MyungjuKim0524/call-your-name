package com.gureumegidae.notification;

import java.io.IOException;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * QA18 / P3-IDX-01 / P3-LOAD-01 synthetic benchmark against local PostgreSQL 17.6 + JDK fake push server.
 * Enabled only when TEST_DB_URL and RUN_DISPATCH_BENCHMARK=true are provided.
 * Uses fixed seed, zero real push calls, and prints structured Markdown rows for TEST_REPORT.
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_DISPATCH_BENCHMARK", matches = "true")
class ReminderDispatchBenchmarkIT {

    private static final String TEST_ENC_KEY = Base64.getEncoder().encodeToString(new byte[32]);
    private static final long SEED = 20261222L;
    private static FakePushServer fakePush;

    @BeforeAll
    static void startFakePush() throws IOException {
        fakePush = new FakePushServer();
    }

    @AfterAll
    static void stopFakePush() {
        if (fakePush != null) {
            fakePush.close();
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
        registry.add("app.dispatch.http-connect-timeout", () -> "1s");
        registry.add("app.dispatch.http-request-timeout", () -> "2s");
        registry.add("app.dispatch.finalize-margin", () -> "1s");
        registry.add("app.dispatch.lease-duration", () -> "10s");
        registry.add("app.dispatch.min-backoff", () -> "50ms");
        registry.add("app.dispatch.max-backoff", () -> "500ms");
        registry.add("app.dispatch.max-attempts", () -> "3");
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PushSecretCrypto crypto;

    @Autowired
    private ReminderEnqueueService enqueueService;

    @Autowired
    private ReminderDispatchService dispatchService;

    @Autowired
    private DispatchMetrics metrics;

    @Autowired
    private TransactionTemplate transactionTemplate;

    private record RunMetrics(
            int total,
            int workers,
            int batchSize,
            boolean indexEnabled,
            double elapsedSec,
            double throughputPerSec,
            long p50Ms,
            long p95Ms,
            long p99Ms,
            long maxMs,
            long sent,
            long failed,
            long expired,
            long missing,
            long duplicates,
            long httpAttempts,
            long pushAccepted,
            long retries,
            long ambiguous) {
    }

    @Test
    void runIndexExplainAndControlledLoadComparison() throws Exception {
        System.out.println("=== BENCHMARK START (seed=" + SEED + ", local synthetic data) ===");

        // 1. P3-IDX-01: EXPLAIN (ANALYZE, BUFFERS) before/after partial indexes at 1,000 and 10,000 rows
        for (int size : new int[]{1000, 10000}) {
            seedSkewedDataset(size, true, 0.60);
            System.out.println("\n--- EXPLAIN ANALYZE N=" + size + " (INDEX ON) ---");
            printExplain("enqueue_due_idx_on_" + size, """
                    EXPLAIN (ANALYZE, BUFFERS)
                    SELECT id, endpoint_hash, remind_time, time_zone, expiration_time, next_due_at, next_due_local_date
                    FROM push_subscriptions
                    WHERE active = TRUE AND next_due_at <= NOW()
                    ORDER BY next_due_at, id
                    LIMIT 50
                    FOR UPDATE SKIP LOCKED
                    """);
            printExplain("claim_pending_idx_on_" + size, """
                    EXPLAIN (ANALYZE, BUFFERS)
                    SELECT d.id, d.subscription_id
                    FROM reminder_deliveries d
                    WHERE d.status = 'PENDING' AND d.next_attempt_at <= NOW()
                    ORDER BY d.next_attempt_at, d.id
                    LIMIT 50
                    FOR UPDATE SKIP LOCKED
                    """);

            dropPartialIndexes();
            jdbcTemplate.execute("ANALYZE push_subscriptions");
            jdbcTemplate.execute("ANALYZE reminder_deliveries");
            System.out.println("\n--- EXPLAIN ANALYZE N=" + size + " (INDEX OFF) ---");
            printExplain("enqueue_due_idx_off_" + size, """
                    EXPLAIN (ANALYZE, BUFFERS)
                    SELECT id, endpoint_hash, remind_time, time_zone, expiration_time, next_due_at, next_due_local_date
                    FROM push_subscriptions
                    WHERE active = TRUE AND next_due_at <= NOW()
                    ORDER BY next_due_at, id
                    LIMIT 50
                    FOR UPDATE SKIP LOCKED
                    """);
            printExplain("claim_pending_idx_off_" + size, """
                    EXPLAIN (ANALYZE, BUFFERS)
                    SELECT d.id, d.subscription_id
                    FROM reminder_deliveries d
                    WHERE d.status = 'PENDING' AND d.next_attempt_at <= NOW()
                    ORDER BY d.next_attempt_at, d.id
                    LIMIT 50
                    FOR UPDATE SKIP LOCKED
                    """);
            recreatePartialIndexes();
            jdbcTemplate.execute("ANALYZE push_subscriptions");
            jdbcTemplate.execute("ANALYZE reminder_deliveries");
        }

        // 2. P3-LOAD-01: Single-variable-at-a-time comparison (3 runs each, single-minute burst, 10ms push latency)
        System.out.println("\n--- LOAD COMPARISON (single-minute burst, 10ms push latency, 3 runs each) ---");
        System.out.println("config | run | elapsed_s | tps | p50_ms | p95_ms | p99_ms | max_ms | sent | failed | expired | missing | dup | http_attempts | push_accepted | retries | ambiguous");

        record Config(String label, int size, int workers, int batchSize, boolean indexEnabled, int faultRatePercent) {
        }
        List<Config> configs = List.of(
                new Config("1k_baseline_w1_b50_idxON", 1000, 1, 50, true, 0),
                new Config("1k_w4_b50_idxON", 1000, 4, 50, true, 0),
                new Config("1k_w4_b200_idxON", 1000, 4, 200, true, 0),
                new Config("1k_w4_b50_idxOFF", 1000, 4, 50, false, 0),
                new Config("1k_w4_b50_idxON_faults", 1000, 4, 50, true, 4), // 2% 429->201, 2% 410
                new Config("10k_baseline_w1_b50_idxON", 10000, 1, 50, true, 0),
                new Config("10k_w4_b200_idxON", 10000, 4, 200, true, 0)
        );

        for (Config cfg : configs) {
            if (!cfg.indexEnabled()) {
                dropPartialIndexes();
            } else {
                recreatePartialIndexes();
            }
            List<RunMetrics> runs = new ArrayList<>();
            for (int r = 1; r <= 3; r++) {
                RunMetrics m = executeLoadRun(cfg.size(), cfg.workers(), cfg.batchSize(), cfg.indexEnabled(), cfg.faultRatePercent());
                runs.add(m);
                System.out.printf(
                        "%s | %d | %.3f | %.1f | %d | %d | %d | %d | %d | %d | %d | %d | %d | %d | %d | %d | %d%n",
                        cfg.label(), r, m.elapsedSec(), m.throughputPerSec(),
                        m.p50Ms(), m.p95Ms(), m.p99Ms(), m.maxMs(),
                        m.sent(), m.failed(), m.expired(), m.missing(), m.duplicates(),
                        m.httpAttempts(), m.pushAccepted(), m.retries(), m.ambiguous());
            }
            System.out.printf(
                    "%s | MEDIAN | %.3f | %.1f | %d | %d | %d | %d | - | - | - | - | - | - | - | - | -%n",
                    cfg.label(),
                    medianDouble(runs.stream().mapToDouble(RunMetrics::elapsedSec).toArray()),
                    medianDouble(runs.stream().mapToDouble(RunMetrics::throughputPerSec).toArray()),
                    medianLong(runs.stream().mapToLong(RunMetrics::p50Ms).toArray()),
                    medianLong(runs.stream().mapToLong(RunMetrics::p95Ms).toArray()),
                    medianLong(runs.stream().mapToLong(RunMetrics::p99Ms).toArray()),
                    medianLong(runs.stream().mapToLong(RunMetrics::maxMs).toArray()));
        }

        recreatePartialIndexes();
        System.out.println("=== BENCHMARK COMPLETE ===");
    }

    private RunMetrics executeLoadRun(int size, int workers, int batchSize, boolean indexEnabled, int faultRatePercent)
            throws Exception {
        seedBurstDataset(size);
        metrics.reset();
        fakePush.resetCounters();
        Random rng = new Random(SEED);

        // Configure fake push latency (10ms) and optional deterministic 429/410 mix (2% 429->201, 2% 410)
        if (faultRatePercent > 0) {
            ConcurrentHashMap<String, AtomicInteger> perPath = new ConcurrentHashMap<>();
            fakePush.setDecider((path, body, attempt) -> {
                if (path.contains("f410-")) {
                    return FakePushServer.FakeResponse.okDelayed(410, 10);
                }
                if (path.contains("f429-")) {
                    int c = perPath.computeIfAbsent(path, k -> new AtomicInteger()).incrementAndGet();
                    if (c == 1) {
                        return new FakePushServer.FakeResponse(429, "0", 10);
                    }
                }
                return FakePushServer.FakeResponse.okDelayed(201, 10);
            });
        } else {
            fakePush.setDecider((path, body, attempt) -> FakePushServer.FakeResponse.okDelayed(201, 10));
        }

        Instant runNow = Instant.now().truncatedTo(ChronoUnit.MICROS);
        // Reset scheduled_at / next_due_at slightly before runNow so microsecond precision matches cleanly.
        jdbcTemplate.update(
                "UPDATE push_subscriptions SET next_due_at = ? WHERE active = TRUE",
                Timestamp.from(runNow.minusMillis(1)));

        long startNs = System.nanoTime();
        // Enqueue all due items in batches
        while (enqueueService.enqueueBatch(runNow, batchSize) > 0) {
            // drain
        }

        ExecutorService pool = Executors.newFixedThreadPool(workers);
        try {
            List<Future<Void>> futures = new ArrayList<>();
            for (int w = 0; w < workers; w++) {
                String wid = "bench-w" + w;
                futures.add(pool.submit(() -> {
                    while (true) {
                        int claimed = dispatchService.dispatchBatch(wid, batchSize);
                        if (claimed == 0) {
                            if (faultRatePercent > 0) {
                                Integer pending = jdbcTemplate.queryForObject(
                                        "SELECT COUNT(*) FROM reminder_deliveries WHERE status = 'PENDING'",
                                        Integer.class);
                                if (pending != null && pending > 0) {
                                    Thread.sleep(60L);
                                    continue;
                                }
                            }
                            break;
                        }
                    }
                    return null;
                }));
            }
            for (Future<Void> f : futures) {
                f.get();
            }
        } finally {
            pool.shutdownNow();
        }
        double elapsedSec = (System.nanoTime() - startNs) / 1_000_000_000.0;

        long sent = countStatus("SENT");
        long failed = countStatus("FAILED");
        long expired = countStatus("EXPIRED");
        long missing = size - (sent + failed + expired);
        if (metrics.getWindowMissed() > 0 || missing != 0) {
            throw new IllegalStateException(
                    "Unexpected benchmark loss: size=" + size
                            + " sent=" + sent
                            + " expired=" + expired
                            + " windowMissed=" + metrics.getWindowMissed()
                            + " missing=" + missing);
        }
        Long dupCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM (
                    SELECT subscription_id, kind, local_date
                    FROM reminder_deliveries
                    GROUP BY subscription_id, kind, local_date
                    HAVING COUNT(*) > 1
                ) t
                """,
                Long.class);
        long duplicates = dupCount == null ? 0L : dupCount;

        List<Long> delaysMs = jdbcTemplate.query(
                """
                SELECT EXTRACT(EPOCH FROM (first_attempted_at - scheduled_at)) * 1000.0 AS delay_ms
                FROM reminder_deliveries
                WHERE first_attempted_at IS NOT NULL
                ORDER BY delay_ms ASC
                """,
                (rs, rowNum) -> Math.max(0L, Math.round(rs.getDouble(1))));

        long p50 = percentile(delaysMs, 0.50);
        long p95 = percentile(delaysMs, 0.95);
        long p99 = percentile(delaysMs, 0.99);
        long max = delaysMs.isEmpty() ? 0L : delaysMs.get(delaysMs.size() - 1);
        double tps = elapsedSec > 0 ? sent / elapsedSec : 0.0;
        // Touch rng so deterministic seed usage is explicit
        if (rng.nextInt(1) != 0) {
            throw new IllegalStateException();
        }

        return new RunMetrics(
                size, workers, batchSize, indexEnabled,
                elapsedSec, tps, p50, p95, p99, max,
                sent, failed, expired, missing, duplicates,
                fakePush.totalHttpAttempts(), fakePush.acceptedCount(),
                metrics.getRetried(), metrics.getAmbiguousCount());
    }

    private void seedBurstDataset(int size) {
        jdbcTemplate.execute("TRUNCATE TABLE reminder_deliveries, push_subscriptions");
        String cipherP256dh = crypto.encrypt(ReminderInputValidatorTest.validP256dh());
        String cipherAuth = crypto.encrypt(ReminderInputValidatorTest.validAuth());
        LocalDate today = LocalDate.now();
        Timestamp nowTs = Timestamp.from(Instant.now().minusSeconds(1));
        Date dateSql = Date.valueOf(today);

        jdbcTemplate.batchUpdate(
                """
                INSERT INTO push_subscriptions (
                    id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                    remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, '21:00', 'Asia/Seoul', TRUE, ?, ?, ?, NOW(), NOW())
                """,
                java.util.stream.IntStream.range(0, size).boxed().toList(),
                500,
                (PreparedStatement ps, Integer i) -> {
                    UUID id = UUID.randomUUID();
                    String prefix = (i % 50 == 0) ? "f410-" : ((i % 50 == 1) ? "f429-" : "ok-");
                    String ep = fakePush.endpoint(prefix + i);
                    ps.setObject(1, id);
                    ps.setString(2, crypto.sha256Hex(ep));
                    ps.setString(3, crypto.encrypt(ep));
                    ps.setString(4, cipherP256dh);
                    ps.setString(5, cipherAuth);
                    ps.setString(6, crypto.sha256Hex("tok-" + i));
                    ps.setTimestamp(7, nowTs);
                    ps.setDate(8, dateSql);
                });
        jdbcTemplate.execute("ANALYZE push_subscriptions");
    }

    /**
     * Seeds skewed distribution: 60% in Seoul 21:00-23:00 window, 40% outside, plus matching PENDING rows
     * to exercise partial index selectivity in EXPLAIN (ANALYZE, BUFFERS).
     */
    private void seedSkewedDataset(int size, boolean withPendingDeliveries, double peakShare) {
        jdbcTemplate.execute("TRUNCATE TABLE reminder_deliveries, push_subscriptions");
        String cipherP256dh = crypto.encrypt(ReminderInputValidatorTest.validP256dh());
        String cipherAuth = crypto.encrypt(ReminderInputValidatorTest.validAuth());
        LocalDate today = LocalDate.now();
        Instant now = Instant.now();
        Random rng = new Random(SEED);

        List<UUID> dueSubIds = new ArrayList<>();
        List<Object[]> subRows = new ArrayList<>(size);
        for (int i = 0; i < size; i++) {
            UUID id = UUID.randomUUID();
            boolean isDueNow = i < Math.max(50, size / 20); // 5% currently due (selective range scan!)
            Instant dueAt;
            if (isDueNow) {
                dueAt = now.minusSeconds(rng.nextInt(120) + 1);
                dueSubIds.add(id);
            } else if (rng.nextDouble() < peakShare) {
                dueAt = now.plus(Duration.ofHours(1)).plusSeconds(rng.nextInt(7200));
            } else {
                dueAt = now.plus(Duration.ofHours(4)).plusSeconds(rng.nextInt(43200));
            }
            String ep = fakePush.endpoint("skew-" + i);
            subRows.add(new Object[]{
                    id,
                    crypto.sha256Hex(ep),
                    crypto.encrypt(ep),
                    cipherP256dh,
                    cipherAuth,
                    "21:00",
                    "Asia/Seoul",
                    crypto.sha256Hex("tok-" + i),
                    Timestamp.from(dueAt),
                    Date.valueOf(today)
            });
        }
        jdbcTemplate.batchUpdate(
                """
                INSERT INTO push_subscriptions (
                    id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext,
                    remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, NOW(), NOW())
                """,
                subRows);

        if (withPendingDeliveries) {
            List<Object[]> deliveryRows = new ArrayList<>(size);
            for (int i = 0; i < size; i++) {
                UUID subId = UUID.fromString(subRows.get(i)[0].toString());
                boolean isPendingDue = i < Math.max(50, size / 20);
                if (isPendingDue) {
                    deliveryRows.add(new Object[]{
                            UUID.randomUUID(), subId, Date.valueOf(today.minusDays(1)),
                            Timestamp.from(now.minusSeconds(30)), "PENDING", Timestamp.from(now.minusSeconds(10)), null, null
                    });
                } else {
                    deliveryRows.add(new Object[]{
                            UUID.randomUUID(), subId, Date.valueOf(today.minusDays(1)),
                            Timestamp.from(now.minusSeconds(3600)), "SENT", null, Timestamp.from(now.minusSeconds(3590)), Timestamp.from(now.minusSeconds(3589))
                    });
                }
            }
            jdbcTemplate.batchUpdate(
                    """
                    INSERT INTO reminder_deliveries (
                        id, subscription_id, kind, local_date, scheduled_at,
                        status, attempts, next_attempt_at, first_attempted_at, completed_at
                    ) VALUES (?, ?, 'DAILY', ?, ?, ?, 1, ?, ?, ?)
                    """,
                    deliveryRows);
        }
        jdbcTemplate.execute("ANALYZE push_subscriptions");
        jdbcTemplate.execute("ANALYZE reminder_deliveries");
    }

    private void printExplain(String label, String sql) {
        System.out.println("[" + label + "]");
        transactionTemplate.executeWithoutResult(status -> {
            List<String> lines = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getString(1));
            for (String line : lines) {
                System.out.println("  " + line);
            }
            status.setRollbackOnly();
        });
    }

    private void dropPartialIndexes() {
        jdbcTemplate.execute("DROP INDEX IF EXISTS idx_push_subscriptions_active_next_due");
        jdbcTemplate.execute("DROP INDEX IF EXISTS idx_reminder_deliveries_pending_due");
        jdbcTemplate.execute("DROP INDEX IF EXISTS idx_reminder_deliveries_claimed_lease");
    }

    private void recreatePartialIndexes() {
        jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active_next_due ON push_subscriptions (next_due_at, id) WHERE active = TRUE");
        jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_reminder_deliveries_pending_due ON reminder_deliveries (next_attempt_at, id) WHERE status = 'PENDING'");
        jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_reminder_deliveries_claimed_lease ON reminder_deliveries (lease_until, id) WHERE status = 'CLAIMED'");
    }

    private long countStatus(String status) {
        Long cnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM reminder_deliveries WHERE status = ?",
                Long.class,
                status);
        return cnt == null ? 0L : cnt;
    }

    private static long percentile(List<Long> sortedValues, double p) {
        if (sortedValues.isEmpty()) {
            return 0L;
        }
        int idx = (int) Math.ceil(p * sortedValues.size()) - 1;
        idx = Math.max(0, Math.min(idx, sortedValues.size() - 1));
        return sortedValues.get(idx);
    }

    private static long medianLong(long[] values) {
        long[] copy = Arrays.copyOf(values, values.length);
        Arrays.sort(copy);
        return copy[copy.length / 2];
    }

    private static double medianDouble(double[] values) {
        double[] copy = Arrays.copyOf(values, values.length);
        Arrays.sort(copy);
        return copy[copy.length / 2];
    }
}
