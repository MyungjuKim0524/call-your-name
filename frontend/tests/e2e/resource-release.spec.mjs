// QA12 중 자원 해제 부분 (PRD_V2 §7 QA12, RTN-05, NFR-06): 화면을 반복해서 오가도 타이머·리스너·오디오·DOM이 늘지 않는다.
// 범위 밖(NOT RUN): 소리·모션 감소 사용자 설정 검증의 실기기 확인, 대체 입력 전수, Safari.
import { test, expect, screen, startAsReturningVisitor } from "./fixtures.mjs";

/** 페이지 로드 전에 타이머·rAF·오디오 노드 생성/종료를 추적하는 계측을 넣는다. */
async function installProbes(page) {
  await page.addInitScript(() => {
    const live = { intervals: new Set(), timeouts: new Set(), rafs: new Set() };
    const audio = { contexts: 0, contextsClosed: 0, oscillators: 0, oscillatorsStopped: 0, oscillatorsEnded: 0, lastStopAt: 0 };
    const stoppedOscillators = new WeakSet();
    window.__probe = { live, audio };

    const nativeSetInterval = window.setInterval.bind(window);
    const nativeClearInterval = window.clearInterval.bind(window);
    window.setInterval = (fn, ms, ...args) => {
      const id = nativeSetInterval(fn, ms, ...args);
      live.intervals.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      live.intervals.delete(id);
      return nativeClearInterval(id);
    };

    const nativeSetTimeout = window.setTimeout.bind(window);
    const nativeClearTimeout = window.clearTimeout.bind(window);
    window.setTimeout = (fn, ms, ...args) => {
      const id = nativeSetTimeout(
        (...a) => {
          live.timeouts.delete(id);
          if (typeof fn === "function") fn(...a);
        },
        ms,
        ...args,
      );
      live.timeouts.add(id);
      return id;
    };
    window.clearTimeout = (id) => {
      live.timeouts.delete(id);
      return nativeClearTimeout(id);
    };

    const nativeRaf = window.requestAnimationFrame.bind(window);
    const nativeCaf = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => {
      const id = nativeRaf((t) => {
        live.rafs.delete(id);
        fn(t);
      });
      live.rafs.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      live.rafs.delete(id);
      return nativeCaf(id);
    };

    const Ctx = window.AudioContext;
    if (Ctx) {
      const nativeCreateOsc = Ctx.prototype.createOscillator;
      Ctx.prototype.createOscillator = function (...args) {
        const osc = nativeCreateOsc.apply(this, args);
        window.__probe.ctx = this;
        audio.oscillators += 1;
        osc.addEventListener("ended", () => {
          audio.oscillatorsEnded += 1;
        });
        // 앱이 stop()을 불렀는지(앱의 책임). ended는 오디오 장치가 정상일 때만 오므로 별도로 센다.
        const nativeStop = osc.stop.bind(osc);
        osc.stop = (...stopArgs) => {
          if (!stoppedOscillators.has(osc)) {
            stoppedOscillators.add(osc);
            audio.oscillatorsStopped += 1;
          }
          if (typeof stopArgs[0] === "number") audio.lastStopAt = Math.max(audio.lastStopAt, stopArgs[0]);
          return nativeStop(...stopArgs);
        };
        return osc;
      };
      const nativeClose = Ctx.prototype.close;
      Ctx.prototype.close = function (...args) {
        audio.contextsClosed += 1;
        return nativeClose.apply(this, args);
      };
      window.AudioContext = class extends Ctx {
        constructor(...args) {
          super(...args);
          audio.contexts += 1;
        }
      };
    }
  });
}

/** 개발자 도구(CDP) DOM 카운터와 계측 값을 한 번에 읽는다. 읽기 전에 GC를 돌려 분리된 노드를 정리한다. */
async function readResources(page, cdp) {
  // 분리된 노드는 GC 직후에도 잠깐 남을 수 있어 두 번 돌린다. 그래도 남는 값은 expect.poll로 다시 읽어 판단한다.
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { documents, nodes, jsEventListeners } = await cdp.send("Memory.getDOMCounters");
  const probe = await page.evaluate(() => ({
    intervals: window.__probe.live.intervals.size,
    timeouts: window.__probe.live.timeouts.size,
    rafs: window.__probe.live.rafs.size,
    ...window.__probe.audio,
  }));
  return { documents, nodes, jsEventListeners, ...probe };
}

const MENU_ROUND_TRIPS = [
  ["menu-stories", "S11"],
  ["menu-mailbox", "S08"],
  ["menu-settings", "S10"],
  ["menu-safety", "S09"],
];

async function sceneRoundTrip(page, how) {
  await page.locator('[data-action="start-routine"]').click();
  await expect(screen(page, "S03")).toBeVisible();
  if (how === "abort") {
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="abort"]').click();
  }
  if (how === "escape") {
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await page.locator('[data-action="next"]').click();
    await page.keyboard.press("Escape");
  }
  if (how === "skip") {
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.locator('[data-action="skip"]').click();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S05")).toBeVisible();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await page.locator('[data-action="skip"]').click();
    await expect(screen(page, "S07")).toBeVisible();
    await page.locator('[data-action="skip"]').click();
  }
  if (how === "complete") {
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="next"]').click();
    await page.locator('[data-choice-id="pick-emo.makmak"]').click();
    await expect(screen(page, "S05")).toBeVisible();
    await page.locator('[data-action="next"]').click();
    await expect(screen(page, "S06")).toBeVisible();
    await page.locator('[data-action="step-now"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter");
    await page.locator('[data-action="letter-next"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "letter-enc");
    await page.locator('[data-action="farewell"]').click();
    await expect(screen(page, "S07")).toHaveAttribute("data-phase", "farewell");
    await page.locator('[data-action="finish-routine"]').click();
  }
  if (how === "relief") {
    await page.locator('[data-choice-id="relief-only"]').click();
    await expect(screen(page, "S05")).toHaveAttribute("data-entry", "relief");
    await page.keyboard.press("Escape");
  }
  if (how === "safety") {
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await page.locator("#safety-guide-btn").click();
    await expect(screen(page, "S09")).toBeVisible();
    await page.locator('[data-action="return"]').click();
    await expect(screen(page, "S04")).toBeVisible();
    await page.locator('[data-action="abort"]').click();
  }
  if (how === "crisis") {
    await page.locator('[data-choice-id="crisis-support"]').click();
    await expect(screen(page, "S09")).toHaveAttribute("data-origin", "crisis");
    await page.locator('[data-action="return"]').click();
  }
  await expect(screen(page, "S02")).toBeVisible();
}

async function menuRoundTrips(page) {
  for (const [action, target] of MENU_ROUND_TRIPS) {
    await page.locator(`[data-action="${action}"]`).click();
    await expect(screen(page, target)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();
  }
}

test.describe("QA12 자원 해제", () => {
  test("장면·메뉴 화면을 반복해서 오가도 리스너·타이머·DOM이 늘지 않는다 (RTN-05, NFR-06)", async ({ page, pageErrors }) => {
    test.setTimeout(120_000); // 왕복 36회(느린 개발 환경에서 30초를 넘김)
    await installProbes(page);
    await startAsReturningVisitor(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("HeapProfiler.enable");
    await cdp.send("Memory.getDOMCounters");

    // 첫 왕복은 지연 초기화(모듈·스타일 계산 등)가 끝나도록 기준선 이전에 한 번 수행한다.
    await sceneRoundTrip(page, "abort");
    await menuRoundTrips(page);
    await page.waitForTimeout(300);
    const baseline = await readResources(page, cdp);

    for (let i = 0; i < 4; i += 1) {
      for (const how of ["abort", "escape", "skip", "complete", "relief", "safety", "crisis"]) {
        await sceneRoundTrip(page, how);
      }
      await menuRoundTrips(page);
    }
    await page.waitForTimeout(300);

    // 누수라면 값이 기준선까지 내려오지 않아 시간 초과로 실패한다. 일시적인 값(GC 지연)만 허용한다.
    await expect
      .poll(async () => (await readResources(page, cdp)).nodes, { message: "DOM 노드 수", timeout: 8000 })
      .toBe(baseline.nodes);
    const after = await readResources(page, cdp);

    test.info().annotations.push({ type: "기준선", description: JSON.stringify(baseline) });
    test.info().annotations.push({ type: "반복 후", description: JSON.stringify(after) });

    expect(after.documents, "문서 수").toBe(baseline.documents);
    expect(after.jsEventListeners, "JS 이벤트 리스너 수").toBe(baseline.jsEventListeners);
    expect(after.intervals, "남은 setInterval").toBe(baseline.intervals);
    expect(after.timeouts, "남은 setTimeout").toBe(baseline.timeouts);
    expect(after.rafs, "남은 requestAnimationFrame").toBe(baseline.rafs);
    await expect(page.locator("#app-root section[data-screen-id]")).toHaveCount(1);
  });

  test("소리를 켠 채 장면에 들어갔다 나가면 재생 중인 소리 노드가 남지 않는다 (COMMON-01, RTN-05)", async ({ page, pageErrors }) => {
    await installProbes(page);
    await startAsReturningVisitor(page);

    await page.locator("#sound-toggle-btn").click();
    await expect(page.locator("#sound-toggle-btn")).toHaveAttribute("aria-pressed", "true");

    for (let i = 0; i < 6; i += 1) {
      await page.locator('[data-action="start-routine"]').click();
      await expect(screen(page, "S03")).toBeVisible();
      await page.locator('[data-situation-id="scene.career.myPath"]').click();
      await expect(screen(page, "S04")).toBeVisible();
      await page.locator('[data-action="next"]').click();
      // 효과음이 울리는 도중에 나간다
      await (i % 2 === 0 ? page.locator('[data-action="abort"]').click() : page.keyboard.press("Escape"));
      await expect(screen(page, "S02")).toBeVisible();
    }

    // 앱의 책임: 만든 오실레이터마다 stop()을 불렀다. 장치와 무관하게 결정적으로 검사한다.
    await expect
      .poll(() => page.evaluate(() => window.__probe.audio.oscillators - window.__probe.audio.oscillatorsStopped), {
        message: "stop()이 호출되지 않은 오실레이터",
        timeout: 3000,
      })
      .toBe(0);

    // ended 이벤트는 오디오 시계가 정지 시각을 지나야 온다. 헤드리스 Chrome에서 오디오 장치·렌더러가 멈추면
    // (같은 현상이 수정 전 main에서도 8회 중 2회 재현됨, TEST_REPORT) 시계가 멈춰 ended가 오지 않는다.
    // 시계가 정지 시각을 지났는데도 ended가 안 온 경우만 앱 결함으로 보고, 시계가 멈춘 경우는 환경 문제로 기록한다.
    const unfinished = () => page.evaluate(() => window.__probe.audio.oscillators - window.__probe.audio.oscillatorsEnded);
    const clockPassed = () =>
      page.evaluate(() => {
        const { ctx, audio } = window.__probe;
        return ctx.state === "running" && ctx.currentTime > audio.lastStopAt + 0.1;
      });
    const deadline = Date.now() + 4000;
    while ((await unfinished()) !== 0 && Date.now() < deadline) await page.waitForTimeout(100);
    if ((await unfinished()) !== 0) {
      if (await clockPassed()) {
        expect(await unfinished(), "시계가 정지 시각을 지났는데 끝나지 않은 오실레이터").toBe(0);
      }
      test.info().annotations.push({ type: "환경", description: "오디오 시계 정지로 ended 검사 건너뜀" });
    }
    // 오디오 장치 오류 메시지는 환경 문제로 보고 앱 오류 목록에서 뺀다. 그 밖의 오류는 그대로 실패로 센다.
    const DEVICE_ERROR = /AudioContext encountered an error from the audio device/;

    const audio = await page.evaluate(() => window.__probe.audio);
    test.info().annotations.push({ type: "오디오 계측", description: JSON.stringify(audio) });
    expect(audio.oscillators, "효과음이 실제로 재생됨(검사가 의미 있도록)").toBeGreaterThan(0);
    expect(audio.contexts, "AudioContext는 하나만 만든다").toBe(1);

    // 소리를 끄면 새 소리가 생기지 않는다
    await page.locator("#sound-toggle-btn").click();
    await expect(page.locator("#sound-toggle-btn")).toHaveAttribute("aria-pressed", "false");
    const before = (await page.evaluate(() => window.__probe.audio)).oscillators;
    await page.locator('[data-action="start-routine"]').click();
    await page.locator('[data-situation-id="scene.career.myPath"]').click();
    await page.locator('[data-action="next"]').click();
    await page.keyboard.press("Escape");
    await expect(screen(page, "S02")).toBeVisible();
    expect((await page.evaluate(() => window.__probe.audio)).oscillators, "소리 끔 상태에서 생성 없음").toBe(before);
    // 장치 오류가 검사 이후에 뒤늦게 알려진 경우도 같은 환경 문제로 본다(앱 오류는 그대로 남아 실패한다).
    pageErrors.splice(0, pageErrors.length, ...pageErrors.filter((e) => !DEVICE_ERROR.test(e)));
  });

  test("모션 줄임을 켜면 문서 상태와 버튼 표시가 바뀐다 (COMMON-02)", async ({ page, pageErrors }) => {
    await startAsReturningVisitor(page);
    const btn = page.locator("#motion-toggle-btn");
    await expect(btn).toHaveText("모션 보통");
    await btn.click();
    await expect(btn).toHaveText("모션 줄임");
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe("true");
  });

  test("시스템 모션 줄임 설정이면 처음부터 줄임 상태로 시작한다 (COMMON-02)", async ({ browser, baseURL, pageErrors: _ }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("gureum_v2_firstVisitDone", "true"));
    await page.goto("/");
    await expect(page.locator("#motion-toggle-btn")).toHaveText("모션 줄임");
    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe("true");
    await context.close();
  });
});
