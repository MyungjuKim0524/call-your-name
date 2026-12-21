/**
 * 구름에 기대 서비스 워커 (PRD §5.1, NTF-05, V2-P3-02).
 *
 * - D-025(IndexedDB 미사용) 준수를 위해 서비스 워커는 별도 IndexedDB를 두지 않으며,
 *   서버 페이로드에 이름·고민·감정·편지가 들어와도 무시하고 승인된 고정 문구 목록만 표시한다.
 * - 알림 문구 전체는 QA21 표현 금지 원칙(NFR-10)을 통과해야 한다.
 * - 알림 클릭 시 같은 출처의 상대 경로("./")만 연다(오픈 리다이렉트 방지).
 */
const DEFAULT_TITLE = "구름에 기대";
const DEFAULT_MESSAGE_CODE = "daily.gentle.1";

const APPROVED_NOTIFICATION_MESSAGES = Object.freeze({
  "daily.gentle.1": "오늘 하루 어땠어? 잠깐 쉬어 가도 돼.",
  "daily.gentle.2": "오두막 불 켜 두고 기다리고 있을게. 들르고 싶을 때 와 줘.",
  "daily.gentle.3": "오늘은 어떤 하루였든 그대로 괜찮아. 잠깐 들러 볼래?",
});

function resolveNotificationCopy(rawData) {
  let messageCode = DEFAULT_MESSAGE_CODE;
  if (rawData && typeof rawData === "object" && typeof rawData.messageCode === "string") {
    if (Object.prototype.hasOwnProperty.call(APPROVED_NOTIFICATION_MESSAGES, rawData.messageCode)) {
      messageCode = rawData.messageCode;
    }
  }
  return {
    title: DEFAULT_TITLE,
    body: APPROVED_NOTIFICATION_MESSAGES[messageCode],
  };
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = null;
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = null;
    }
  }
  const { title, body } = resolveNotificationCopy(payload);

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag: "gureum-daily-reminder",
      renotify: false,
      data: { url: "./" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL("./", self.registration.scope).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.registration.scope) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        client.postMessage({ type: "PUSH_SUBSCRIPTION_CHANGED" });
      }
    })
  );
});
