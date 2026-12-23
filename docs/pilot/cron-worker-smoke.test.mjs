import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import worker, { runScheduledTrigger, validateTriggerConfig } from "./cloudflare-cron-worker.mjs";

function createMemoryLogger() {
  const entries = [];
  const push = (level) => (msg) => entries.push({ level, msg: String(msg) });
  return {
    entries,
    log: push("log"),
    warn: push("warn"),
    error: push("error"),
    allText() {
      return entries.map((e) => e.msg).join("\n");
    },
  };
}

function startMockServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test("fail-closed when TARGET_URL or CRON_TRIGGER_TOKEN is missing", async () => {
  const logger = createMemoryLogger();
  let called = 0;
  const result = await runScheduledTrigger(
    { scheduledTime: Date.parse("2026-12-23T12:00:00Z") },
    { TARGET_URL: "", CRON_TRIGGER_TOKEN: "" },
    {
      logger,
      fetchImpl: async () => {
        called += 1;
        throw new Error("should not call");
      },
    }
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "MISSING_CONFIG");
  assert.equal(called, 0);
});

test("rejects non-HTTPS targets unless local loopback flag is explicitly enabled", () => {
  assert.equal(
    validateTriggerConfig({
      TARGET_URL: "http://example.com",
      CRON_TRIGGER_TOKEN: "synthetic-token",
    }).ok,
    false
  );
  assert.equal(
    validateTriggerConfig({
      TARGET_URL: "http://127.0.0.1:8080",
      CRON_TRIGGER_TOKEN: "synthetic-token",
    }).ok,
    false
  );
  assert.equal(
    validateTriggerConfig({
      TARGET_URL: "http://127.0.0.1:8080",
      CRON_TRIGGER_TOKEN: "synthetic-token",
      ALLOW_INSECURE_LOCAL: "true",
    }).ok,
    true
  );
  assert.equal(
    validateTriggerConfig({
      TARGET_URL: "https://example.com?token=leak",
      CRON_TRIGGER_TOKEN: "synthetic-token",
    }).ok,
    false
  );
  assert.equal(
    validateTriggerConfig({
      TARGET_URL: "https://user:pass@example.com",
      CRON_TRIGGER_TOKEN: "synthetic-token",
    }).ok,
    false
  );
});

test("public fetch handler returns 404 (schedule-only worker)", async () => {
  const response = await worker.fetch();
  assert.equal(response.status, 404);
});

test("local smoke: sends authenticated POST with empty body and logs no secrets", async () => {
  const canaryToken = "CANARY_CRON_SECRET_TOKEN_XYZ_987";
  const received = [];
  const mock = await startMockServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      received.push({
        method: req.method,
        url: req.url,
        auth: req.headers.authorization,
        scheduled: req.headers["x-cron-scheduled-time"],
        body,
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", enqueuedProcessed: 1, dispatchedClaimed: 1 }));
    });
  });

  try {
    const logger = createMemoryLogger();
    const res = await runScheduledTrigger(
      { scheduledTime: Date.parse("2026-12-23T12:01:15Z") },
      {
        TARGET_URL: mock.url,
        CRON_TRIGGER_TOKEN: canaryToken,
        ALLOW_INSECURE_LOCAL: "true",
      },
      { logger }
    );

    assert.equal(res.ok, true);
    assert.equal(res.status, 200);
    assert.equal(res.outcome, "ok");
    assert.equal(received.length, 1);
    assert.equal(received[0].method, "POST");
    assert.equal(received[0].url, "/internal/dispatch/run");
    assert.equal(received[0].auth, `Bearer ${canaryToken}`);
    assert.equal(received[0].scheduled, "2026-12-23T12:01Z");
    assert.equal(received[0].body, "{}");

    const logs = logger.allText();
    assert.equal(logs.includes(canaryToken), false);
    assert.equal(logs.includes("127.0.0.1"), false);
  } finally {
    await mock.close();
  }
});

test("handles 401 auth failure, 409 in-flight skip, and 503 upstream failure", async () => {
  const canaryToken = "CANARY_SECRET_ABC_123";
  let nextStatus = 401;
  const mock = await startMockServer((_req, res) => {
    res.writeHead(nextStatus, { "Content-Type": "application/json" });
    res.end("{}");
  });

  try {
    const logger = createMemoryLogger();
    const env = {
      TARGET_URL: mock.url,
      CRON_TRIGGER_TOKEN: canaryToken,
      ALLOW_INSECURE_LOCAL: "true",
    };

    nextStatus = 401;
    const authRes = await runScheduledTrigger({ scheduledTime: Date.now() }, env, { logger });
    assert.equal(authRes.ok, false);
    assert.equal(authRes.outcome, "auth_failed");

    nextStatus = 409;
    const skipRes = await runScheduledTrigger({ scheduledTime: Date.now() }, env, { logger });
    assert.equal(skipRes.ok, true);
    assert.equal(skipRes.outcome, "skipped_in_flight");

    nextStatus = 503;
    const errRes = await runScheduledTrigger({ scheduledTime: Date.now() }, env, { logger });
    assert.equal(errRes.ok, false);
    assert.equal(errRes.outcome, "upstream_error");

    assert.equal(logger.allText().includes(canaryToken), false);
  } finally {
    await mock.close();
  }
});

test("times out slow cold-start response cleanly without leaking URL or token", async () => {
  const canaryToken = "CANARY_TIMEOUT_TOKEN_456";
  const mock = await startMockServer((_req, res) => {
    setTimeout(() => {
      if (!res.writableEnded) {
        res.writeHead(200);
        res.end("{}");
      }
    }, 500);
  });

  try {
    const logger = createMemoryLogger();
    const res = await runScheduledTrigger(
      { scheduledTime: Date.now() },
      {
        TARGET_URL: mock.url,
        CRON_TRIGGER_TOKEN: canaryToken,
        ALLOW_INSECURE_LOCAL: "true",
        TRIGGER_TIMEOUT_MS: "120",
      },
      { logger }
    );

    assert.equal(res.ok, false);
    assert.equal(res.reason, "TIMEOUT");
    assert.equal(logger.allText().includes(canaryToken), false);
    assert.equal(logger.allText().includes("127.0.0.1"), false);
  } finally {
    await mock.close();
  }
});
