/**
 * 알림 구독 전용 HTTP 클라이언트 (V2-P3-02, AGENTS R19, NTF-05).
 *
 * - frontend/src 안에서 유일하게 fetch를 사용하는 모듈이다.
 * - 사용자가 S10에서 명시적으로 알림 조회·등록·변경·해지를 요청할 때만 호출한다.
 * - 사용자 이름·고민·감정·편지·활동 기록은 어떤 요청에도 포함하지 않는다.
 */
import { normalizeApiBase } from "./pushSupport.js";

function toMinimalSubscriptionPayload(subscription, remindTime, timeZone) {
  const json = typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription;
  const endpoint = json && typeof json.endpoint === "string" ? json.endpoint : "";
  const p256dh = json && json.keys && typeof json.keys.p256dh === "string" ? json.keys.p256dh : "";
  const auth = json && json.keys && typeof json.keys.auth === "string" ? json.keys.auth : "";

  const payload = {
    endpoint,
    keys: { p256dh, auth },
    remindTime,
    timeZone,
  };
  if (typeof json.expirationTime === "number" && Number.isFinite(json.expirationTime)) {
    payload.expirationTime = Math.trunc(json.expirationTime);
  }
  return payload;
}

async function parseErrorCode(response) {
  try {
    const body = await response.json();
    if (body && body.error && typeof body.error.code === "string") {
      return body.error.code;
    }
  } catch {
    // 본문 없음 또는 비JSON
  }
  return `HTTP_${response.status}`;
}

export class NotificationApiError extends Error {
  constructor(status, code) {
    super(`Notification API error (${status}: ${code})`);
    this.name = "NotificationApiError";
    this.status = status;
    this.code = code;
  }
}

export function createPushClient({ apiBaseUrl, fetchImpl = null } = {}) {
  const baseUrl = normalizeApiBase(apiBaseUrl);
  const doFetch = fetchImpl || (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);

  const requireReady = () => {
    if (!baseUrl) {
      throw new NotificationApiError(0, "API_UNCONFIGURED");
    }
    if (!doFetch) {
      throw new NotificationApiError(0, "FETCH_UNAVAILABLE");
    }
  };

  return {
    isConfigured: Boolean(baseUrl),

    async getConfig() {
      requireReady();
      const response = await doFetch(`${baseUrl}/api/v1/reminders/config`, {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "omit",
      });
      if (!response.ok) {
        throw new NotificationApiError(response.status, await parseErrorCode(response));
      }
      return response.json();
    },

    async register({ subscription, remindTime, timeZone }) {
      requireReady();
      const payload = toMinimalSubscriptionPayload(subscription, remindTime, timeZone);
      const response = await doFetch(`${baseUrl}/api/v1/reminders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        credentials: "omit",
      });
      if (!response.ok) {
        throw new NotificationApiError(response.status, await parseErrorCode(response));
      }
      return response.json();
    },

    async update({ id, manageToken, remindTime, timeZone }) {
      requireReady();
      const response = await doFetch(`${baseUrl}/api/v1/reminders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${manageToken}`,
        },
        body: JSON.stringify({ remindTime, timeZone }),
        credentials: "omit",
      });
      if (!response.ok) {
        throw new NotificationApiError(response.status, await parseErrorCode(response));
      }
      return response.json();
    },

    async unsubscribe({ id, manageToken }) {
      requireReady();
      const response = await doFetch(`${baseUrl}/api/v1/reminders/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${manageToken}`,
        },
        credentials: "omit",
      });
      if (response.status === 204 || response.ok) {
        return true;
      }
      throw new NotificationApiError(response.status, await parseErrorCode(response));
    },
  };
}
