package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;

/** Authenticated one-shot Cron trigger (V2-P3-04 G1, D-028). */
class InternalDispatchControllerTest {

    private static final String TOKEN = "cron-token-synthetic-canary-0123456789abcdef";

    private static DispatchProperties props(int batchSize, boolean enabled) {
        DispatchProperties p = new DispatchProperties();
        p.setBatchSize(batchSize);
        p.setEnabled(enabled);
        return p;
    }

    private static InternalDispatchController controller(ReminderDispatchEngine engine, DispatchProperties p) {
        return new InternalDispatchController(engine, p, true, TOKEN, Duration.ofSeconds(20), System::nanoTime);
    }

    @Test
    void disabledByDefaultReturns404WithoutRunning() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        InternalDispatchController c =
                new InternalDispatchController(engine, props(20, true), false, "", Duration.ofSeconds(20), System::nanoTime);
        assertEquals(404, c.run("Bearer " + TOKEN).getStatusCode().value());
        verify(engine, never()).runOnce(any());
    }

    @Test
    void enabledRequiresStrongToken() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        assertThrows(IllegalStateException.class, () -> new InternalDispatchController(
                engine, props(20, true), true, "short", Duration.ofSeconds(20), System::nanoTime));
        assertThrows(IllegalStateException.class, () -> new InternalDispatchController(
                engine, props(20, true), true, " ", Duration.ofSeconds(20), System::nanoTime));
    }

    @Test
    void rejectsMissingOrWrongTokenWithoutLeakingIt() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        InternalDispatchController c = controller(engine, props(20, true));
        Logger logger = (Logger) LoggerFactory.getLogger(InternalDispatchController.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
        try {
            assertEquals(401, c.run(null).getStatusCode().value());
            assertEquals(401, c.run("Bearer ").getStatusCode().value());
            assertEquals(401, c.run("Basic " + TOKEN).getStatusCode().value());
            assertEquals(401, c.run("Bearer " + TOKEN + "x").getStatusCode().value());
            assertEquals(401, c.run("Bearer wrong-token-attempt-canary").getStatusCode().value());
            verify(engine, never()).runOnce(any());
            for (ILoggingEvent e : appender.list) {
                assertFalse(e.getFormattedMessage().contains(TOKEN), "token leaked in log");
                assertFalse(e.getFormattedMessage().contains("wrong-token-attempt-canary"), "attempt leaked in log");
            }
        } finally {
            logger.detachAppender(appender);
        }
    }

    @Test
    void runsUntilBatchNotFullAndReturnsCountsOnly() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        when(engine.runOnce(any())).thenReturn(
                new ReminderDispatchEngine.RunSummary(5, 20),
                new ReminderDispatchEngine.RunSummary(0, 20),
                new ReminderDispatchEngine.RunSummary(0, 3));
        ResponseEntity<Map<String, Object>> response =
                controller(engine, props(20, true)).run("bearer " + TOKEN);
        assertEquals(200, response.getStatusCode().value());
        Map<String, Object> body = response.getBody();
        assertEquals("ok", body.get("status"));
        assertEquals(3, body.get("cycles"));
        assertEquals(5, body.get("enqueued"));
        assertEquals(43, body.get("dispatched"));
        assertEquals(java.util.Set.of("status", "cycles", "enqueued", "dispatched", "durationMs"), body.keySet());
        verify(engine, times(3)).runOnce(any());
    }

    @Test
    void stopsAtTimeBudgetEvenWhenBatchesStayFull() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        AtomicLong time = new AtomicLong();
        when(engine.runOnce(any())).thenAnswer(invocation -> {
            time.addAndGet(Duration.ofSeconds(9).toNanos());
            return new ReminderDispatchEngine.RunSummary(20, 1);
        });
        InternalDispatchController c = new InternalDispatchController(
                engine, props(20, true), true, TOKEN, Duration.ofSeconds(20), time::get);
        ResponseEntity<Map<String, Object>> response = c.run("Bearer " + TOKEN);
        assertEquals(200, response.getStatusCode().value());
        assertEquals(1, response.getBody().get("cycles"));
        assertEquals(9000L, response.getBody().get("durationMs"));
        verify(engine).runOnce(any());
    }

    @Test
    void rejectsRunDurationWithoutRoomForOneDeliveryAttempt() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        assertThrows(IllegalStateException.class, () -> new InternalDispatchController(
                engine, props(20, true), true, TOKEN, Duration.ofSeconds(18), System::nanoTime));
    }

    @Test
    void dispatchDisabledReturns503AndEngineErrorReturns503WithoutMessage() {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        assertEquals(503, controller(engine, props(20, false)).run("Bearer " + TOKEN).getStatusCode().value());
        verify(engine, never()).runOnce(any());

        when(engine.runOnce(any())).thenThrow(new IllegalStateException("jdbc:postgresql://secret-host canary"));
        ResponseEntity<Map<String, Object>> response = controller(engine, props(20, true)).run("Bearer " + TOKEN);
        assertEquals(503, response.getStatusCode().value());
        assertEquals(Map.of("status", "error"), response.getBody());
    }

    @Test
    void overlappingCallIsSkippedWith409() throws Exception {
        ReminderDispatchEngine engine = mock(ReminderDispatchEngine.class);
        CountDownLatch entered = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        when(engine.runOnce(any())).thenAnswer(inv -> {
            entered.countDown();
            release.await(5, TimeUnit.SECONDS);
            return new ReminderDispatchEngine.RunSummary(0, 0);
        });
        InternalDispatchController c = controller(engine, props(20, true));
        ExecutorService executor = Executors.newSingleThreadExecutor();
        try {
            Future<ResponseEntity<Map<String, Object>>> first = executor.submit(() -> c.run("Bearer " + TOKEN));
            assertTrue(entered.await(5, TimeUnit.SECONDS));
            ResponseEntity<Map<String, Object>> second = c.run("Bearer " + TOKEN);
            assertEquals(409, second.getStatusCode().value());
            assertEquals("skipped_in_flight", second.getBody().get("status"));
            release.countDown();
            assertEquals(200, first.get(5, TimeUnit.SECONDS).getStatusCode().value());
            // flag released after completion
            assertEquals(200, c.run("Bearer " + TOKEN).getStatusCode().value());
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }
}
