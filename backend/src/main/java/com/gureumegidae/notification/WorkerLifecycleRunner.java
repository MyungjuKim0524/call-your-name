package com.gureumegidae.notification;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.concurrent.CountDownLatch;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.stereotype.Component;

/**
 * Minimal worker runtime placeholder so API and worker share the exact same JAR and image.
 * Actual reminder claiming and push dispatch logic are implemented in V2-P3-03.
 */
@Component
@ConditionalOnProperty(name = "app.mode", havingValue = "worker")
public class WorkerLifecycleRunner implements ApplicationRunner, DisposableBean {

    private static final Logger log = LoggerFactory.getLogger(WorkerLifecycleRunner.class);

    private final DataSource dataSource;
    private final CountDownLatch shutdownLatch = new CountDownLatch(1);

    public WorkerLifecycleRunner(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        String markerVersion = readBootstrapMarker();
        log.info("Worker mode started (bootstrap_marker={})", markerVersion);
        shutdownLatch.await();
    }

    @Override
    public void destroy() {
        shutdownLatch.countDown();
        log.info("Worker mode stopping");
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
