// QA01: 첫 방문·이름 치환·새 캐릭터 렌더링 (PRD_V2 §7, ONB-01~04, IP-03)
import { test, expect, screen, duplicateIds } from "./fixtures.mjs";

const NAME_KEY = "gureum_v2_userName";
const DONE_KEY = "gureum_v2_firstVisitDone";

const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage).sort());
const storageValue = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);

async function submitName(page, name, { remember = false } = {}) {
  await page.locator("#s01-name-input").fill(name);
  if (remember) await page.locator("#s01-remember-name").check();
  await page.locator('[data-action="next-step"]').click();
}

test.describe("QA01 첫 방문(S01)", () => {
  test("첫 방문은 S01에서 시작하고 이름이 소개 인사에 치환된다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "name");

    await submitName(page, "민지");
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");
    await expect(page.locator('[data-role="intro-greeting"]')).toHaveText("민지, 오두막에 잘 왔어.");
    await expect(page.locator('[data-role="service-notice"]')).toContainText("상담이나 치료가 아닙니다");
  });

  test("이름을 비우면 기본 호칭 '친구'로 진행한다 (ONB-02)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "");
    await expect(page.locator('[data-role="intro-greeting"]')).toHaveText("친구, 오두막에 잘 왔어.");
  });

  test("이름은 글자로만 표시되고 20자로 잘린다 (HTML·스크립트 주입 없음)", async ({ page, pageErrors }) => {
    await page.addInitScript(() => {
      window.__xss = 0;
    });
    await page.goto("/");
    await submitName(page, '<img src=x onerror="window.__xss=1">');

    const greeting = page.locator('[data-role="intro-greeting"]');
    await expect(greeting).toContainText("<img src=x");
    // 20자 상한: 잘린 뒤에는 속성 문자열 전체가 남지 않는다
    await expect(greeting).not.toContainText('onerror="window.__xss=1"');
    expect(await page.locator("#app-root img").count()).toBe(0);
    await page.waitForTimeout(300); // onerror가 있었다면 실행될 시간을 준다
    expect(await page.evaluate(() => window.__xss)).toBe(0);
  });

  test("태그 모양 이름도 요소가 되지 않고 그대로 보인다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "<b>민지</b>");
    await expect(page.locator('[data-role="intro-greeting"]')).toContainText("<b>민지</b>");
    expect(await page.locator('[data-role="intro-greeting"] b').count()).toBe(0);
  });

  test("소개 2단계에서 새 캐릭터 3종이 렌더링되고 id가 중복되지 않는다 (IP-03)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "민지");
    const chars = page.locator(".character-stage svg.svg-char");
    await expect(chars).toHaveCount(3);
    await expect(chars.locator("title")).toHaveText(["별둥", "버몽", "잎콩"]);
    for (const svg of await chars.all()) {
      await expect(svg).toHaveAttribute("role", "img");
      const box = await svg.boundingBox();
      expect(box && box.width > 20 && box.height > 20, "그려진 크기").toBe(true);
    }
    expect(await duplicateIds(page)).toEqual([]);
  });

  test("이름 기억을 고르지 않으면 이름은 저장되지 않고 첫 방문 표시만 남는다 (R19)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "민지");
    await page.locator('[data-action="start-first-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();

    expect(await storageValue(page, NAME_KEY)).toBeNull();
    expect(await storageValue(page, DONE_KEY)).toBe("true");
    expect(await storageKeys(page)).toEqual([DONE_KEY]);

    await page.reload();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator('[data-role="greeting"]')).toHaveText("친구, 오늘도 오두막에 들러 줘서 반가워.");
  });

  test("이름 기억을 고르면 재방문 시 S02에서 이름이 보이고, 지우면 삭제된다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "지민", { remember: true });
    await page.locator('[data-action="start-first-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    expect(await storageValue(page, NAME_KEY)).toBe(JSON.stringify("지민"));

    await page.reload();
    await expect(screen(page, "S02")).toBeVisible();
    await expect(page.locator('[data-role="greeting"]')).toHaveText("지민, 오늘도 오두막에 들러 줘서 반가워.");

    await page.locator('[data-action="toggle-name-panel"]').click();
    await page.locator('[data-action="clear-name"]').click();
    await expect(page.locator('[data-role="greeting"]')).toHaveText("친구, 오늘도 오두막에 들러 줘서 반가워.");
    expect(await storageValue(page, NAME_KEY)).toBeNull();
  });

  test("이름을 비운 채 기억을 체크해도 기본 호칭을 저장하지 않는다 (회귀)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "", { remember: true });
    await page.locator('[data-action="start-first-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    expect(await storageValue(page, NAME_KEY)).toBeNull();
  });

  test("기본 호칭과 같은 이름도 직접 입력하고 기억을 고르면 S01·S02에서 저장된다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "친구", { remember: true });
    await page.locator('[data-action="start-first-routine"]').click();
    expect(await storageValue(page, NAME_KEY)).toBe(JSON.stringify("친구"));

    await page.reload();
    const openPanel = page.locator('[data-action="toggle-name-panel"]');
    const nameInput = page.locator("#v2-name-input");
    const apply = page.locator('.name-panel button[type="submit"]');
    await openPanel.click();
    await expect(nameInput).toHaveValue("친구");
    await nameInput.fill("지민");
    await apply.click();
    expect(await storageValue(page, NAME_KEY)).toBe(JSON.stringify("지민"));
    await openPanel.click();
    await nameInput.fill("친구");
    await apply.click();
    expect(await storageValue(page, NAME_KEY)).toBe(JSON.stringify("친구"));
    await openPanel.click();
    await nameInput.fill("   ");
    await apply.click();
    expect(await storageValue(page, NAME_KEY)).toBeNull();
  });

  test("S01 소개의 서비스 성격 안내는 320px에서도 14px 이상이다", async ({ page, pageErrors }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/");
    await submitName(page, "지민");
    const notice = page.locator('[data-role="service-notice"] p');
    await expect(notice).toHaveCount(2);
    const sizes = await notice.evaluateAll((nodes) => nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
  });

  test("소개 건너뛰기: 상단 오두막으로 버튼과 Escape 모두 S02로 가고 첫 방문 표시를 남긴다 (ONB-02)", async ({ page, pageErrors }) => {
    for (const how of ["top", "escape"]) {
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      await page.goto("/");
      await expect(screen(page, "S01")).toBeVisible();
      if (how === "top") await page.locator('[data-action="go-home"]').click();
      if (how === "escape") await page.keyboard.press("Escape");
      await expect(screen(page, "S02"), how).toBeVisible();
      expect(await storageValue(page, DONE_KEY), how).toBe("true");
    }
  });

  test("S01 소개 단계에서 전역 바 안전 안내를 누르면 S09로 갔다가 같은 단계로 돌아온다 (ONB-03)", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "민지");
    await page.locator("#safety-guide-btn").click();
    await expect(screen(page, "S09")).toBeVisible();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S01")).toHaveAttribute("data-step", "intro");
    await expect(page.locator('[data-role="intro-greeting"]')).toHaveText("민지, 오두막에 잘 왔어.");
  });

  test("첫 이야기에서 이름이 대사에 치환되고 전역 바 안전 안내 후 같은 장면으로 돌아온다", async ({ page, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "민지");
    await page.locator('[data-action="start-first-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    await expect(page.locator('[data-role="text"]')).toContainText("민지");

    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await page.locator('[data-action="next"]').click();
    const nodeId = await screen(page, "S04").getAttribute("data-node-id");

    await page.locator("#safety-guide-btn").click();
    await expect(screen(page, "S09")).toBeVisible();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S04")).toHaveAttribute("data-node-id", nodeId);
  });

  test("S01에서 S02까지 외부 요청이 없고 이름은 요청에 실리지 않는다 (R19, NFR-02)", async ({ page, requests, pageErrors }) => {
    await page.goto("/");
    await submitName(page, "비밀이름", { remember: true });
    await page.locator('[data-action="start-first-routine"]').click();
    await expect(screen(page, "S03")).toBeVisible();
    await page.locator('[data-action="abort"]').click();
    await expect(screen(page, "S02")).toBeVisible();
    await page.waitForLoadState("networkidle");

    const origin = new URL(page.url()).origin;
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((r) => !r.url.startsWith(origin)), "같은 출처 외 요청").toEqual([]);
    expect(requests.filter((r) => r.method !== "GET" || r.hasBody), "GET 이외·본문 있는 요청").toEqual([]);
    expect(requests.filter((r) => decodeURIComponent(r.url).includes("비밀이름")), "URL에 이름").toEqual([]);
  });
});

test.describe("QA01 화면 폭", () => {
  for (const width of [390, 360, 320]) {
    test(`${width}px에서 S01·S02가 가로로 넘치지 않는다`, async ({ page, pageErrors }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(screen(page, "S01")).toBeVisible();
      const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
      expect(await scrollWidth(), "S01 이름 단계").toBeLessThanOrEqual(width);

      await submitName(page, "민지");
      expect(await scrollWidth(), "S01 소개 단계").toBeLessThanOrEqual(width);

      await page.locator('[data-action="go-home"]').click();
      await expect(screen(page, "S02")).toBeVisible();
      expect(await scrollWidth(), "S02").toBeLessThanOrEqual(width);
    });
  }
});
