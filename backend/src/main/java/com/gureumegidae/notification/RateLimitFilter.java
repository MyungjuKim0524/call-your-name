package com.gureumegidae.notification;

import java.io.IOException;
import java.time.Clock;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lightweight zero-dependency IP fixed-window rate limiter for /api/v1/**.
 * Bounded map eviction prevents unbounded memory growth.
 * Client IP addresses are never written to logs (AGENTS R19).
 * Note: single-instance limit; multi-instance deployments require a shared store (V2-P3-04).
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);
    private static final String PROTECTED_PREFIX = "/api/v1/";
    private static final int MAX_TRACKED_KEYS = 4096;
    private static final String RATE_LIMIT_BODY =
            "{\"error\":{\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests\"}}";

    private final int maxRequests;
    private final long windowMillis;
    private final Clock clock;
    private final ConcurrentHashMap<String, WindowBucket> buckets = new ConcurrentHashMap<>();

    @Autowired
    public RateLimitFilter(
            @Value("${app.rate-limit.max-requests:30}") int maxRequests,
            @Value("${app.rate-limit.window-seconds:60}") long windowSeconds) {
        this(maxRequests, windowSeconds, Clock.systemUTC());
    }

    RateLimitFilter(int maxRequests, long windowSeconds, Clock clock) {
        this.maxRequests = Math.max(1, maxRequests);
        this.windowMillis = Math.max(1, windowSeconds) * 1000L;
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (path == null || !path.startsWith(PROTECTED_PREFIX)) {
            return true;
        }
        return HttpMethod.OPTIONS.matches(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        long now = clock.millis();
        if (buckets.size() > MAX_TRACKED_KEYS) {
            evictExpired(now);
        }

        String clientKey = resolveClientKey(request);
        WindowBucket bucket = buckets.compute(clientKey, (key, existing) -> {
            if (existing == null || now - existing.windowStartMillis >= windowMillis) {
                return new WindowBucket(now);
            }
            return existing;
        });

        int count = bucket.counter.incrementAndGet();
        if (count > maxRequests) {
            long remainingMs = Math.max(0L, windowMillis - (now - bucket.windowStartMillis));
            long retryAfterSeconds = Math.max(1L, (remainingMs + 999L) / 1000L);
            log.warn("event=rate_limited retryAfterSeconds={}", retryAfterSeconds);
            response.setStatus(429);
            response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(RATE_LIMIT_BODY);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientKey(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr == null || remoteAddr.isBlank()) ? "unknown" : remoteAddr;
    }

    private void evictExpired(long now) {
        Iterator<Map.Entry<String, WindowBucket>> it = buckets.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, WindowBucket> entry = it.next();
            if (now - entry.getValue().windowStartMillis >= windowMillis) {
                it.remove();
            }
        }
        if (buckets.size() > MAX_TRACKED_KEYS) {
            buckets.clear();
        }
    }

    private static final class WindowBucket {
        final long windowStartMillis;
        final AtomicInteger counter = new AtomicInteger(0);

        WindowBucket(long windowStartMillis) {
            this.windowStartMillis = windowStartMillis;
        }
    }
}
