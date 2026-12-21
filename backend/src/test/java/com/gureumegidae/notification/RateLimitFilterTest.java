package com.gureumegidae.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitFilterTest {

    @Test
    void limitsProtectedApiRequestsAndResetsAfterWindow() throws Exception {
        AtomicReference<Instant> current = new AtomicReference<>(Instant.parse("2026-12-21T12:00:00Z"));
        Clock clock = new Clock() {
            @Override
            public ZoneOffset getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(java.time.ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return current.get();
            }
        };

        RateLimitFilter filter = new RateLimitFilter(2, 60, clock);

        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/reminders");
            req.setRemoteAddr("198.51.100.10");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        // Third request inside window -> 429 with Retry-After
        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/v1/reminders");
        blockedReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());
        assertEquals(429, blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertTrue(blockedRes.getContentAsString().contains("RATE_LIMITED"));

        // Health endpoint and OPTIONS preflight bypass limiter
        MockHttpServletRequest healthReq = new MockHttpServletRequest("GET", "/api/health");
        healthReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse healthRes = new MockHttpServletResponse();
        filter.doFilter(healthReq, healthRes, new MockFilterChain());
        assertEquals(200, healthRes.getStatus());

        MockHttpServletRequest optReq = new MockHttpServletRequest("OPTIONS", "/api/v1/reminders");
        optReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse optRes = new MockHttpServletResponse();
        filter.doFilter(optReq, optRes, new MockFilterChain());
        assertEquals(200, optRes.getStatus());

        // Advance past window -> allowed again
        current.set(current.get().plusSeconds(61));
        MockHttpServletRequest afterReq = new MockHttpServletRequest("POST", "/api/v1/reminders");
        afterReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse afterRes = new MockHttpServletResponse();
        filter.doFilter(afterReq, afterRes, new MockFilterChain());
        assertEquals(200, afterRes.getStatus());
    }
}
