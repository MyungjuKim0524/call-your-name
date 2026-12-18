import { test as base, expect } from "@playwright/test";

/**
 * 모든 테스트가 공유하는 관찰 장치.
 * - pageErrors: 페이지 예외·처리되지 않은 거부·console.error. 각 테스트 끝에 비어 있어야 한다.
 * - requests: 이 테스트에서 페이지가 낸 모든 요청(URL·메서드·본문 유무).
 */
export const test = base.extend({
  pageErrors: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      // 알려진 예외 1건: V2에는 아직 아이콘 자산이 없어 /favicon.ico가 404다(잔여 사항으로 기록, TEST_REPORT).
      // 다른 URL의 404와 모든 스크립트 오류는 그대로 실패로 센다.
      if (new URL(msg.location().url || "about:blank", "http://x").pathname === "/favicon.ico") return;
      errors.push(`console.error: ${msg.text()} (${msg.location().url})`);
    });
    await use(errors);
    expect(errors, "페이지 오류 없음").toEqual([]);
  },
  requests: async ({ page }, use) => {
    const seen = [];
    page.on("request", (req) => {
      seen.push({ url: req.url(), method: req.method(), hasBody: req.postData() !== null });
    });
    await use(seen);
  },
});

export { expect };

export const screen = (page, id) => page.locator(`section[data-screen-id="${id}"]`);

/** 문서 안에서 id가 중복된 값 목록(없으면 빈 배열). */
export const duplicateIds = (page) =>
  page.evaluate(() => {
    const counts = new Map();
    for (const el of document.querySelectorAll("[id]")) {
      counts.set(el.id, (counts.get(el.id) || 0) + 1);
    }
    return [...counts].filter(([, n]) => n > 1).map(([id]) => id);
  });

/** 첫 방문을 끝낸 재방문 상태로 시작(S02)한다. 이름은 심지 않는다. */
export async function startAsReturningVisitor(page) {
  await page.addInitScript(() => {
    localStorage.setItem("gureum_v2_firstVisitDone", "true");
  });
  await page.goto("/");
  await expect(screen(page, "S02")).toBeVisible();
}
