package com.gureumegidae.notification;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration for the reminder dispatch engine (V2-P3-03).
 * Enforces the lease duration invariant:
 *   leaseDuration > httpConnectTimeout + httpRequestTimeout + finalizeMargin
 */
@ConfigurationProperties(prefix = "app.dispatch")
public class DispatchProperties {

    static final int MAX_WORKER_ID_LENGTH = 64;

    private boolean enabled = true;
    private String workerId = "worker-local";
    private int batchSize = 50;
    private Duration pollInterval = Duration.ofSeconds(1);
    private Duration allowedWindow = Duration.ofMinutes(5);
    private Duration retryMaxWindow = Duration.ofMinutes(30);
    private int maxAttempts = 5;
    private Duration httpConnectTimeout = Duration.ofSeconds(3);
    private Duration httpRequestTimeout = Duration.ofSeconds(10);
    private Duration finalizeMargin = Duration.ofSeconds(5);
    private Duration leaseDuration = Duration.ofSeconds(30);
    private Duration minBackoff = Duration.ofSeconds(2);
    private Duration maxBackoff = Duration.ofSeconds(60);
    private int finalizeMaxRetries = 3;
    private Duration finalizeRetryDelay = Duration.ofMillis(100);
    private String messageCode = "daily.gentle.1";

    Duration dispatchAttemptBudget() {
        return httpConnectTimeout.plus(httpRequestTimeout).plus(finalizeMargin);
    }

    public void validateLeaseInvariant() {
        Duration minimumLease = dispatchAttemptBudget();
        if (leaseDuration.compareTo(minimumLease) <= 0) {
            throw new IllegalStateException(
                    "Invalid dispatch lease invariant: leaseDuration ("
                            + leaseDuration
                            + ") must be strictly greater than httpConnectTimeout + httpRequestTimeout + finalizeMargin ("
                            + minimumLease
                            + ")");
        }
        if (batchSize <= 0) {
            throw new IllegalStateException("app.dispatch.batch-size must be positive");
        }
        if (maxAttempts <= 0) {
            throw new IllegalStateException("app.dispatch.max-attempts must be positive");
        }
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public String getWorkerId() {
        return workerId;
    }

    public void setWorkerId(String workerId) {
        this.workerId = resolveWorkerId(workerId, System.getenv("HOSTNAME"));
    }

    static String resolveWorkerId(String configured, String hostnameEnv) {
        if (configured != null && !configured.isBlank()) {
            String trimmed = configured.trim();
            // claimed_by is VARCHAR(64): reject instead of failing later on every claim UPDATE.
            if (trimmed.length() > MAX_WORKER_ID_LENGTH) {
                throw new IllegalArgumentException(
                        "DISPATCH_WORKER_ID must be at most " + MAX_WORKER_ID_LENGTH + " characters");
            }
            return trimmed;
        }
        if (hostnameEnv != null && !hostnameEnv.isBlank()) {
            String sanitized = hostnameEnv.trim().replaceAll("[^A-Za-z0-9._-]", "-");
            String candidate = "worker-" + sanitized;
            return candidate.length() <= MAX_WORKER_ID_LENGTH
                    ? candidate
                    : candidate.substring(0, MAX_WORKER_ID_LENGTH);
        }
        return "worker-local";
    }

    public int getBatchSize() {
        return batchSize;
    }

    public void setBatchSize(int batchSize) {
        this.batchSize = batchSize;
    }

    public Duration getPollInterval() {
        return pollInterval;
    }

    public void setPollInterval(Duration pollInterval) {
        this.pollInterval = pollInterval;
    }

    public Duration getAllowedWindow() {
        return allowedWindow;
    }

    public void setAllowedWindow(Duration allowedWindow) {
        this.allowedWindow = allowedWindow;
    }

    public Duration getRetryMaxWindow() {
        return retryMaxWindow;
    }

    public void setRetryMaxWindow(Duration retryMaxWindow) {
        this.retryMaxWindow = retryMaxWindow;
    }

    public int getMaxAttempts() {
        return maxAttempts;
    }

    public void setMaxAttempts(int maxAttempts) {
        this.maxAttempts = maxAttempts;
    }

    public Duration getHttpConnectTimeout() {
        return httpConnectTimeout;
    }

    public void setHttpConnectTimeout(Duration httpConnectTimeout) {
        this.httpConnectTimeout = httpConnectTimeout;
    }

    public Duration getHttpRequestTimeout() {
        return httpRequestTimeout;
    }

    public void setHttpRequestTimeout(Duration httpRequestTimeout) {
        this.httpRequestTimeout = httpRequestTimeout;
    }

    public Duration getFinalizeMargin() {
        return finalizeMargin;
    }

    public void setFinalizeMargin(Duration finalizeMargin) {
        this.finalizeMargin = finalizeMargin;
    }

    public Duration getLeaseDuration() {
        return leaseDuration;
    }

    public void setLeaseDuration(Duration leaseDuration) {
        this.leaseDuration = leaseDuration;
    }

    public Duration getMinBackoff() {
        return minBackoff;
    }

    public void setMinBackoff(Duration minBackoff) {
        this.minBackoff = minBackoff;
    }

    public Duration getMaxBackoff() {
        return maxBackoff;
    }

    public void setMaxBackoff(Duration maxBackoff) {
        this.maxBackoff = maxBackoff;
    }

    public int getFinalizeMaxRetries() {
        return finalizeMaxRetries;
    }

    public void setFinalizeMaxRetries(int finalizeMaxRetries) {
        this.finalizeMaxRetries = finalizeMaxRetries;
    }

    public Duration getFinalizeRetryDelay() {
        return finalizeRetryDelay;
    }

    public void setFinalizeRetryDelay(Duration finalizeRetryDelay) {
        this.finalizeRetryDelay = finalizeRetryDelay;
    }

    public String getMessageCode() {
        return messageCode;
    }

    public void setMessageCode(String messageCode) {
        this.messageCode = messageCode;
    }
}
