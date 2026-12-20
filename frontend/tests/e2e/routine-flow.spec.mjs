// V2-P2-01 · D-024: 1차 확정 루틴 콘텐츠(6축×12장면, 별둥·버몽·잎콩, 도움받을 곳 S09-B) 흐름 E2E (QA02·QA03·QA04·QA08)
// 주의: 공식 점검선 1(D-014) 최종 판정은 별도 R32 독립 검수 PASS 후 확정한다.
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

const NAME_KEY = "gureum_v2_userName";
const DONE_KEY = "gureum_v2_firstVisitDone";

const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage).sort());

async function measureVisibleButtons(page) {
  return page.evaluate(() => {
    const out = [];
    for (const btn of document.querySelectorAll("button")) {
      const cs = getComputedStyle(btn);
      if (cs.display === "none" || cs.visibility === "hidden" || btn.hidden) continue;
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      out.push({
        label: (btn.textContent || "").trim(),
        width: rect.width,
        height: rect.height,
      });
    }
    return out;
  });
}

async function enterRoutineFromS02(page) {
  await page.locator('[data-action="start-routine"]').click();
  await expect(screen(page, "S03")).toBeVisible();
}

async function walkToS04EmotionSelect(page) {
  await page.locator('[data-situation-id="scene.career.myPath"]').click();
  await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "line-1");
  await page.locator('[data-action="next"]').click();
  await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "line-2");
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-action="next"]').click();
  await page.locator('[data-action="next"]').click();
  await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "emotion-choice");
}

test.describe("V2-P2-01 QA02 루틴 0~5단계·분기·30초 모드·스킵·중단", () => {
  test("S01 정상 진입점에서 이름 입력 후 0→1→2→3→4→5 완주하고 S02로 복귀한다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("지민");
    await page.locator('[data-action="next-step"]').click();
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");
    await page.locator('[data-action="start-first-routine"]').click();

    await expect(screen(page, "S03")).toBeVisible();
    await expect(page.locator('[data-role="topic-group"]')).toContainText("이야기 주제 고르기");
    await expect(page.locator('[data-role="special-group"]')).toContainText("지금 이야기하기 어렵다면");
    await expect(page.locator('[data-role="text"]')).toContainText("지민");
    await expect(page.locator('[data-axis-id]')).toHaveCount(6);
    await expect(page.locator('[data-choice-id="crisis-support"]')).toHaveText("요즘 사라지고 싶다는 생각이 들어");

    await walkToS04EmotionSelect(page);
    await page.locator('[data-choice-id="pick-emo.makmak"]').click();

    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "routine");
    await expect(screen(page, "S05")).toHaveAttribute("data-recommended-relief-id", "breathe");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("별둥");
    await page.locator('[data-action="next"]').click();

    await expect(screen(page, "S06")).toHaveAttribute("data-intensity", "suggest");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("잎콩");
    await page.locator('[data-step-id="step.writeOne"]').click();
    await page.locator('[data-action="step-now"]').click();

    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await expect(page.locator(".character-stage--close-trio")).toBeVisible();
    await expect(page.locator('[data-role="stage"] .character-card')).toHaveCount(3);
    for (const charId of ["banjjak", "pogeun", "todak"]) {
      await expect(page.locator(`[data-role="stage"] [data-character-id="${charId}"]`)).toHaveAttribute(
        "data-pose",
        "comfort"
      );
    }
    await expect(page.locator('[data-role="letter-body"]')).toContainText("지민");
    await expect(page.locator('[data-role="letter-body"] .letter-paragraph')).toHaveCount(3);
    await expect(page.locator('[data-role="step-note"]')).toHaveCount(0);

    await page.locator('[data-action="letter-next"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await expect(page.locator(".character-stage--close-trio")).toBeVisible();
    await expect(page.locator('[data-role="step-note"]')).toBeVisible();
    await expect(page.locator('[data-role="reply-notice"]')).toBeVisible();

    await page.locator('[data-action="farewell"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "farewell");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("잎콩");
    await expect(page.locator('.character-card--deliver')).toBeVisible();
    await expect(page.locator('.delivery-letter-badge')).toBeVisible();
    await page.locator('[data-action="finish-routine"]').click();

    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator(".status-banner")).toHaveAttribute("data-exit-reason", "complete");
  });

  test("S02 기본 호칭 '친구'로 30초 모드·그냥 쉬러 왔어·스킵·중단이 동작한다", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    await expect(page.locator('[data-role="greeting"]')).toHaveText("친구, 오늘도 오두막에 들러 줘서 반가워.");

    // 30초 모드: S03 → S07(quick-30s) → 배웅 → S02
    await enterRoutineFromS02(page);
    await page.locator('[data-choice-id="hard-to-say"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-mode", "quick-30s");
    await expect(page.locator('[data-role="letter-body"]')).toContainText("친구");
    await page.locator('[data-action="farewell"]').click();
    await page.locator('[data-action="finish-routine"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    // 그냥 쉬러 왔어: S03 → S05(relief) → S02 (S06으로 가지 않음)
    await enterRoutineFromS02(page);
    await page.locator('[data-choice-id="relief-only"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "relief");
    await page.locator('[data-action="back-home"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    // 3·4단계 건너뛰기: S03 → S04(skip 2회) → S05(skip) → S06(skip) → S07(skip) → S02
    await enterRoutineFromS02(page);
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "emotion-choice");
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "routine");
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator(".status-banner")).toHaveAttribute("data-exit-reason", "skip");

    // 각 단계 중단(버튼·Escape) → S02
    await enterRoutineFromS02(page);
    await page.locator('[data-action="abort"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    await enterRoutineFromS02(page);
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();

    await enterRoutineFromS02(page);
    await walkToS04EmotionSelect(page);
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S05")).toBeVisible();
    await page.locator('[data-action="abort"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    await enterRoutineFromS02(page);
    await walkToS04EmotionSelect(page);
    await page.locator('[data-action="skip"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();
  });

  test("모션 줄임 상태에서는 S07 배웅 카드가 정적 대체된다 (LTR-06·M03)", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("gureum_v2_firstVisitDone", "true"));
    await page.goto("/");
    await enterRoutineFromS02(page);
    await page.locator('[data-choice-id="hard-to-say"]').click();
    await page.locator('[data-action="farewell"]').click();
    const card = page.locator('[data-role="farewell-card"]');
    await expect(card).toBeVisible();
    await expect(card).not.toHaveClass(/is-entering/);
    expect(await card.evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s/);
    expect(await page.locator('.character-card--deliver').evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await page.locator('.delivery-letter-badge').evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await context.close();
  });
});

test.describe("V2-P2-01 QA03 감정 단어 전달·응원 세기·편지 변형", () => {
  test("서로 다른 감정 선택이 S05 추천·S06 응원 세기·S07 편지 내용에 반영된다", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);

    // 무거운 감정(heavy) → pet(버몽), permit; burn(잎콩) 전환 확인
    await enterRoutineFromS02(page);
    await walkToS04EmotionSelect(page);
    await page.locator('[data-choice-id="pick-emo.noConf"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-recommended-relief-id", "pet");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("버몽");
    await page.locator('[data-relief-id="burn"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-selected-relief-id", "burn");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("잎콩");
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S06")).toHaveAttribute("data-intensity", "permit");
    await page.locator('[data-action="step-think"]').click();
    await expect(page.locator('[data-role="letter-body"]')).toHaveAttribute("data-intensity", "permit");
    const heavyLetter = await page.locator('[data-role="letter-body"]').innerText();
    await page.locator('[data-action="letter-next"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await page.locator('[data-action="farewell"]').click();
    await page.locator('[data-action="finish-routine"]').click();

    // 가벼운 감정(light, 앞두고 있어 축) → breathe(별둥), nudge
    await enterRoutineFromS02(page);
    await page.locator('[data-axis-id="ahead"]').click();
    await page.locator('[data-situation-id="scene.ahead.interview"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "emotion-choice");
    await page.locator('[data-choice-id="pick-emo.tteolryeo"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-recommended-relief-id", "breathe");
    await expect(page.locator('[data-role="speaker"]')).toHaveText("별둥");
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S06")).toHaveAttribute("data-intensity", "nudge");
    await page.locator('[data-action="step-now"]').click();
    await expect(page.locator('[data-role="letter-body"]')).toHaveAttribute("data-intensity", "nudge");
    const lightLetter = await page.locator('[data-role="letter-body"]').innerText();

    expect(lightLetter).not.toBe(heavyLetter);
  });
});

test.describe("V2-P2-01 QA04 네트워크 미전송·저장소 경계 (R19·V2-P0-15)", () => {
  test("전체 루틴 완주 및 안전 경로 진입 동안 외부 요청·민감정보 전송·미승인 저장 키가 없다", async ({
    page,
    requests,
    pageErrors,
  }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("합성비밀이름");
    await page.locator('[data-action="next-step"]').click();
    await page.locator('[data-action="start-first-routine"]').click();

    await walkToS04EmotionSelect(page);
    await page.locator('[data-choice-id="pick-emo.noConf"]').click();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="step-now"]').click();
    await page.locator('[data-action="letter-next"]').click();
    await page.locator('[data-action="farewell"]').click();
    await page.locator('[data-action="finish-routine"]').click();

    // 안전 경로 진입 후 복귀
    await enterRoutineFromS02(page);
    await page.locator('[data-choice-id="crisis-support"]').click();
    await expect(screen(page, "S09")).toHaveAttribute("data-origin", "crisis");
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await page.waitForLoadState("networkidle");

    const origin = new URL(page.url()).origin;
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((r) => !r.url.startsWith(origin)), "같은 출처 외 요청").toEqual([]);
    expect(requests.filter((r) => r.method !== "GET" || r.hasBody), "GET 이외·본문 요청").toEqual([]);
    const forbiddenTerms = ["합성비밀이름", "막막", "자신 없어", "emo.noConf", "scene.career.myPath"];
    for (const term of forbiddenTerms) {
      expect(
        requests.filter((r) => decodeURIComponent(r.url).includes(term)),
        `URL에 '${term}' 미포함`
      ).toEqual([]);
    }

    // V2-P0-15 승인 키(이름 미기억 시 userName 제외)만 존재하고 위기 선택 기록 없음
    expect(await storageKeys(page)).toEqual([
      "gureum_v2_activity",
      DONE_KEY,
      "gureum_v2_letters",
      "gureum_v2_replies",
    ]);
    expect(await page.evaluate((k) => localStorage.getItem(k), NAME_KEY)).toBeNull();
  });
});

test.describe("V2-P2-01 QA08 안전 경로 진입·상시 접근·일반 편지 분리", () => {
  test("위기 선택지는 S09(crisis)로 이어지며 이름 치환·연락처 추측·일반 편지/응원이 없다", async ({
    page,
    pageErrors,
  }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("합성민지");
    await page.locator('[data-action="next-step"]').click();
    await page.locator('[data-action="start-first-routine"]').click();

    await page.locator('[data-choice-id="crisis-support"]').click();
    const s09 = screen(page, "S09");
    await expect(s09).toHaveAttribute("data-origin", "crisis");
    await expect(s09.locator(".character-stage svg.svg-char")).toHaveCount(3);
    await expect(s09.locator('[data-role="safety-companion"]')).toBeVisible();

    const text = await s09.innerText();
    expect(text).not.toContain("합성민지");
    expect(text).toContain("버몽");
    expect(text).toContain("109");
    expect(text).toContain("마들랜");
    expect(text).toContain("문자 109 무료");
    expect(text).toContain("데이터 요금 발생 가능");
    expect(text).toContain("1577-0199");
    expect(text).toContain("119");
    expect(text).not.toContain("1388");
    await expect(s09.locator('a[href="tel:109"]')).toBeVisible();
    await expect(s09.locator('a[href="tel:1577-0199"]')).toBeVisible();
    await expect(s09.locator('a[href="tel:119"]')).toBeVisible();
    await expect(s09.locator('[data-action="return"]')).toHaveText("오두막에서 쉬다 갈래");
    await expect(s09.locator('[data-role="letter-body"]')).toHaveCount(0);
    await expect(s09.locator('[data-role="step-note"]')).toHaveCount(0);

    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator(".status-banner")).toHaveAttribute("data-exit-reason", "safety");
  });

  test("S03·S04·S05·S06·S07·S10에서 안전 안내(S09) 왕복 시 직전 단계가 복원된다", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);

    // S03
    await enterRoutineFromS02(page);
    await page.locator("#safety-guide-btn").click();
    await expect(screen(page, "S09")).toBeVisible();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S03")).toBeVisible();

    // S04(line-2)
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "line-2");
    await page.locator("#safety-guide-btn").click();
    await expect(screen(page, "S09")).toBeVisible();
    await expect(screen(page, "S09")).toContainText("오두막은 쉬어 가는 곳이라");
    await expect(screen(page, "S09")).not.toContainText("말해 줘서 고마워");
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "line-2");

    // S05(routine)
    await page.locator('[data-action="skip"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "routine");
    await page.locator('[data-relief-id="breathe"]').click();
    await page.locator("#safety-guide-btn").click();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-selected-relief-id", "breathe");

    // S06
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await page.locator("#safety-guide-btn").click();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S06")).toBeVisible();

    // S07 (1/2 및 2/2 왕복)
    await page.locator('[data-action="step-now"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await page.locator("#safety-guide-btn").click();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await page.locator('[data-action="letter-next"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await page.locator("#safety-guide-btn").click();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await page.locator('[data-action="abort"]').click();

    // S10 → S09 → S10
    await page.locator("#settings-nav-btn").click();
    await expect(screen(page, "S10")).toBeVisible();
    await page.locator('[data-action="open-safety"]').click();
    await expect(screen(page, "S09")).toBeVisible();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S10")).toBeVisible();
  });
});

test.describe("V2-P2-01 루틴 화면 폭·터치 영역", () => {
  for (const vp of [
    { width: 320, height: 568 },
    { width: 360, height: 740 },
    { width: 390, height: 844 },
  ]) {
    test(`${vp.width}px에서 S03~S07·S09(crisis)가 가로 넘침 없고 모든 버튼이 44×44px 이상이다`, async ({
      page,
      pageErrors,
    }) => {
      await page.setViewportSize(vp);
      await startAsReturningVisitor(page);

      const checkScreen = async (label) => {
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(sw, `${label} ${vp.width}px 가로 넘침`).toBeLessThanOrEqual(vp.width);
        for (const b of await measureVisibleButtons(page)) {
          expect(b.width, `${label} ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(43.5);
          expect(b.height, `${label} ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(43.5);
        }
      };

      await enterRoutineFromS02(page);
      await checkScreen("S03");

      await page.locator('[data-choice-id="crisis-support"]').click();
      await expect(screen(page, "S09")).toHaveAttribute("data-origin", "crisis");
      await checkScreen("S09(crisis)");
      await page.locator('[data-action="return"]').click();

      await enterRoutineFromS02(page);
      await walkToS04EmotionSelect(page);
      await checkScreen("S04(emotion-choice)");
      await page.locator('[data-choice-id="pick-emo.noConf"]').click();

      await expect(screen(page, "S05")).toBeVisible();
      await checkScreen("S05(routine)");
      await page.locator('[data-action="next"]').click();

      await expect(screen(page, "S06")).toBeVisible();
      await checkScreen("S06");
      await page.locator('[data-action="step-now"]').click();

      await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
      await checkScreen("S07(letter)");
      await page.locator('[data-action="letter-next"]').click();
      await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
      await checkScreen("S07(letter-enc)");
      await page.locator('[data-action="farewell"]').click();
      await expect(screen(page, "S07")).toHaveAttribute("data-phase", "farewell");
      await checkScreen("S07(farewell)");
    });
  }
});
