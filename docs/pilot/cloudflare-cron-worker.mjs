/**
 * V2-P3-04 파일럿용 Cloudflare Workers Free Cron 트리거 템플릿.
 *
 * - 의존성 0개, Cloudflare Workers 표준 ES Module 규격.
 * - 구독 정보·사용자 이름·마음 데이터를 절대 보관하거나 전달하지 않는다(AGENTS R19).
 * - TARGET_URL(비비밀)과 CRON_TRIGGER_TOKEN(Worker Secret)이 모두 설정되지 않으면 fail-closed로 중단한다.
 * - 로그에는 집계 메타데이터(event, status, durationMs, scheduledMinute)만 남기고 토큰·URL 원문은 남기지 않는다.
 *
 * 주의: 실제 배포·트리거 활성화는 사용자 승인 후 수행한다.
 */

const DEFAULT_TIMEOUT_MS = 25000;
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const DISPATCH_PATH = "/internal/dispatch/run";

export function validateTriggerConfig(env = {}) {
  const rawUrl = typeof env.TARGET_URL === "string" ? env.TARGET_URL.trim() : "";
  const rawToken = typeof env.CRON_TRIGGER_TOKEN === "string" ? env.CRON_TRIGGER_TOKEN.trim() : "";
  const allowInsecureLocal = env.ALLOW_INSECURE_LOCAL === "true";

  if (!rawUrl || !rawToken) {
    return { ok: false, reason: "MISSING_CONFIG" };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "INVALID_URL" };
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    return { ok: false, reason: "UNSAFE_URL_PARTS" };
  }

  const isHttps = parsed.protocol === "https:";
  const isLocalHttp =
    allowInsecureLocal &&
    parsed.protocol === "http:" &&
    LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());

  if (!isHttps && !isLocalHttp) {
    return { ok: false, reason: "HTTPS_REQUIRED" };
  }

  const parsedTimeout = Number.parseInt(String(env.TRIGGER_TIMEOUT_MS ?? ""), 10);
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 100 && parsedTimeout <= 60000
      ? parsedTimeout
      : DEFAULT_TIMEOUT_MS;

  return {
    ok: true,
    endpointUrl: `${parsed.origin}${DISPATCH_PATH}`,
    token: rawToken,
    timeoutMs,
  };
}

function formatScheduledMinute(scheduledTimeMs) {
  const date = new Date(Number.isFinite(scheduledTimeMs) ? scheduledTimeMs : Date.now());
  return date.toISOString().slice(0, 16) + "Z";
}

export async function runScheduledTrigger(event, env, deps = {}) {
  const logger = deps.logger || console;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const nowMs = deps.nowMs || (() => Date.now());
  const scheduledMinute = formatScheduledMinute(event && event.scheduledTime);

  const config = validateTriggerConfig(env);
  if (!config.ok) {
    logger.warn(
      JSON.stringify({
        event: "cron_trigger_skipped",
        reason: config.reason,
        scheduledMinute,
      })
    );
    return { ok: false, status: 0, reason: config.reason, durationMs: 0, scheduledMinute };
  }

  if (typeof fetchImpl !== "function") {
    logger.error(
      JSON.stringify({
        event: "cron_trigger_error",
        reason: "FETCH_UNAVAILABLE",
        scheduledMinute,
      })
    );
    return { ok: false, status: 0, reason: "FETCH_UNAVAILABLE", durationMs: 0, scheduledMinute };
  }

  const startMs = nowMs();
  const signal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(config.timeoutMs)
      : undefined;

  try {
    const response = await fetchImpl(config.endpointUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Cron-Scheduled-Time": scheduledMinute,
      },
      body: "{}",
      redirect: "manual",
      signal,
    });

    const durationMs = Math.max(0, nowMs() - startMs);
    const status = response.status;

    let outcome = "error";
    let ok = false;
    if (status >= 200 && status < 300) {
      outcome = "ok";
      ok = true;
    } else if (status === 409) {
      outcome = "skipped_in_flight";
      ok = true;
    } else if (status === 401 || status === 403) {
      outcome = "auth_failed";
    } else if (status >= 500) {
      outcome = "upstream_error";
    } else if (status >= 300 && status < 400) {
      outcome = "redirect_blocked";
    }

    const record = {
      event: "cron_trigger_result",
      outcome,
      status,
      durationMs,
      scheduledMinute,
    };

    if (ok) {
      logger.log(JSON.stringify(record));
    } else {
      logger.warn(JSON.stringify(record));
    }

    return { ok, status, outcome, durationMs, scheduledMinute };
  } catch (err) {
    const durationMs = Math.max(0, nowMs() - startMs);
    const errName = err && typeof err.name === "string" ? err.name : "Error";
    const reason =
      errName === "TimeoutError" || errName === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";

    // raw err.message에는 URL 등이 포함될 수 있으므로 남기지 않는다(R19, QA11).
    logger.error(
      JSON.stringify({
        event: "cron_trigger_error",
        reason,
        errorType: errName,
        durationMs,
        scheduledMinute,
      })
    );

    return { ok: false, status: 0, reason, durationMs, scheduledMinute };
  }
}

export default {
  async scheduled(event, env, ctx) {
    const task = runScheduledTrigger(event, env);
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(task);
    } else {
      await task;
    }
  },

  async fetch() {
    // 공개 HTTP 진입점은 열지 않는다(스케줄 전용 Worker).
    return new Response("Not Found", { status: 404 });
  },
};
