package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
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
 * QA09·QA11 real PostgreSQL integration tests.
 * Runs when TEST_DB_URL is provided (e.g. against Docker Compose postgres:17.6-alpine).
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".+")
class PushSubscriptionPostgresIT {

    private static final String TEST_ENC_KEY = Base64.getEncoder().encodeToString(new byte[32]);

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "gureum"));
        registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "local_dev_only"));
        registry.add("app.push.encryption-key", () -> TEST_ENC_KEY);
        registry.add("app.push.allow-insecure-endpoint", () -> "true");
    }

    @Autowired
    private PushSubscriptionService service;

    @Autowired
    private PushSubscriptionRepository repository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void cleanTable() {
        jdbcTemplate.execute("DELETE FROM reminder_deliveries");
        jdbcTemplate.execute("DELETE FROM push_subscriptions");
    }

    @Test
    void lifecycleRegisterReregisterUpdateExpireUnsubscribeAndLogMinimization() {
        Logger svcLogger = (Logger) LoggerFactory.getLogger(PushSubscriptionService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        svcLogger.addAppender(appender);

        try {
            String canaryEndpoint = "https://fcm.googleapis.com/fcm/send/canary-pg-endpoint-001";
            String p256dh = ReminderInputValidatorTest.validP256dh();
            String auth = ReminderInputValidatorTest.validAuth();

            var created = service.register(new ReminderDtos.CreateReminderRequest(
                    canaryEndpoint, new ReminderDtos.PushKeysDto(p256dh, auth), "21:00", "Asia/Seoul", null));
            assertTrue(created.created());
            UUID id = created.body().id();
            String firstToken = created.body().manageToken();

            // Verify raw DB rows do not contain plaintext endpoint, keys, or manageToken
            Map<String, Object> rawRow = jdbcTemplate.queryForMap(
                    "SELECT endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, manage_token_hash "
                            + "FROM push_subscriptions WHERE id = ?",
                    id);
            assertFalse(rawRow.get("endpoint_ciphertext").toString().contains(canaryEndpoint));
            assertFalse(rawRow.get("p256dh_ciphertext").toString().contains(p256dh));
            assertFalse(rawRow.get("auth_ciphertext").toString().contains(auth));
            assertNotEquals(firstToken, rawRow.get("manage_token_hash").toString());
            assertTrue(rawRow.get("manage_token_hash").toString().matches("^[0-9a-f]{64}$"));

            // Update schedule
            var updated = service.update(
                    id, "Bearer " + firstToken, new ReminderDtos.UpdateReminderRequest("22:30", "UTC"));
            assertEquals("22:30", updated.remindTime());
            assertEquals("UTC", updated.timeZone());

            // Expire via 410 -> excluded from active queries & PATCH returns 409
            assertTrue(service.deactivateAsExpired(id, "EXPIRED_410"));
            assertFalse(service.deactivateAsExpired(id, "EXPIRED_404"));
            assertTrue(repository.findAllByActiveTrueAndTimeZoneAndRemindTime("UTC", "22:30").isEmpty());
            assertEquals(
                    409,
                    assertThrows(
                                    ReminderApiException.class,
                                    () -> service.update(
                                            id,
                                            "Bearer " + firstToken,
                                            new ReminderDtos.UpdateReminderRequest("08:00", null)))
                            .getStatus()
                            .value());

            // Re-register same endpoint -> reactivates & rotates token
            var rereg = service.register(new ReminderDtos.CreateReminderRequest(
                    canaryEndpoint, new ReminderDtos.PushKeysDto(p256dh, auth), "08:00", "Asia/Seoul", null));
            assertFalse(rereg.created());
            assertEquals(id, rereg.body().id());
            String secondToken = rereg.body().manageToken();
            assertNotEquals(firstToken, secondToken);

            // Old token rejected with 403
            assertEquals(
                    403,
                    assertThrows(
                                    ReminderApiException.class,
                                    () -> service.unsubscribe(id, "Bearer " + firstToken))
                            .getStatus()
                            .value());

            // New token unsubscribes & is idempotent
            service.unsubscribe(id, "Bearer " + secondToken);
            assertTrue(repository.findAllByActiveTrueAndTimeZoneAndRemindTime("Asia/Seoul", "08:00").isEmpty());
            service.unsubscribe(id, "Bearer " + secondToken);

            // QA11: none of the canary secrets appear in logs
            assertFalse(appender.list.isEmpty());
            for (ILoggingEvent event : appender.list) {
                String msg = event.getFormattedMessage();
                assertFalse(msg.contains(canaryEndpoint), "endpoint leaked in log: " + msg);
                assertFalse(msg.contains(p256dh), "p256dh leaked in log: " + msg);
                assertFalse(msg.contains(auth), "auth leaked in log: " + msg);
                assertFalse(msg.contains(firstToken), "first token leaked in log: " + msg);
                assertFalse(msg.contains(secondToken), "second token leaked in log: " + msg);
            }
        } finally {
            svcLogger.detachAppender(appender);
        }
    }

    @Test
    void enforcesDatabaseUniqueAndCheckConstraints() {
        String validHash = "a".repeat(64);
        String validTokenHash = "b".repeat(64);

        jdbcTemplate.update(
                "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                        + "remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date) "
                        + "VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', true, ?, NOW() + INTERVAL '1 hour', CURRENT_DATE)",
                UUID.randomUUID(),
                validHash,
                validTokenHash);

        // Duplicate endpoint_hash -> UNIQUE violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date) "
                                + "VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', true, ?, NOW() + INTERVAL '1 hour', CURRENT_DATE)",
                        UUID.randomUUID(),
                        validHash,
                        validTokenHash));

        // Bad remind_time -> CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date) "
                                + "VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '25:99', 'Asia/Seoul', true, ?, NOW() + INTERVAL '1 hour', CURRENT_DATE)",
                        UUID.randomUUID(),
                        "c".repeat(64),
                        validTokenHash));

        // active=false without deactivation_reason/deactivated_at -> CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, manage_token_hash) VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', false, ?)",
                        UUID.randomUUID(),
                        "d".repeat(64),
                        validTokenHash));

        // invalid deactivation_reason -> CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, deactivation_reason, deactivated_at, manage_token_hash) "
                                + "VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', false, 'BOGUS', ?, ?)",
                        UUID.randomUUID(),
                        "e".repeat(64),
                        Timestamp.from(Instant.now()),
                        validTokenHash));

        // invalid endpoint_hash (uppercase / short) -> CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, manage_token_hash, next_due_at, next_due_local_date) "
                                + "VALUES (?, 'BAD', 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', true, ?, NOW() + INTERVAL '1 hour', CURRENT_DATE)",
                        UUID.randomUUID(),
                        validTokenHash));

        // active=true without next_due_at/next_due_local_date -> V3 CHECK violation
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO push_subscriptions (id, endpoint_hash, endpoint_ciphertext, p256dh_ciphertext, auth_ciphertext, "
                                + "remind_time, time_zone, active, manage_token_hash) VALUES (?, ?, 'v1:x:y', 'v1:x:y', 'v1:x:y', '21:00', 'Asia/Seoul', true, ?)",
                        UUID.randomUUID(),
                        "f".repeat(64),
                        validTokenHash));
    }

    @Test
    void concurrentDuplicateRegistrationsConvergeToOneRow() throws Exception {
        String endpoint = "https://fcm.googleapis.com/fcm/send/canary-concurrent-001";
        ReminderDtos.CreateReminderRequest req = new ReminderDtos.CreateReminderRequest(
                endpoint,
                new ReminderDtos.PushKeysDto(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth()),
                "20:00",
                "Asia/Seoul",
                null);

        int threads = 4;
        CountDownLatch startGate = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        try {
            List<Future<PushSubscriptionService.RegistrationResult>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                futures.add(pool.submit(() -> {
                    startGate.await();
                    return service.register(req);
                }));
            }
            startGate.countDown();
            List<UUID> ids = new ArrayList<>();
            for (Future<PushSubscriptionService.RegistrationResult> f : futures) {
                ids.add(f.get().body().id());
            }
            assertEquals(1, ids.stream().distinct().count());
            Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM push_subscriptions", Integer.class);
            assertEquals(1, count);
        } finally {
            pool.shutdownNow();
        }
    }
}
