// V2-P1-11 UI 개편 실측 검증: SCREEN_DESIGN L01~L13, §6.4 및 INTERACTION_DESIGN I01~I06·M01~M03·X01~X08
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = path.resolve(__dirname, "../../../docs/assets/screenshots-v2");
const SHOULD_CAPTURE = process.env.CAPTURE_SCREENSHOTS === "1";

const WCAG_TEXT_MIN = 4.5;
const WCAG_UI_MIN = 3.0;
const TOUCH_MIN = 44;

/** 두 사각형이 1px 이상 겹치는지 판정한다. */
function overlaps(a, b, tolerance = 1) {
  return (
    a.left < b.right - tolerance &&
    a.right > b.left + tolerance &&
    a.top < b.bottom - tolerance &&
    a.bottom > b.top + tolerance
  );
}

/** 화면 내 모든 보이는 버튼의 크기를 실측한다 (X03: >= 44×44px). */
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
        id: btn.id || "",
        action: btn.dataset.action || "",
        width: rect.width,
        height: rect.height,
      });
    }
    return out;
  });
}

/** 실제 렌더링된 색으로 WCAG 대비를 계산하는 페이지 헬퍼. */
async function measureContrasts(page, checks) {
  return page.evaluate((items) => {
    const parse = (v) => {
      const m = (v || "").match(/rgba?\(([^)]+)\)/);
      if (!m) return { r: 0, g: 0, b: 0, a: 0 };
      const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
      return { r: +r, g: +g, b: +b, a: +a };
    };
    const composite = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const lin = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const lum = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const ratioOf = (c1, c2) => {
      const [hi, lo] = [lum(c1), lum(c2)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };

    return items.map((item) => {
      const el = document.querySelector(item.selector);
      if (!el) return { ...item, missing: true };
      const cs = getComputedStyle(el);
      const under = item.under ? { r: item.under[0], g: item.under[1], b: item.under[2], a: 1 } : { r: 255, g: 253, b: 248, a: 1 };

      if (item.mode === "border") {
        const borderColor = parse(cs.borderTopColor);
        const parentBgRaw = item.against
          ? { r: item.against[0], g: item.against[1], b: item.against[2], a: 1 }
          : (() => {
              let cur = el.parentElement;
              while (cur) {
                const pbg = parse(getComputedStyle(cur).backgroundColor);
                if (pbg.a > 0) return composite(pbg, under);
                cur = cur.parentElement;
              }
              return under;
            })();
        const ratio = ratioOf(composite(borderColor, parentBgRaw), parentBgRaw);
        return { ...item, ratio: Number(ratio.toFixed(2)), fg: cs.borderTopColor };
      }

      let bgRaw = parse(cs.backgroundColor);
      let cur = el.parentElement;
      while (bgRaw.a === 0 && cur) {
        const pbg = parse(getComputedStyle(cur).backgroundColor);
        if (pbg.a > 0) {
          bgRaw = pbg;
          break;
        }
        cur = cur.parentElement;
      }
      const bg = composite(bgRaw, under);
      const fg = composite(parse(cs.color), bg);
      const ratio = ratioOf(fg, bg);
      const fontSize = parseFloat(cs.fontSize);
      return { ...item, ratio: Number(ratio.toFixed(2)), fontSize: Number(fontSize.toFixed(1)), fg: cs.color };
    });
  }, checks);
}

test.describe("V2-P1-11 UI 개편 배치·접근성 실측 (L01~L13, X01~X08)", () => {
  for (const vp of [
    { name: "390×844", width: 390, height: 844, allowScroll: false, barTwoRows: false },
    { name: "375×667", width: 375, height: 667, allowScroll: false, barTwoRows: false },
    { name: "1280×800", width: 1280, height: 800, allowScroll: false, barTwoRows: false },
    { name: "320×568", width: 320, height: 568, allowScroll: true, barTwoRows: true },
  ]) {
    test(`${vp.name}: S02 배치(L01~L02), 가로 넘침 없음(X05), 소품·벽난로·강아지 겹침 없음(X08)`, async ({ page, pageErrors }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await startAsReturningVisitor(page);

      const layout = await page.evaluate(() => {
        const rect = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        };
        const pups = [...document.querySelectorAll(".cabin-room .character-card")].map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        });
        return {
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          bar: rect(".global-bar"),
          room: rect(".cabin-room"),
          footer: rect(".app-footer"),
          cta: rect('[data-action="start-routine"]'),
          safety: rect("#safety-guide-btn"),
          mailbox: rect(".cabin-prop--mailbox"),
          stories: rect(".cabin-prop--stories"),
          fireplace: rect(".cabin-fireplace"),
          pups,
        };
      });

      // X05: 모든 지원 폭에서 가로 넘침 없음
      expect(layout.scrollWidth, `${vp.name} 가로 넘침`).toBeLessThanOrEqual(vp.width);

      // L01: 위에서 아래 순서 (바 → 방 → 고지)
      expect(layout.bar.bottom).toBeLessThanOrEqual(layout.room.top + 1);
      expect(layout.room.bottom).toBeLessThanOrEqual(layout.footer.top + 1);

      // L01: 방 높이 max(460px, 80dvh) 이상
      const expectedMinRoom = Math.max(460, Math.floor(vp.height * 0.8) - 2);
      expect(layout.room.height, `${vp.name} 방 높이`).toBeGreaterThanOrEqual(expectedMinRoom);

      // L02 & L03 & 사용자 피드백 8번: 390/375/1280은 한 줄 바 + 방이 바와 고지 정중앙 + 스크롤 없음
      if (!vp.allowScroll) {
        expect(layout.scrollHeight, `${vp.name} 세로 스크롤 없음`).toBeLessThanOrEqual(vp.height + 1);
        expect(layout.cta.bottom, `${vp.name} CTA 화면 안`).toBeLessThanOrEqual(vp.height + 1);
        expect(layout.footer.bottom, `${vp.name} 고지 화면 안`).toBeLessThanOrEqual(vp.height + 1);
        expect(layout.bar.height, `${vp.name} 바 한 줄`).toBeLessThanOrEqual(58);

        const gapAboveRoom = layout.room.top - layout.bar.bottom;
        const gapBelowRoom = layout.footer.top - layout.room.bottom;
        expect(
          Math.abs(gapAboveRoom - gapBelowRoom),
          `${vp.name} 방 위(${gapAboveRoom.toFixed(1)})/아래(${gapBelowRoom.toFixed(1)}) 여백 균등`,
        ).toBeLessThanOrEqual(3);
      } else {
        // 320×568: 가로 넘침 없이 안전 안내와 CTA 접근 가능(아이콘 바로 한 줄 또는 두 줄 허용)
        expect(layout.bar.height, "320px 바 높이 정상").toBeLessThanOrEqual(96);
        expect(layout.safety.right).toBeLessThanOrEqual(vp.width);
        expect(layout.cta.right).toBeLessThanOrEqual(vp.width);
      }

      // X08: 소품 3개(우편함·책장·벽난로) 서로 겹치지 않고, 바·강아지와도 겹치지 않음
      expect(overlaps(layout.mailbox, layout.stories), `${vp.name} 우편함↔책장`).toBe(false);
      expect(overlaps(layout.mailbox, layout.fireplace), `${vp.name} 우편함↔벽난로`).toBe(false);
      expect(overlaps(layout.stories, layout.fireplace), `${vp.name} 책장↔벽난로`).toBe(false);
      expect(overlaps(layout.mailbox, layout.bar), `${vp.name} 우편함↔바`).toBe(false);
      expect(overlaps(layout.stories, layout.bar), `${vp.name} 책장↔바`).toBe(false);

      for (const pup of layout.pups) {
        expect(overlaps(layout.fireplace, pup), `${vp.name} 벽난로↔강아지`).toBe(false);
        expect(overlaps(layout.mailbox, pup), `${vp.name} 우편함↔강아지`).toBe(false);
        expect(overlaps(layout.stories, pup), `${vp.name} 책장↔강아지`).toBe(false);
      }

      if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
        const tag = vp.name.replace("×", "x");
        await page.screenshot({
          path: path.join(SHOT_DIR, `v2-p1-11-s02-${tag}.png`),
          fullPage: vp.allowScroll,
        });
        console.log(
          `[METRIC S02 ${vp.name}]`,
          JSON.stringify({
            scrollWidth: layout.scrollWidth,
            scrollHeight: layout.scrollHeight,
            barHeight: Math.round(layout.bar.height),
            roomGapAbove: Math.round(layout.room.top - layout.bar.bottom),
            roomGapBelow: Math.round(layout.footer.top - layout.room.bottom),
            roomHeight: Math.round(layout.room.height),
            footerBottom: Math.round(layout.footer.bottom),
          }),
        );
      }
    });
  }

  test("X01·X02: S02·S01·장면 화면의 실제 렌더링 글자 대비(>=4.5:1)·경계 대비(>=3:1)·최소 글자 크기(>=14px)", async ({ page, pageErrors }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await startAsReturningVisitor(page);

    const s02TextChecks = await measureContrasts(page, [
      { label: "서비스명", selector: ".brand-mark", under: [255, 255, 255] },
      { label: "바 설정", selector: "#settings-nav-btn .bar-btn-pill" },
      { label: "바 소리", selector: "#sound-toggle-btn .bar-btn-pill" },
      { label: "바 모션", selector: "#motion-toggle-btn .bar-btn-pill" },
      { label: "바 안전 안내", selector: "#safety-guide-btn .bar-btn-pill" },
      { label: "우편함 이름표", selector: ".cabin-prop--mailbox .prop-label" },
      { label: "책장 이름표", selector: ".cabin-prop--stories .prop-label" },
      { label: "강아지 이름 칩", selector: ".character-name" },
      { label: "대화창 이름표", selector: ".dialogue-nametag" },
      { label: "대화창 인사말", selector: ".cabin-greeting" },
      { label: "CTA 이야기하러 왔어", selector: ".btn-cta" },
      { label: "이름 바꾸기 버튼", selector: ".btn-name-toggle-pill" },
      { label: "고지(하늘 상단 색 기준)", selector: ".app-footer", under: [207, 230, 245], minFont: 12 },
      { label: "고지(하늘 하단 색 기준)", selector: ".app-footer", under: [244, 249, 253], minFont: 12 },
    ]);

    for (const item of s02TextChecks) {
      expect(item.missing, `${item.label} 존재`).toBeFalsy();
      expect(item.ratio, `${item.label} 대비 ${item.ratio}`).toBeGreaterThanOrEqual(WCAG_TEXT_MIN);
      expect(item.fontSize, `${item.label} 글자 크기 ${item.fontSize}px`).toBeGreaterThanOrEqual(item.minFont ?? 13.9);
    }

    // 사용자 피드백 6번: 캐릭터 발화 영역이 순백(#ffffff) 말풍선으로 감싸져 안내 문구와 구분된다
    const s02BubbleBg = await page.evaluate(() => getComputedStyle(document.querySelector(".cabin-dialogue-status.speech-bubble")).backgroundColor);
    expect(s02BubbleBg).toBe("rgb(255, 255, 255)");

    const s02BorderChecks = await measureContrasts(page, [
      { label: "전역 바 윤곽", selector: ".global-bar", mode: "border", against: [207, 230, 245] },
      { label: "바 버튼 윤곽", selector: "#sound-toggle-btn .bar-btn-pill", mode: "border", against: [255, 255, 255] },
      { label: "안전 안내 윤곽", selector: "#safety-guide-btn .bar-btn-pill", mode: "border", against: [255, 255, 255] },
      { label: "CTA 윤곽", selector: ".btn-cta", mode: "border", against: [255, 253, 248] },
      { label: "이름 바꾸기 윤곽", selector: ".btn-name-toggle-pill", mode: "border", against: [255, 253, 248] },
      { label: "소품 이름표 윤곽", selector: ".prop-label", mode: "border", against: [255, 255, 255] },
    ]);

    for (const item of s02BorderChecks) {
      expect(item.missing, `${item.label} 존재`).toBeFalsy();
      expect(item.ratio, `${item.label} 경계 대비 ${item.ratio}`).toBeGreaterThanOrEqual(WCAG_UI_MIN);
    }

    if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
      console.log(
        "[METRIC CONTRAST S02]",
        JSON.stringify({
          text: Object.fromEntries(s02TextChecks.map((x) => [x.label, x.ratio])),
          border: Object.fromEntries(s02BorderChecks.map((x) => [x.label, x.ratio])),
        }),
      );
    }

    // 이름 패널을 열었을 때 내부 글자·입력 테두리 대비도 확인
    await page.locator('[data-action="toggle-name-panel"]').click();
    const panelChecks = await measureContrasts(page, [
      { label: "패널 제목", selector: ".name-panel-title" },
      { label: "패널 닫기", selector: ".btn-panel-close-pill" },
      { label: "이름 라벨", selector: ".name-label" },
      { label: "이름 적용", selector: '.name-panel button[type="submit"]' },
      { label: "저장된 이름 지우기", selector: '[data-action="clear-name"]' },
      { label: "이름 입력칸 윤곽", selector: "#v2-name-input", mode: "border", against: [255, 253, 248] },
    ]);
    for (const item of panelChecks) {
      expect(item.missing, `${item.label} 존재`).toBeFalsy();
      const min = item.mode === "border" ? WCAG_UI_MIN : WCAG_TEXT_MIN;
      expect(item.ratio, `${item.label} 대비 ${item.ratio}`).toBeGreaterThanOrEqual(min);
    }
    await page.keyboard.press("Escape");

    // 장면 화면(S03 → S04) 대비 확인
    await page.locator('[data-action="start-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    const sceneChecks = await measureContrasts(page, [
      { label: "장면 배지", selector: ".scene-badge" },
      { label: "장면 화자", selector: ".dialogue-speaker" },
      { label: "장면 대사", selector: ".dialogue-text" },
      { label: "장면 힌트", selector: ".dialogue-hint" },
      { label: "장면 다음 버튼", selector: '[data-action="next"]' },
    ]);
    for (const item of sceneChecks) {
      expect(item.missing, `${item.label} 존재`).toBeFalsy();
      expect(item.ratio, `${item.label} 대비 ${item.ratio}`).toBeGreaterThanOrEqual(WCAG_TEXT_MIN);
    }

    // 장면 화면: 역할 칩 제거(7번) + 발화 흰색 말풍선(6번) + 상단 배지/오두막으로 한 줄 크기 일치 + 건너뛰기/다음 나란히 배치
    expect(await page.locator(".scene-player .character-role").count()).toBe(0);
    const sceneBubbleBg = await page.evaluate(() => getComputedStyle(document.querySelector(".speech-bubble--scene")).backgroundColor);
    expect(sceneBubbleBg).toBe("rgb(255, 255, 255)");
    const sceneLayout = await page.evaluate(() => {
      const badge = document.querySelector(".scene-player .scene-badge").getBoundingClientRect();
      const abortPill = document.querySelector(".scene-player .topbar-pill").getBoundingClientRect();
      const skipBtn = document.querySelector('.scene-player [data-action="skip"]').getBoundingClientRect();
      const nextBtn = document.querySelector('.scene-player [data-action="next"]').getBoundingClientRect();
      return {
        topbarHeightDiff: Math.abs(badge.height - abortPill.height),
        topbarSameRow: Math.abs(badge.top - abortPill.top) <= 3,
        actionsSameRow: Math.abs(skipBtn.top - nextBtn.top) <= 3 && skipBtn.right <= nextBtn.left + 1,
      };
    });
    expect(sceneLayout.topbarHeightDiff, "배지·오두막으로 높이 일치").toBeLessThanOrEqual(2);
    expect(sceneLayout.topbarSameRow, "배지·오두막으로 같은 줄").toBe(true);
    expect(sceneLayout.actionsSameRow, "건너뛰기·다음 같은 줄 나란히").toBe(true);

    if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
      await page.screenshot({ path: path.join(SHOT_DIR, "v2-p1-11-scene-390x844.png"), fullPage: true });
    }

    // 장면에서 돌아온 뒤(.status-banner 표시 상태)에도 소품·벽난로 겹침 없음 확인 (X08 회귀 방지)
    await page.locator('[data-action="abort"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator(".status-banner")).toBeVisible();
    const afterReturn = await page.evaluate(() => {
      const r = (sel) => {
        const b = document.querySelector(sel).getBoundingClientRect();
        return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
      };
      return {
        mailbox: r(".cabin-prop--mailbox"),
        stories: r(".cabin-prop--stories"),
        fireplace: r(".cabin-fireplace"),
      };
    });
    expect(overlaps(afterReturn.mailbox, afterReturn.fireplace), "복귀 배너 상태 우편함↔벽난로").toBe(false);
    expect(overlaps(afterReturn.stories, afterReturn.fireplace), "복귀 배너 상태 책장↔벽난로").toBe(false);

    // S01 1/2 중앙 정렬(4번) + S01 2/2 버튼 크기 통일·서비스 성격 안내 위 배치(5번) 검증
    if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
      await page.locator("#motion-toggle-btn").click();
      await expect(page.locator("#motion-toggle-btn")).toHaveText("모션 줄임");
      await page.screenshot({ path: path.join(SHOT_DIR, "v2-p1-11-s02-reduced-motion-390x844.png") });
      await page.locator("#motion-toggle-btn").click();
    }

    await page.locator("#settings-nav-btn").click();
    await expect(screen(page, "S10")).toBeVisible();
    await page.locator('[data-action="clear-device-data"]').click();
    await page.locator('[data-action="confirm-clear-device-data"]').click();
    await expect(screen(page, "S01")).toBeVisible();

    const s01Step1Center = await page.evaluate(() => {
      const bar = document.querySelector(".global-bar").getBoundingClientRect();
      const card = document.querySelector('section[data-screen-id="S01"]').getBoundingClientRect();
      const footer = document.querySelector(".app-footer").getBoundingClientRect();
      return { above: card.top - bar.bottom, below: footer.top - card.bottom };
    });
    expect(Math.abs(s01Step1Center.above - s01Step1Center.below), "S01 1/2 세로 중앙").toBeLessThanOrEqual(4);

    if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
      await page.screenshot({ path: path.join(SHOT_DIR, "v2-p1-11-s01-390x844.png"), fullPage: true });
    }

    await page.locator("#s01-name-input").fill("지민");
    await page.locator('[data-action="next-step"]').click();
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");

    const s01Step2 = await page.evaluate(() => {
      const startBtn = document.querySelector('[data-action="start-first-routine"]').getBoundingClientRect();
      const backBtn = document.querySelector('[data-action="prev-step"]').getBoundingClientRect();
      const notice = document.querySelector('[data-role="service-notice"]').getBoundingClientRect();
      return {
        widthDiff: Math.abs(startBtn.width - backBtn.width),
        heightDiff: Math.abs(startBtn.height - backBtn.height),
        actionsAboveNotice: startBtn.bottom < notice.top,
      };
    });
    expect(s01Step2.widthDiff, "S01 2/2 두 버튼 폭 일치").toBeLessThanOrEqual(2);
    expect(s01Step2.heightDiff, "S01 2/2 두 버튼 높이 일치").toBeLessThanOrEqual(2);
    expect(s01Step2.actionsAboveNotice, "S01 2/2 버튼이 서비스 성격 안내 위").toBe(true);

    if (SHOULD_CAPTURE && test.info().project.name === "desktop") {
      await page.screenshot({ path: path.join(SHOT_DIR, "v2-p1-11-s01-intro-390x844.png"), fullPage: true });
    }
  });

  test("X03: S02(기본·패널 열림)·S01·장면·설정 화면의 모든 눌림 요소가 44×44px 이상이다", async ({ page, pageErrors }) => {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      await page.goto("/");

      // S01 1단계
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `S01-1 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `S01-1 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }

      // S01 2단계
      await page.locator('[data-action="next-step"]').click();
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `S01-2 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `S01-2 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }

      // S02 기본
      await page.locator('[data-action="go-home"]').click();
      await expect(screen(page, "S02")).toBeVisible();
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `S02 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `S02 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }

      // S02 이름 패널 열림
      await page.locator('[data-action="toggle-name-panel"]').click();
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `S02패널 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `S02패널 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }
      await page.keyboard.press("Escape");

      // S03 고민 고르기 / S04 장면 화면
      await page.locator('[data-action="start-routine"]').click();
      await expect(screen(page, "S03")).toBeVisible();
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `S03 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `S03 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }
      await page.locator('[data-situation-id="scene.career.myPath"]').click();
      await expect(screen(page, "S04")).toBeVisible();
      for (const b of await measureVisibleButtons(page)) {
        expect(b.width, `장면 ${vp.width}px ${b.label} 폭`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
        expect(b.height, `장면 ${vp.width}px ${b.label} 높이`).toBeGreaterThanOrEqual(TOUCH_MIN - 0.5);
      }
    }
  });

  test("I03·I04·X06·X08: 이름 바꾸기 패널 포커스·Escape 복귀 및 열림 상태에서 강아지 2마리 이상 얼굴 보임", async ({ page, pageErrors }) => {
    for (const vp of [
      { width: 390, height: 844 },
      { width: 375, height: 667 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp);
      await startAsReturningVisitor(page);

      const toggleBtn = page.locator('[data-action="toggle-name-panel"]');
      await expect(page.locator("#s02-name-panel")).toBeHidden();
      await toggleBtn.click();
      await expect(page.locator("#s02-name-panel")).toBeVisible();

      // I03: 열면 첫 입력 항목으로 포커스
      const activeId = await page.evaluate(() => document.activeElement?.id);
      expect(activeId, `${vp.width}px 패널 열림 포커스`).toBe("v2-name-input");

      // X08: 패널이 열려도 강아지 2마리 이상(실제 3마리)의 얼굴(상단 55%)이 가려지지 않음
      const visibleFaces = await page.evaluate(() => {
        const panel = document.querySelector("#s02-name-panel").getBoundingClientRect();
        const arts = [...document.querySelectorAll(".cabin-room .character-art")];
        return arts.filter((art) => {
          const r = art.getBoundingClientRect();
          const faceBottom = r.top + r.height * 0.55;
          return faceBottom <= panel.top + 1;
        }).length;
      });
      expect(visibleFaces, `${vp.width}px 패널 열림 시 얼굴 보이는 강아지 수`).toBeGreaterThanOrEqual(2);

      // I03·I04·X06: Escape로 패널만 닫히고(S02 유지) 연 버튼으로 포커스 복귀
      await page.keyboard.press("Escape");
      await expect(page.locator("#s02-name-panel")).toBeHidden();
      await expect(screen(page, "S02")).toBeVisible();
      const restoredAction = await page.evaluate(() => document.activeElement?.dataset?.action);
      expect(restoredAction, `${vp.width}px 닫힘 후 포커스 복귀`).toBe("toggle-name-panel");
    }
  });

  test("L03·L09·L10: 설정 버튼은 S02 바에만 보이고, 소리·모션·안전 안내 순서 불변, 개발 표기 0건", async ({ page, pageErrors }) => {
    const DEV_PATTERN = /(S0[1-9]|S1[01]|Phase\s*\d|V2-P\d|샘플|임시)/;

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const checkBarAndCopy = async (label, { expectSettings }) => {
      const settingsVisible = await page.locator("#settings-nav-btn").isVisible();
      expect(settingsVisible, `${label} 설정 버튼 표시`).toBe(expectSettings);

      const order = await page.evaluate(() => {
        return ["#settings-nav-btn", "#sound-toggle-btn", "#motion-toggle-btn", "#safety-guide-btn"]
          .map((sel) => document.querySelector(sel))
          .filter((el) => el && !el.hidden && getComputedStyle(el).display !== "none")
          .map((el) => ({ id: el.id, left: el.getBoundingClientRect().left }));
      });
      const ids = order.map((o) => o.id);
      const expected = expectSettings
        ? ["settings-nav-btn", "sound-toggle-btn", "motion-toggle-btn", "safety-guide-btn"]
        : ["sound-toggle-btn", "motion-toggle-btn", "safety-guide-btn"];
      expect(ids, `${label} 바 버튼 순서`).toEqual(expected);
      for (let i = 1; i < order.length; i += 1) {
        expect(order[i].left, `${label} 왼쪽→오른쪽 순서`).toBeGreaterThanOrEqual(order[i - 1].left);
      }

      const visibleText = await page.evaluate(() => document.body.innerText);
      expect(DEV_PATTERN.test(visibleText), `${label} 개발 표기 없음: ${visibleText}`).toBe(false);
    };

    await checkBarAndCopy("S01-1", { expectSettings: false });
    await page.locator('[data-action="next-step"]').click();
    await checkBarAndCopy("S01-2", { expectSettings: false });

    await page.locator('[data-action="go-home"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await checkBarAndCopy("S02", { expectSettings: true });

    // S02에서 서비스명 "구름에 기대"가 화면에 중복 노출되지 않음 (L10)
    const brandMatches = await page.evaluate(() => (document.body.innerText.match(/구름에 기대/g) || []).length);
    expect(brandMatches, "S02 서비스명 중복 없음").toBe(1);

    // 전역 바 소리·모션 버튼은 자체 인라인 SVG 아이콘과 접근성 텍스트를 함께 가진다
    expect(await page.locator("#sound-toggle-btn svg.ui-icon--bar").count()).toBe(1);
    expect(await page.locator("#motion-toggle-btn svg.ui-icon--bar").count()).toBe(1);
    await expect(page.locator("#sound-toggle-btn")).toHaveAttribute("aria-label", "소리 꺼짐");
    await expect(page.locator("#motion-toggle-btn")).toHaveAttribute("aria-label", "모션 보통");

    for (const [action, screenId] of [
      ["start-routine", "S03"],
      ["menu-stories", "S11"],
      ["menu-mailbox", "S08"],
      ["menu-settings", "S10"],
      ["menu-safety", "S09"],
    ]) {
      await page.locator(`[data-action="${action}"]`).click();
      await expect(screen(page, screenId)).toBeVisible();
      await checkBarAndCopy(screenId, { expectSettings: false });
      await page.keyboard.press("Escape");
      await expect(screen(page, "S02")).toBeVisible();
    }

    // S03 고민 고르기 → S04 → S05(routine) → S06 → S07(letter/farewell) 및 S05(relief)·S09(crisis) 바·개발 표기 0건
    await page.locator('[data-action="start-routine"]').click();
    await page.locator('[data-choice-id="relief-only"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "relief");
    await checkBarAndCopy("S05(relief)", { expectSettings: false });
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();

    await page.locator('[data-action="start-routine"]').click();
    await page.locator('[data-choice-id="crisis-support"]').click();
    await expect(screen(page, "S09")).toHaveAttribute("data-origin", "crisis");
    await checkBarAndCopy("S09(crisis)", { expectSettings: false });
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();

    await page.locator('[data-action="start-routine"]').click();
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await checkBarAndCopy("S04", { expectSettings: false });
    await page.locator('[data-action="skip"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "routine");
    await checkBarAndCopy("S05(routine)", { expectSettings: false });
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await checkBarAndCopy("S06", { expectSettings: false });
    await page.locator('[data-action="step-now"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await checkBarAndCopy("S07(letter)", { expectSettings: false });
    await page.locator('[data-action="letter-next"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await checkBarAndCopy("S07(letter-enc)", { expectSettings: false });
    await page.locator('[data-action="farewell"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "farewell");
    await checkBarAndCopy("S07(farewell)", { expectSettings: false });
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();
  });
});
