package com.gureumegidae.notification;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Minimal health endpoint returning no secrets, URLs, or personal data (PRD NFR-08, R19).
 */
@RestController
public class HealthController {

    private final DataSource dataSource;
    private final String mode;

    public HealthController(DataSource dataSource, @Value("${app.mode:api}") String mode) {
        this.dataSource = dataSource;
        this.mode = mode;
    }

    @GetMapping("/api/health")
    public ResponseEntity<Map<String, String>> health() {
        if (isDatabaseReachable()) {
            return ResponseEntity.ok(Map.of("status", "ok", "mode", mode));
        }
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("status", "unavailable", "mode", mode));
    }

    private boolean isDatabaseReachable() {
        try (Connection connection = dataSource.getConnection();
                PreparedStatement statement = connection.prepareStatement("SELECT 1");
                ResultSet resultSet = statement.executeQuery()) {
            return resultSet.next();
        } catch (SQLException ex) {
            return false;
        }
    }
}
