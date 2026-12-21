/**
 * Web Push 지원 조건 탐지 및 플랫폼별 안내 (V2-P0-19 · V2-P3-02, PRD NTF-06).
 *
 * - iOS/iPadOS 16.4+: 홈 화면에 추가된 웹 앱(standalone)에서만 Web Push 지원.
 * - Android Chrome / 데스크톱 Chrome·Firefox·macOS Safari 16.1+: HTTPS에서
 *   ServiceWorker, PushManager, Notification 권한이 모두 있어야 한다.
 * - 미지원·거절·철회·미연결 상태에서도 오류 없이 루틴을 계속 이용할 수 있다.
 */

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export const DEFAULT_REMIND_TIME = "21:00";
export const DEFAULT_TIME_ZONE = "Asia/Seoul";

export const COMMON_TIME_ZONES = Object.freeze([
  "Asia/Seoul",
  "Asia/Tokyo",
  "UTC",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
]);

export function detectIosDevice(nav) {
  if (!nav) return false;
  const ua = typeof nav.userAgent === "string" ? nav.userAgent : "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  const platform = typeof nav.platform === "string" ? nav.platform : "";
  const maxTouchPoints = Number(nav.maxTouchPoints || 0);
  return platform === "MacIntel" && maxTouchPoints > 1;
}

export function detectStandaloneMode(env) {
  if (!env) return false;
  if (env.navigator && env.navigator.standalone === true) return true;
  if (typeof env.matchMedia === "function") {
    try {
      return Boolean(env.matchMedia("(display-mode: standalone)").matches);
    } catch {
      return false;
    }
  }
  return false;
}

export function isValidNotificationApiBase(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password || parsed.hash) return false;
    if (parsed.protocol === "https:") return true;
    if (parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeApiBase(rawUrl) {
  if (!isValidNotificationApiBase(rawUrl)) return null;
  return rawUrl.trim().replace(/\/+$/, "");
}

export function detectPushSupport(env = globalThis) {
  const nav = env && env.navigator ? env.navigator : null;
  const isIos = detectIosDevice(nav);
  const isStandalone = detectStandaloneMode(env);
  const isSecureContext = Boolean(
    env &&
      (env.isSecureContext === true ||
        (env.location &&
          (env.location.protocol === "https:" ||
            LOOPBACK_HOSTS.has(String(env.location.hostname || "").toLowerCase()))))
  );
  const hasServiceWorker = Boolean(nav && "serviceWorker" in nav && nav.serviceWorker);
  const hasPushManager = Boolean(env && "PushManager" in env);
  const hasNotification = Boolean(env && "Notification" in env && env.Notification);
  const permission = hasNotification && typeof env.Notification.permission === "string"
    ? env.Notification.permission
    : "unsupported";

  if (!isSecureContext) {
    return {
      status: "insecure-context",
      canSubscribe: false,
      isIos,
      isStandalone,
      permission,
      title: "보안 연결(HTTPS)이 필요해요",
      guidance:
        "알림을 받으려면 보안 연결(HTTPS)로 접속해야 해요. 알림을 켜지 않아도 오두막 루틴은 그대로 이용할 수 있어요.",
    };
  }

  // iOS/iPadOS 홈 화면 미추가 상태는 브라우저에 PushManager가 없더라도 전용 안내를 우선 노출한다.
  if (isIos && !isStandalone) {
    return {
      status: "ios-needs-homescreen",
      canSubscribe: false,
      isIos,
      isStandalone,
      permission,
      title: "홈 화면에 추가하면 알림을 쓸 수 있어요",
      guidance:
        "iOS·iPadOS(16.4 이상)에서는 Safari의 공유 버튼에서 '홈 화면에 추가'를 누른 뒤, 홈 화면 아이콘으로 열어 알림을 켤 수 있어요. 추가하지 않아도 오두막 루틴은 그대로 이용할 수 있어요.",
    };
  }

  if (!hasServiceWorker || !hasPushManager || !hasNotification) {
    return {
      status: "unsupported",
      canSubscribe: false,
      isIos,
      isStandalone,
      permission,
      title: "이 브라우저에서는 알림을 지원하지 않아요",
      guidance:
        "현재 브라우저 환경에서는 웹 알림 기능을 쓸 수 없어요. Chrome, Firefox, macOS Safari(16.1 이상) 등 지원 브라우저에서 켤 수 있고, 알림 없이도 오두막 루틴은 그대로 이용할 수 있어요.",
    };
  }

  if (permission === "denied") {
    return {
      status: "denied",
      canSubscribe: false,
      isIos,
      isStandalone,
      permission,
      title: "알림 권한이 꺼져 있어요",
      guidance:
        "브라우저나 기기 설정에서 이 사이트의 알림 권한을 다시 허용하면 켤 수 있어요. 알림이 꺼져 있어도 오두막 루틴은 그대로 이용할 수 있어요.",
    };
  }

  return {
    status: "ready",
    canSubscribe: true,
    isIos,
    isStandalone,
    permission,
    title: "매일 응원 알림을 받을 수 있어요",
    guidance:
      "원하는 시각을 고르면 하루에 한 번 짧은 응원 알림을 보내 드려요. 이름·고민·감정·편지 내용은 서버로 보내지 않고, 알림 없이도 오두막 루틴은 그대로 이용할 수 있어요.",
  };
}

export function detectLocalTimeZone(env = globalThis) {
  try {
    const intl = env && env.Intl ? env.Intl : globalThis.Intl;
    if (intl && typeof intl.DateTimeFormat === "function") {
      const tz = intl.DateTimeFormat().resolvedOptions().timeZone;
      if (typeof tz === "string" && tz.length > 0 && tz.length <= 64) {
        return tz;
      }
    }
  } catch {
    // 기본값으로 폴백
  }
  return DEFAULT_TIME_ZONE;
}

export function buildTimeZoneOptions(detectedTimeZone) {
  const seen = new Set();
  const list = [];
  if (typeof detectedTimeZone === "string" && detectedTimeZone.trim()) {
    seen.add(detectedTimeZone);
    list.push(detectedTimeZone);
  }
  for (const tz of COMMON_TIME_ZONES) {
    if (!seen.has(tz)) {
      seen.add(tz);
      list.push(tz);
    }
  }
  return list;
}

export function urlBase64ToUint8Array(base64Url) {
  if (typeof base64Url !== "string" || !base64Url.trim()) {
    throw new Error("VAPID public key is empty");
  }
  const padded = base64Url.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (padded.length % 4)) % 4);
  const raw = atob(padded + padding);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function isValidRemindTime(value) {
  return typeof value === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}
