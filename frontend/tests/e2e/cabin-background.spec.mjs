// V2-P1-09·V2-P1-11 오두막 배경: 그려지는지, 글자 대비, 모션 줄임, 좁은 화면 (PRD_V2 COMMON-02, NFR-01)
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

const WCAG_AA_NORMAL = 4.5;

/** 페이지 안에서 선택자의 글자색·배경색 대비를 계산한다. 반투명 배경은 `under`(불투명 색) 위에 합성한다. */
export async function contrastOf(page, selector, { under = [255, 253, 248] } = {}) {
  return page.evaluate(
    ({ selector, under }) => {
      const parse = (v) => {
        const m = v.match(/rgba?\(([^)]+)\)/);
        if (!m) return { r: 0, g: 0, b: 0, a: 0 };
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

      // 요소 배경이 투명하면 조상 중 불투명 배경을 찾아 합성한다.
      let bgRaw = parse(cs.backgroundColor);
      let cur = el.parentElement;
      while (bgRaw.a === 0 && cur) {
        const pcs = getComputedStyle(cur);
        const pbg = parse(pcs.backgroundColor);
        if (pbg.a > 0) {
          bgRaw = pbg;
          break;
        }
        cur = cur.parentElement;
      }

      const bg = {
        r: bgRaw.r * bgRaw.a + under[0] * (1 - bgRaw.a),
        g: bgRaw.g * bgRaw.a + under[1] * (1 - bgRaw.a),
        b: bgRaw.b * bgRaw.a + under[2] * (1 - bgRaw.a),
      };
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return { ratio: (hi + 0.05) / (lo + 0.05), fg: cs.color, bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})` };
    },
    { selector, under },
  );
}

const s02FlameAnimation = (page) =>
  page.evaluate(() => getComputedStyle(document.querySelector(".fireplace-flame")).animationName);

const cloudAnimation = (page) =>
  page.evaluate(() => getComputedStyle(document.querySelector(".cloud-shape--1")).animationName);

const stagePseudoAnimation = (page) =>
  page.evaluate(() => getComputedStyle(document.querySelector(".character-stage"), "::after").animationName);

test.describe("오두막 배경 (V2-P1-09·V2-P1-11)", () => {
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
          decorClickThrough: before.pointerEvents === "none" && after.pointerEvents === "none",
          overflowHidden: cs.overflow === "hidden",
        };
      });
      expect(info, label).toEqual({ wall: true, lamp: true, hearth: true, decorClickThrough: true, overflowHidden: true });
    };

    await checkStage("S01 소개");
    await page.locator('[data-action="go-home"]').click();
    await expect(screen(page, "S02")).toBeVisible();

    // S02: D-021 방 구조(판자 벽·천장 전구·벽난로 배경·바닥 러그·구름 하늘)
    const s02Info = await page.evaluate(() => {
      const wall = document.querySelector(".cabin-wall");
      const lamp = document.querySelector(".cabin-lamp");
      const rug = document.querySelector(".cabin-rug");
      const sky = document.querySelector(".cloud-sky");
      const fireplace = document.querySelector(".cabin-fireplace");
      return {
        wall: getComputedStyle(wall).backgroundImage.includes("gradient"),
        wallOverflowHidden: getComputedStyle(wall).overflow === "hidden",
        lampSvg: Boolean(lamp && lamp.querySelector("svg")),
        lampClickThrough: getComputedStyle(lamp).pointerEvents === "none",
        rugClickThrough: getComputedStyle(rug).pointerEvents === "none",
        skyClickThrough: getComputedStyle(sky).pointerEvents === "none",
        fireplaceSvg: Boolean(fireplace && fireplace.querySelector("svg")),
        fireplaceClickThrough: getComputedStyle(fireplace).pointerEvents === "none",
      };
    });
    expect(s02Info, "S02 오두막 방").toEqual({
      wall: true,
      wallOverflowHidden: true,
      lampSvg: true,
      lampClickThrough: true,
      rugClickThrough: true,
      skyClickThrough: true,
      fireplaceSvg: true,
      fireplaceClickThrough: true,
    });

    await page.locator('[data-action="start-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    await checkStage("S03");
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await checkStage("장면");
  });

  test("캐릭터 이름·역할 칩과 주 버튼의 글자 대비가 4.5:1 이상이다 (NFR-01)", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    const s02Targets = [
      [".character-name", "S02 이름 칩"],
      [".cabin-menu-btn--primary", "주 메뉴 버튼"],
      [".cabin-menu-btn--primary .cabin-cta-label", "주 메뉴 제목"],
      [".dialogue-nametag", "대화창 이름표"],
      [".cabin-greeting", "대화창 인사말"],
      [".prop-label", "소품 이름표"],
    ];
    for (const [selector, label] of s02Targets) {
      const r = await contrastOf(page, selector);
      expect(r.missing, `${label} 요소`).toBeFalsy();
      expect(r.ratio, `${label} ${r.fg} / ${r.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    }

    // S02에서는 역할 칩을 숨기고 aria-label에만 유지한다 (L07)
    expect(await page.locator(".cabin-home .character-role").count()).toBe(0);
    const firstCardLabel = await page.locator(".cabin-home .character-card").first().getAttribute("aria-label");
    expect(firstCardLabel).toContain("별둥");
    expect(firstCardLabel).toContain("응원");

    // 주 버튼 배경이 흰색에 덮이지 않음
    const primary = await page.evaluate(() => {
      const b = document.querySelector(".cabin-menu-btn--primary");
      const cs = getComputedStyle(b);
      return { bg: cs.backgroundColor, color: cs.color };
    });
    expect(primary.bg, "주 메뉴 버튼 배경이 흰색에 덮이지 않음").not.toBe("rgb(255, 253, 248)");
    expect(primary.bg, "주 메뉴 버튼 배경이 흰색에 덮이지 않음").not.toBe("rgb(255, 255, 255)");

    // S01 소개에서도 역할 칩은 숨기고(aria-label 유지) 이름 칩 대비 4.5:1 이상 확인 (2026-12-20 사용자 피드백)
    await page.locator("#settings-nav-btn").click();
    await expect(screen(page, "S10")).toBeVisible();
    await page.locator('[data-action="clear-device-data"]').click();
    await page.locator('[data-action="confirm-clear-device-data"]').click();
    await expect(screen(page, "S01")).toBeVisible();
    await page.locator("#s01-name-input").fill("민지");
    await page.locator('[data-action="next-step"]').click();
    expect(await page.locator(".first-visit .character-role").count()).toBe(0);
    const s01NameContrast = await contrastOf(page, ".first-visit .character-name");
    expect(s01NameContrast.missing).toBeFalsy();
    expect(s01NameContrast.ratio, `S01 이름 칩 ${s01NameContrast.fg} / ${s01NameContrast.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  test("S01의 주 버튼(.btn-primary)도 글자 대비가 4.5:1 이상이다 (NFR-01)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.locator("#s01-name-input").fill("민지");
    const r = await contrastOf(page, '[data-action="next-step"]');
    expect(r.ratio, `${r.fg} / ${r.bg}`).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  test("난로 깜빡임과 구름 이동은 기본에서 움직이고, 모션 줄임 버튼으로 멈춘다 (COMMON-02·M03)", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    expect(await s02FlameAnimation(page)).toBe("hearth-flicker");
    expect(await cloudAnimation(page)).toBe("cloud-drift");

    await page.locator("#motion-toggle-btn").click();
    await expect(page.locator("#motion-toggle-btn")).toHaveText("모션 줄임");
    expect(await s02FlameAnimation(page)).toBe("none");
    expect(await cloudAnimation(page)).toBe("none");

    // 장면 화면의 난로도 모션 줄임에서 멈춘다
    await page.locator('[data-action="start-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    expect(await stagePseudoAnimation(page)).toBe("none");
    await page.locator('[data-action="abort"]').click();

    await page.locator("#motion-toggle-btn").click();
    expect(await s02FlameAnimation(page)).toBe("hearth-flicker");
    expect(await cloudAnimation(page)).toBe("cloud-drift");
  });

  test("시스템 모션 줄임 설정이면 난로·구름이 처음부터 멈춰 있다 (COMMON-02·M03)", async ({ browser, baseURL, pageErrors: _ }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("gureum_v2_firstVisitDone", "true"));
    await page.goto("/");
    await expect(screen(page, "S02")).toBeVisible();
    expect(await s02FlameAnimation(page)).toBe("none");
    expect(await cloudAnimation(page)).toBe("none");
    await context.close();
  });

  for (const width of [390, 360, 320]) {
    test(`${width}px에서 장면 화면도 가로로 넘치지 않고 무대가 캐릭터를 모두 담는다`, async ({ page, pageErrors }) => {
      await page.setViewportSize({ width, height: 900 });
      await startAsReturningVisitor(page);
      await page.locator('[data-action="start-routine"]').click();
      await expect(screen(page, "S03")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "고민 고르기").toBeLessThanOrEqual(width);
      await page.locator('[data-situation-id="scene.career.myPath"]').click();
      await expect(screen(page, "S04")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "장면").toBeLessThanOrEqual(width);
      await page.locator('[data-action="next"]').click();
      await page.locator('[data-action="next"]').click();
      await page.locator('[data-action="next"]').click();
      await page.locator('[data-action="next"]').click();
      await expect(screen(page, "S04")).toHaveAttribute("data-node-id", "emotion-choice");
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "마음 고르기").toBeLessThanOrEqual(width);
      const homeButton = await page.locator('[data-action="abort"]').boundingBox();
      expect(homeButton.x + homeButton.width, "오두막으로 버튼의 오른쪽 끝").toBeLessThanOrEqual(width);

      // S02 방: 캐릭터 3종이 방(overflow: hidden) 안에 완전히 들어온다
      await page.locator('[data-action="abort"]').click();
      await expect(screen(page, "S02")).toBeVisible();
      const clipped = await page.evaluate(() => {
        const room = document.querySelector(".cabin-room").getBoundingClientRect();
        return [...document.querySelectorAll(".cabin-room .character-card")]
          .map((c) => c.getBoundingClientRect())
          .filter((r) => r.left < room.left - 1 || r.right > room.right + 1 || r.top < room.top - 1 || r.bottom > room.bottom + 1).length;
      });
      expect(clipped, "방 밖으로 잘린 캐릭터 카드 수").toBe(0);
    });
  }
});
