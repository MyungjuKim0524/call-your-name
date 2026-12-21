// V2-P3-02: QA09·QA11 알림 설정 화면(S10) 지원 조건 안내·구독/변경/만료/해지·폭/글자 크기/터치 영역 검증
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

async function openSettingsFromS02(page) {
  await page.locator("#settings-nav-btn").click();
  await expect(screen(page, "S10")).toBeVisible();
}

async function assertRoutineStillWorks(page) {
  await page.locator('[data-action="go-home"]').click();
  await expect(screen(page, "S02")).toBeVisible();
  await page.locator('[data-action="start-routine"]').click();
  await expect(screen(page, "S03")).toBeVisible();
  await page.locator('[data-choice-id="hard-to-say"]').click();
  await expect(screen(page, "S07")).toHaveAttribute("data-mode", "quick-30s");
  await page.locator('[data-action="farewell"]').click();
  await page.locator('[data-action="finish-routine"]').click();
  await expect(screen(page, "S02")).toBeVisible();
}

test.describe("V2-P3-02 QA09·QA11 알림 설정 안내 및 루틴 이용 경로", () => {
  test("기본 미연결 상태에서 S10은 안내만 표시하고 외부/POST 요청 없이 루틴이 동작한다", async ({
    page,
    requests,
    pageErrors,
  }) => {
    await startAsReturningVisitor(page);
    await openSettingsFromS02(page);

    const notifySection = page.locator('[data-role="notification-section"]');
    await expect(notifySection).toBeVisible();
    await expect(notifySection).toContainText("매일 응원 알림");
    await expect(notifySection).toContainText("오두막 루틴");
    await expect(page.locator('[data-action="enable-notification"]')).toBeHidden();

    // L10: 개발 표기 미노출
    const s10Text = await screen(page, "S10").innerText();
    expect(/(S10|V2-P3|Phase\s*3|NTF-)/.test(s10Text)).toBe(false);

    await assertRoutineStillWorks(page);

    const origin = new URL(page.url()).origin;
    expect(requests.filter((r) => !r.url.startsWith(origin))).toEqual([]);
    expect(requests.filter((r) => r.method !== "GET" || r.hasBody)).toEqual([]);
  });

  test("iOS 홈 화면 미추가 환경에서는 추가 안내를 표시하고 루틴을 그대로 이용할 수 있다", async ({
    page,
    pageErrors,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "userAgent", {
        get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
      });
      Object.defineProperty(navigator, "standalone", { get: () => false });
    });

    await startAsReturningVisitor(page);
    await openSettingsFromS02(page);

    const section = page.locator('[data-role="notification-section"]');
    await expect(section).toHaveAttribute("data-push-status", "ios-needs-homescreen");
    await expect(section).toContainText("홈 화면에 추가");
    await expect(page.locator('[data-action="enable-notification"]')).toBeHidden();
    await assertRoutineStillWorks(page);
  });

  test("권한 거절·철회 상태에서는 설정 안내를 표시하고 루틴을 그대로 이용할 수 있다", async ({
    page,
    pageErrors,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "Notification", {
        configurable: true,
        value: { permission: "denied", requestPermission: async () => "denied" },
      });
      if (!("PushManager" in window)) {
        Object.defineProperty(window, "PushManager", { configurable: true, value: function () {} });
      }
    });

    await startAsReturningVisitor(page);
    await openSettingsFromS02(page);

    const section = page.locator('[data-role="notification-section"]');
    await expect(section).toHaveAttribute("data-push-status", "denied");
    await expect(section).toContainText("알림 권한이 꺼져 있어요");
    await expect(page.locator('[data-action="enable-notification"]')).toBeHidden();
    await assertRoutineStillWorks(page);
  });

  test("지원하지 않는 브라우저에서는 미지원 안내를 표시하고 루틴을 그대로 이용할 수 있다", async ({
    page,
    pageErrors,
  }) => {
    await page.addInitScript(() => {
      try {
        delete window.PushManager;
      } catch {
        Object.defineProperty(window, "PushManager", { configurable: true, value: undefined });
      }
      // "PushManager" in window가 false가 되도록 삭제 실패 시 무시, 확실히 하기 위해 Notification 제거
      Object.defineProperty(window, "Notification", { configurable: true, value: undefined });
    });

    await startAsReturningVisitor(page);
    await openSettingsFromS02(page);

    const section = page.locator('[data-role="notification-section"]');
    await expect(section).toHaveAttribute("data-push-status", "unsupported");
    await expect(section).toContainText("지원하지 않아요");
    await assertRoutineStillWorks(page);
  });

  for (const vp of [
    { width: 320, height: 568 },
    { width: 360, height: 740 },
    { width: 390, height: 844 },
  ]) {
    test(`${vp.width}px에서 S10 알림 설정이 가로 넘침 없고 모든 버튼·입력이 44×44px 이상이다`, async ({
      page,
      pageErrors,
    }) => {
      await page.setViewportSize(vp);
      await startAsReturningVisitor(page);
      await openSettingsFromS02(page);

      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw).toBeLessThanOrEqual(vp.width);

      const controls = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll("button, input, select")) {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || el.hidden) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          out.push({ tag: el.tagName, width: r.width, height: r.height });
        }
        return out;
      });
      for (const c of controls) {
        expect(c.width, `${c.tag} 폭`).toBeGreaterThanOrEqual(43.5);
        expect(c.height, `${c.tag} 높이`).toBeGreaterThanOrEqual(43.5);
      }
    });
  }
});
