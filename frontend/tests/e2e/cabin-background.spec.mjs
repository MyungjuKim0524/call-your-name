// V2-P1-09 오두막 배경: 그려지는지, 글자 대비, 모션 줄임, 좁은 화면 (PRD_V2 COMMON-02, NFR-01)
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

const WCAG_AA_NORMAL = 4.5;

/** 페이지 안에서 선택자의 글자색·배경색 대비를 계산한다. 반투명 배경은 `under`(불투명 색) 위에 합성한다. */
async function contrastOf(page, selector, { under = [217, 187, 143] } = {}) {
  return page.evaluate(
    ({ selector, under }) => {
      const parse = (v) => {
        const m = v.match(/rgba?\(([^)]+)\)/);
        const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
        return { r: +r, g: +g, b: +b, a: +a };
      };
      const lin = (c) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      const lum = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const el = document.querySelector(selector);
      if (!el) return { missing: true };
      const cs = getComputedStyle(el);
      const fg = parse(cs.color);
      const bgRaw = parse(cs.backgroundColor);
      const bg = {
        r: bgRaw.r * bgRaw.a + under[0] * (1 - bgRaw.a),
        g: bgRaw.g * bgRaw.a + under[1] * (1 - bgRaw.a),
        b: bgRaw.b * bgRaw.a + under[2] * (1 - bgRaw.a),
      };
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return { ratio: (hi + 0.05) / (lo + 0.05), fg: cs.color, bg: cs.backgroundColor };
    },
    { selector, under },
  );
}

const pseudoAnimation = (page) =>
  page.evaluate(() => getComputedStyle(document.querySelector(".character-stage"), "::after").animationName);

test.describe("오두막 배경 (V2-P1-09)", () => {
  test("S02·S01 소개·장면 화면의 무대에 나무 벽·전구·난로가 그려진다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("민지");
    await page.locator('[data-action="next-step"]').click();
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");

    const checkStage = async (label) => {
      const info = await page.evaluate(() => {
        const stage = document.querySelector(".character-stage");
        const cs = getComputedStyle(stage);
        const before = getComputedStyle(stage, "::before");
        const after = getComputedStyle(stage, "::after");
        return {
          wall: cs.backgroundImage.includes("gradient"),
          lamp: before.content !== "none" && before.backgroundImage.includes("gradient"),
          hearth: after.content !== "none" && after.backgroundImage.includes("gradient"),
          // 장식은 클릭을 가로채면 안 된다
          decorClickThrough: before.pointerEvents === "none" && after.pointerEvents === "none",
          overflowHidden: cs.overflow === "hidden",
        };
      });
      expect(info, label).toEqual({ wall: true, lamp: true, hearth: true, decorClickThrough: true, overflowHidden: true });
    };

    await checkStage("S01 소개");
    await page.locator('[data-action="skip-intro"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await checkStage("S02");
    await page.locator('[data-action="start-sample"]').click();
    await expect(screen(page, "S04-sample")).toBeVisible();
    await checkStage("장면");
  });

  test("캐릭터 이름·역할 칩과 주 버튼의 글자 대비가 4.5:1 이상이다 (NFR-01)", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    const targets = [
      [".character-name", "이름 칩"],
      [".character-role", "역할 칩"],
      [".cabin-menu-btn--primary .cabin-menu-title", "주 메뉴 제목"],
      [".cabin-menu-btn--primary .cabin-menu-desc", "주 메뉴 설명"],
    ];
    for (const [selector, label] of targets) {
      const r = await contrastOf(page, selector);
      expect(r.missing, `${label} 요소`).toBeFalsy();
      expect(r.ratio, `${label} ${r.fg} / ${r.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    }
    // 주 버튼 자체: 글자색과 버튼 배경(불투명)
    const primary = await page.evaluate(() => {
      const b = document.querySelector(".cabin-menu-btn--primary");
      const cs = getComputedStyle(b);
      return { bg: cs.backgroundColor, color: cs.color };
    });
    expect(primary.bg, "주 메뉴 버튼 배경이 `.btn`의 흰색에 덮이지 않음").not.toBe("rgb(255, 253, 249)");
    const r = await contrastOf(page, ".cabin-menu-btn--primary");
    expect(r.ratio, `주 메뉴 버튼 ${r.fg} / ${r.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  test("S01의 주 버튼(.btn-primary)도 글자 대비가 4.5:1 이상이다 (NFR-01)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("민지");
    const r = await contrastOf(page, '[data-action="next-step"]');
    expect(r.ratio, `${r.fg} / ${r.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  test("난로 깜빡임은 기본에서 움직이고, 모션 줄임 버튼으로 멈춘다 (COMMON-02)", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    expect(await pseudoAnimation(page)).toBe("hearth-flicker");
    await page.locator("#motion-toggle-btn").click();
    await expect(page.locator("#motion-toggle-btn")).toHaveText("모션 줄임");
    expect(await pseudoAnimation(page)).toBe("none");
    await page.locator("#motion-toggle-btn").click();
    expect(await pseudoAnimation(page)).toBe("hearth-flicker");
  });

  test("시스템 모션 줄임 설정이면 난로 깜빡임이 처음부터 멈춰 있다 (COMMON-02)", async ({ browser, baseURL, pageErrors: _ }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("gureum_v2_firstVisitDone", "true"));
    await page.goto("/");
    await expect(screen(page, "S02")).toBeVisible();
    expect(await pseudoAnimation(page)).toBe("none");
    await context.close();
  });

  for (const width of [390, 360, 320]) {
    test(`${width}px에서 장면 화면도 가로로 넘치지 않고 무대가 캐릭터를 모두 담는다`, async ({ page, pageErrors }) => {
      await page.setViewportSize({ width, height: 900 });
      await startAsReturningVisitor(page);
      await page.locator('[data-action="start-sample"]').click();
      await expect(screen(page, "S04-sample")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "장면").toBeLessThanOrEqual(width);

      // S02 무대: 캐릭터 3종이 무대(overflow: hidden) 안에 완전히 들어온다
      await page.locator('[data-action="abort"]').click();
      await expect(screen(page, "S02")).toBeVisible();
      const clipped = await page.evaluate(() => {
        const stage = document.querySelector(".character-stage").getBoundingClientRect();
        return [...document.querySelectorAll(".character-stage .character-card")]
          .map((c) => c.getBoundingClientRect())
          .filter((r) => r.left < stage.left - 1 || r.right > stage.right + 1 || r.top < stage.top - 1 || r.bottom > stage.bottom + 1).length;
      });
      expect(clipped, "무대 밖으로 잘린 캐릭터 카드 수").toBe(0);
    });
  }
});
