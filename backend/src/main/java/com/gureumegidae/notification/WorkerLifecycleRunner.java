package com.gureumegidae.notification;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Worker runtime sharing the exact same JAR and Docker image as API mode.
 * Polls PostgreSQL via ReminderDispatchEngine using short transactions and FOR UPDATE SKIP LOCKED.
 */
@Component
@ConditionalOnProperty(name = "app.mode", havingValue = "worker")
public class WorkerLifecycleRunner implements ApplicationRunner, DisposableBean {

    private static final Logger log = LoggerFactory.getLogger(WorkerLifecycleRunner.class);

    private final DataSource dataSource;
    private final ReminderDispatchEngine dispatchEngine;
    private final DispatchProperties properties;
    private final AtomicBoolean running = new AtomicBoolean(true);
    private final CountDownLatch shutdownLatch = new CountDownLatch(1);

    public WorkerLifecycleRunner(
            DataSource dataSource,
            ReminderDispatchEngine dispatchEngine,
            DispatchProperties properties) {
        this.dataSource = dataSource;
        this.dispatchEngine = dispatchEngine;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        properties.validateLeaseInvariant();
        String markerVersion = readBootstrapMarker();
        log.info(
                "Worker mode started (bootstrap_marker={}, workerId={}, dispatchEnabled={}, batchSize={}, leaseDuration={}, pollInterval={})",
                markerVersion,
                properties.getWorkerId(),
                properties.isEnabled(),
                properties.getBatchSize(),
                properties.getLeaseDuration(),
                properties.getPollInterval());

        if (!properties.isEnabled()) {
            shutdownLatch.await();
            return;
        }

        long pollMillis = Math.max(50L, properties.getPollInterval().toMillis());
        while (running.get()) {
            try {
                dispatchEngine.runOnce();
            } catch (Exception ex) {
                // Never log raw exception message or stack traces that may include URLs (QA11, R19).
                log.error(
                        "event=worker_cycle_error workerId={} errorType={}",
                        properties.getWorkerId(),
                        ex.getClass().getSimpleName());
            }
            if (shutdownLatch.await(pollMillis, TimeUnit.MILLISECONDS)) {
                break;
            }
        }
    }

    @Override
    public void destroy() {
        running.set(false);
        shutdownLatch.countDown();
        log.info("Worker mode stopping (workerId={})", properties.getWorkerId());
    }

    private String readBootstrapMarker() throws Exception {
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement(
                        "SELECT marker_value FROM v2_bootstrap_marker WHERE marker_key = 'baseline'");
                ResultSet rs = statement.executeQuery()) {
            return rs.next() ? rs.getString(1) : "missing";
        }
    }
}
