/**
 * 구름에 기대 서비스 워커 스텁 (PRD §5.1).
 * Web Push 알림 수신·표시 로직은 Phase 3(F16)에서 구현한다.
 */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
