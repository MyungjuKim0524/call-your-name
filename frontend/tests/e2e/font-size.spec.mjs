// V2-P1-12: 화면 전체 글자 크기 전수 검사 (SCREEN_DESIGN §6.4·§6.5, DECISIONS D-021 개정 9단계)
//
// 목적:
// - 승인된 예외 목록 2개 외에 사용자에게 보이는 모든 글자가 정확히 14px 이상임을
//   모든 화면·장면 노드·지원 폭(320×568, 390×844)에서 전수 검사한다.
// - 선택자 몇 개만 골라 검사하는 ui-overhaul.spec.mjs(X01·X02)를 대체하지 않고 보완한다.
//
// 최소 제외 규칙(임의 완화 금지, AGENTS R11):
// 1. display:none / visibility:hidden / 크기가 0인 요소: 화면에 그려지지 않아 사용자에게 보이지 않음.
// 2. .sr-only(및 그 하위): 스크린리더 전용 시각 숨김 텍스트(clip 1×1px)로 화면에 표시되지 않음.
// 3. SVG 내부(el.closest("svg")): 캐릭터·아이콘 그래픽과 접근성 <title> 메타데이터로 본문 타이포그래피가 아님.
// 4. FONT_SIZE_EXCEPTIONS: SCREEN_DESIGN §6.4·D-021 9단계에서 사용자가 요소 단위로 승인한 예외 2개만 허용.
import { test, expect, screen } from "./fixtures.mjs";

const MIN_FONT_SIZE_PX = 14;

// 최소 14px 기준의 승인된 예외 목록(요소 단위).
// 새 예외를 추가하거나 기준을 완화(예: 13.9px)하지 않는다(사용자 승인 및 SCREEN_DESIGN §6.4 갱신 필수).
const FONT_SIZE_EXCEPTIONS = [
  // ① 하단 고지 (0.78rem, SCREEN_DESIGN §6.4 · DECISIONS D-021 개정 9단계)
  ".app-footer",
  // ② S01 2단계 소개 단락 (0.84rem = 13.44px, SCREEN_DESIGN §6.4 · DECISIONS D-021 개정 9단계)
  ".first-visit .intro-box p",
];

const VIEWPORTS = [
  { name: "320×568", width: 320, height: 568 },
  { name: "390×844", width: 390, height: 844 },
];

// S01 2단계·장면 대사에서 이름 최대 길이(20자)일 때도 줄바꿈·글자 크기를 함께 점검한다.
const NAME_20_CHARS = "가나다라마바사아자차카타파하구름오두막별";

/**
 * 현재 화면에서 보이는 모든 텍스트 요소의 computed fontSize를 전수 검사한다.
 * 실패 시 화면 ID, 폭, 요소 선택자(태그·클래스), 실측 크기, 글자 앞 14자를 모두 보고한다.
 */
async function assertAllVisibleFontsAtLeast14px(page, screenId, viewport) {
  const { measuredCount, violations } = await page.evaluate(
    ({ minPx, exceptions }) => {
      const describeElement = (node) => {
        const tag = node.tagName.toLowerCase();
        const idPart = node.id ? `#${node.id}` : "";
        const classes =
          typeof node.className === "string"
            ? node.className
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map((c) => `.${c}`)
                .join("")
            : "";
        return `${tag}${idPart}${classes}`;
      };

      const selectorOf = (el) => {
        const selfDesc = describeElement(el);
        const hasClassOrId = Boolean(el.id) || (typeof el.className === "string" && el.className.trim().length > 0);
        if (hasClassOrId || !el.parentElement) return selfDesc;
        return `${describeElement(el.parentElement)} > ${selfDesc}`;
      };

      const violationsList = [];
      let count = 0;

      for (const el of document.body.querySelectorAll("*")) {
        // 제외 3: SVG 내부 (그래픽 및 <title> 메타데이터)
        if (el.closest("svg")) continue;
        // 제외 2: .sr-only (스크린리더 전용 시각 숨김)
        if (el.closest(".sr-only")) continue;

        // 제외 1: display:none, visibility:hidden, 크기 0 요소
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        // 직접 텍스트 노드를 가진 요소 또는 텍스트가 표시되는 입력칸(value/placeholder)만 측정
        const directText = [...el.childNodes]
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent || "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        const isTextInput = el.matches(
          'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), textarea'
        );
        const inputText = isTextInput ? (el.value || el.placeholder || "").replace(/\s+/g, " ").trim() : "";
        const text = directText || inputText;
        if (!text) continue;

        // 제외 4: SCREEN_DESIGN §6.4 승인 예외 목록(요소 단위 일치)
        if (exceptions.some((sel) => el.matches(sel))) continue;

        count += 1;
        const fontSize = parseFloat(cs.fontSize);
        if (!(fontSize >= minPx)) {
          violationsList.push({
            selector: selectorOf(el),
            fontSize: Number(fontSize.toFixed(2)),
            sample: Array.from(text).slice(0, 14).join(""),
          });
        }
      }

      return { measuredCount: count, violations: violationsList };
    },
    { minPx: MIN_FONT_SIZE_PX, exceptions: FONT_SIZE_EXCEPTIONS }
  );

  expect(measuredCount, `[${screenId} @ ${viewport.name}] 측정 대상 텍스트 요소가 1개 이상 있어야 함`).toBeGreaterThan(0);

  const detail = violations
    .map(
      (v) =>
        `[${screenId} @ ${viewport.name}] ${v.selector}: ${v.fontSize}px (< ${MIN_FONT_SIZE_PX}px) "${v.sample}"`
    )
    .join("\n");

  expect(violations, `14px 미만 글자 발견:\n${detail}`).toEqual([]);
}

/** S02에서 이야기 장면의 고민 고르기(worry-choice) 노드까지 진입한다. */
async function goToWorryChoice(page) {
  await page.locator('[data-action="start-sample"]').click();
  await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "welcome");
  await page.locator('[data-action="next"]').click();
  await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "ask");
  await page.locator('[data-action="next"]').click();
  await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "worry-choice");
}

test.describe("V2-P1-12 화면 전체 글자 크기 전수 검사 (>=14px, 예외 2개만 허용)", () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name}: S01~S11 및 장면 전 노드의 예외 외 보이는 모든 글자가 14px 이상이다`, async ({
      page,
      pageErrors,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      // 1. S01 이름 단계
      await expect(screen(page, "S01")).toHaveAttribute("data-step", "name");
      await assertAllVisibleFontsAtLeast14px(page, "S01(name)", vp);

      // 2. S01 소개 단계 (이름 20자 입력)
      await page.locator("#s01-name-input").fill(NAME_20_CHARS);
      await page.locator('[data-action="next-step"]').click();
      await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");
      await expect(page.locator('[data-role="intro-greeting"]')).toContainText(NAME_20_CHARS);
      await assertAllVisibleFontsAtLeast14px(page, "S01(intro)", vp);

      // 3. 장면 전 노드: welcome → ask → worry-choice → A 격려 1·2 → 마무리(outro)
      await page.locator('[data-action="start-first-routine"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "welcome");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(welcome)", vp);

      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "ask");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(ask)", vp);

      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "worry-choice");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(worry-choice)", vp);

      await page.locator('[data-choice-id="A"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "a-encourage-1");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(a-encourage-1)", vp);

      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "a-encourage-2");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(a-encourage-2)", vp);

      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "outro");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(outro)", vp);

      // 4. S02 오두막 홈 (복귀 배너 표시 상태 포함) 및 이름 바꾸기 패널 열림
      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S02")).toBeVisible();
      await expect(page.locator(".status-banner")).toBeVisible();
      await assertAllVisibleFontsAtLeast14px(page, "S02", vp);

      await page.locator('[data-action="toggle-name-panel"]').click();
      await expect(page.locator("#s02-name-panel")).toBeVisible();
      await assertAllVisibleFontsAtLeast14px(page, "S02(name-panel)", vp);
      await page.keyboard.press("Escape");
      await expect(page.locator("#s02-name-panel")).toBeHidden();

      // 5. 장면 분기: 말하기 어려움 → 마무리(outro) → S02
      await goToWorryChoice(page);
      await page.locator('[data-choice-id="hard-to-say"]').click();
      await expect(screen(page, "S04-sample")).toHaveAttribute("data-node-id", "outro");
      await assertAllVisibleFontsAtLeast14px(page, "S04-sample(hard-to-say->outro)", vp);
      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S02")).toBeVisible();

      // 6. 장면 분기: 쉬어가기(relief) → S05
      await goToWorryChoice(page);
      await page.locator('[data-choice-id="relief"]').click();
      await expect(screen(page, "S05")).toBeVisible();
      await assertAllVisibleFontsAtLeast14px(page, "S05", vp);
      await page.locator('[data-action="go-home"]').click();
      await expect(screen(page, "S02")).toBeVisible();

      // 7. S08(우편함), S09(안전 안내), S10(설정), S11(친구들의 이야기)
      for (const [trigger, screenId, backAction] of [
        ['[data-action="menu-mailbox"]', "S08", '[data-action="go-home"]'],
        ["#safety-guide-btn", "S09", '[data-action="return"]'],
        ["#settings-nav-btn", "S10", '[data-action="go-home"]'],
        ['[data-action="menu-stories"]', "S11", '[data-action="go-home"]'],
      ]) {
        await page.locator(trigger).click();
        await expect(screen(page, screenId)).toBeVisible();
        await assertAllVisibleFontsAtLeast14px(page, screenId, vp);
        await page.locator(backAction).click();
        await expect(screen(page, "S02")).toBeVisible();
      }
    });
  }
});
