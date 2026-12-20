// V2-P2-02: QA14(다음 날 답장·시계 조작·무만료·역행)·QA07(우편함·[해냈어]·전체 삭제, 메모리 범위)
// 및 S02 '새 답장 N' 배지 가시 상태 글자 크기/비겹침 검증.
// 주의: D-025(V2-P0-15) 기기 저장 6종만 localStorage에 영속하며 S10 전체 삭제로 모두 지운다.
import { test, expect, screen } from "./fixtures.mjs";

const DONE_KEY = "gureum_v2_firstVisitDone";

async function completeFullRoutineWithStep(page) {
  await page.locator('[data-action="start-routine"]').click();
  await expect(screen(page, "S03")).toBeVisible();
  await page.locator('[data-situation-id="scene.career.myPath"]').click();
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-choice-id="pick-emo.makmak"]').click();
  await expect(screen(page, "S05")).toBeVisible();
  await page.locator('[data-action="next"]').click();
  await expect(screen(page, "S06")).toBeVisible();
  await page.locator('[data-step-id="step.writeOne"]').click();
  await page.locator('[data-action="step-now"]').click();
  await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
  await page.locator('[data-action="letter-next"]').click();
  await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
  await page.locator('[data-action="farewell"]').click();
  await expect(screen(page, "S07")).toHaveAttribute("data-phase", "farewell");
  await page.locator('[data-action="finish-routine"]').click();
  await expect(screen(page, "S02")).toBeVisible();
}

test.describe("V2-P2-02 QA14·QA07 다음 날 답장·우편함·배지(메모리 전용)", () => {
  test("당일 대기 → 다음 날(T+1) 배지 표시·열람 → 장기(T+30) 무만료 → 시계 역행 무오류 → [해냈어] → 전체 삭제", async ({
    page,
    requests,
    pageErrors,
  }) => {
    await page.clock.install({ time: new Date("2026-12-21T12:00:00") });
    await page.addInitScript(() => {
      localStorage.setItem("gureum_v2_firstVisitDone", "true");
      localStorage.setItem("call_your_name_guestbook_v1", "keep-v1");
    });
    await page.goto("/");
    await expect(screen(page, "S02")).toBeVisible();

    // 1. 당일 루틴 완료 → 우편함 배지 숨김, S08에 대기 상태
    await completeFullRoutineWithStep(page);
    await expect(page.locator('[data-role="mailbox-badge"]')).toBeHidden();

    await page.locator('[data-action="menu-mailbox"]').click();
    await expect(screen(page, "S08")).toBeVisible();
    await expect(page.locator('[data-role="reply-status"]')).toContainText("2026-12-22 도착 예정");
    // D-025·LTR-07·08: 안내 문구는 기기 내 보관·서버 미전송·설정 삭제를 알리고 구 '이번 방문 동안' 문구는 없다 (R32 1차 발견 1)
    const mailboxNotice = page.locator('[data-role="mailbox-notice"]');
    await expect(mailboxNotice).toContainText("이 기기에만 보관");
    await expect(mailboxNotice).toContainText("서버로 보내지 않");
    await expect(mailboxNotice).toContainText("설정에서");
    await expect(mailboxNotice).not.toContainText("이번 방문 동안");
    await expect(mailboxNotice).not.toContainText("준비하고 있어요");
    await page.locator('[data-action="go-home"]').click();

    // 2. 기기 시계를 다음 날(T+1)로 이동 → S02 진입 시 '새 답장 1' 배지 노출 + 14px·벽 영역 안 확인
    await page.clock.setFixedTime(new Date("2026-12-22T09:00:00"));
    await page.locator('[data-action="menu-stories"]').click();
    await expect(screen(page, "S11")).toBeVisible();
    await page.locator('[data-action="go-home"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    const badge = page.locator('[data-role="mailbox-badge"]');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText("새 답장 1");
    const badgeFontSize = await badge.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(badgeFontSize, "새 답장 배지 글자 크기 >= 14px").toBeGreaterThanOrEqual(14);

    // 3. 시계를 한 달 뒤(T+30)로 이동해도 미열람 답장은 사라지지 않는다
    await page.clock.setFixedTime(new Date("2027-01-20T09:00:00"));
    await page.locator('[data-action="menu-mailbox"]').click();
    await expect(screen(page, "S08")).toBeVisible();
    await expect(page.locator('[data-role="reply-status"]')).toHaveText("새 답장 도착");

    // 4. 도착 답장 열기 → 배지 해소, 완료율 미표시
    await page.locator('[data-action="open-reply"]').click();
    await expect(page.locator('[data-role="reply-status"]')).toHaveText("답장 읽음");
    await expect(page.locator('[data-role="mailbox-reaction"]')).toBeVisible();
    expect(await screen(page, "S08").innerText()).not.toContain("완료율");

    // 5. [해냈어] 버튼 클릭 → 친구 반응 및 날짜 기록 표시
    await page.locator('[data-action="mark-step-done"]').click();
    await expect(page.locator('[data-role="step-done-label"]')).toContainText("해냈어 · 2027-01-20");

    // 6. 시계를 과거(T-2일)로 되돌려도 오류 없이 동작
    await page.clock.setFixedTime(new Date("2026-12-19T09:00:00"));
    await page.locator('[data-action="go-home"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(badge).toBeHidden();

    // 7. V2-P0-15 승인 키 4종(이름 미기억·모션 미변경) + 보존 대상 v1 키만 존재
    const keys = await page.evaluate(() => Object.keys(localStorage).sort());
    expect(keys).toEqual([
      "call_your_name_guestbook_v1",
      "gureum_v2_activity",
      DONE_KEY,
      "gureum_v2_letters",
      "gureum_v2_replies",
    ]);

    // 7-1. 새로고침(page.reload) 후에도 편지·답장 열람 상태·[해냈어] 기록 유지 (QA07·QA14 영속 검증)
    await page.reload();
    await expect(screen(page, "S02")).toBeVisible();
    await page.locator('[data-action="menu-mailbox"]').click();
    await expect(screen(page, "S08")).toBeVisible();
    await expect(page.locator('[data-role="step-done-label"]')).toContainText("해냈어 · 2027-01-20");

    // 8. S10 전체 삭제: 취소 시 보존, 확정 시 v1 키만 보존하고 gureum_v2_* 전체 삭제
    await page.locator('[data-action="go-home"]').click();
    await page.locator("#settings-nav-btn").click();
    // 모션 줄임을 켜 두고(OS 기본값은 보통) 삭제 직후 즉시 초기화되는지 본다 (R32 1차 발견 2)
    const motionBtn = page.locator("#motion-toggle-btn");
    await expect(motionBtn).toHaveAttribute("aria-pressed", "false");
    await motionBtn.click();
    await expect(motionBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");
    expect(await page.evaluate(() => Object.keys(localStorage).includes("gureum_v2_prefs"))).toBe(true);
    await page.locator('[data-action="clear-device-data"]').click();
    await expect(page.locator('[data-role="delete-confirm"]')).toBeVisible();
    await page.locator('[data-action="cancel-clear-device-data"]').click();
    await expect(screen(page, "S10")).toBeVisible();
    expect(await page.evaluate(() => Object.keys(localStorage).includes("gureum_v2_letters"))).toBe(true);

    await page.locator('[data-action="clear-device-data"]').click();
    await page.locator('[data-action="confirm-clear-device-data"]').click();
    await expect(screen(page, "S01")).toBeVisible();
    const keysAfterClear = await page.evaluate(() => Object.keys(localStorage).sort());
    expect(keysAfterClear).toEqual(["call_your_name_guestbook_v1"]);
    // 새로고침 전 즉시: 전역 바 모션 버튼·data-reduced-motion이 OS 기본값(보통)으로 되돌아간다
    await expect(motionBtn).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "false");
    await expect(page.locator("#sound-toggle-btn")).toHaveAttribute("aria-pressed", "false");

    // 외부 요청 0건 확인
    const origin = new URL(page.url()).origin;
    expect(requests.filter((r) => !r.url.startsWith(origin))).toEqual([]);
    expect(requests.filter((r) => r.method !== "GET" || r.hasBody)).toEqual([]);
  });

  for (const vp of [
    { width: 320, height: 568 },
    { width: 360, height: 740 },
    { width: 390, height: 844 },
  ]) {
    test(`${vp.width}px에서 S02 '새 답장 1' 배지와 S08(편지+도착 답장)이 넘침·잘림·44px 위반이 없다`, async ({
      page,
      pageErrors,
    }) => {
      await page.setViewportSize(vp);
      await page.clock.install({ time: new Date("2026-12-21T12:00:00") });
      await page.addInitScript(() => localStorage.setItem("gureum_v2_firstVisitDone", "true"));
      await page.goto("/");
      await completeFullRoutineWithStep(page);

      // T+1로 이동해 배지가 보이는 상태로 S02 재진입
      await page.clock.setFixedTime(new Date("2026-12-22T10:00:00"));
      await page.locator('[data-action="menu-stories"]').click();
      await page.locator('[data-action="go-home"]').click();
      const badge = page.locator('[data-role="mailbox-badge"]');
      await expect(badge).toBeVisible();

      const badgeCheck = await page.evaluate(() => {
        const wall = document.querySelector(".cabin-wall").getBoundingClientRect();
        const b = document.querySelector('[data-role="mailbox-badge"]').getBoundingClientRect();
        return {
          sw: document.documentElement.scrollWidth,
          insideWall: b.left >= wall.left - 1 && b.right <= wall.right + 1 && b.top >= wall.top - 1,
          fontSize: parseFloat(getComputedStyle(document.querySelector('[data-role="mailbox-badge"]')).fontSize),
        };
      });
      expect(badgeCheck.sw).toBeLessThanOrEqual(vp.width);
      expect(badgeCheck.insideWall, `${vp.width}px 배지가 벽 영역 안`).toBe(true);
      expect(badgeCheck.fontSize).toBeGreaterThanOrEqual(14);

      // S08 편지+도착 답장 화면 폭·터치 영역 44px 확인
      await page.locator('[data-action="menu-mailbox"]').click();
      await expect(screen(page, "S08")).toBeVisible();
      const s08Check = await page.evaluate(() => {
        const btns = [...document.querySelectorAll("button")]
          .filter((el) => !el.hidden && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden")
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { text: (el.textContent || "").trim(), w: r.width, h: r.height };
          })
          .filter((b) => b.w > 0 || b.h > 0);
        return { sw: document.documentElement.scrollWidth, btns };
      });
      expect(s08Check.sw).toBeLessThanOrEqual(vp.width);
      for (const b of s08Check.btns) {
        expect(b.w, `${vp.width}px S08 '${b.text}' 폭`).toBeGreaterThanOrEqual(43.5);
        expect(b.h, `${vp.width}px S08 '${b.text}' 높이`).toBeGreaterThanOrEqual(43.5);
      }
    });
  }
});
