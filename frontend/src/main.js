import { AppState, DEFAULT_USER_NAME } from "./core/state.js";
import { NavigationController } from "./core/navigation.js";
import { AudioManager } from "./audio/audioManager.js";
import { LocalStore, STORAGE_KEYS } from "./storage/localStore.js";
import { SAMPLE_SCENARIO_A } from "./content/sampleScenario.js";
import { createFirstVisitScreen } from "./features/firstVisit.js";
import { createCabinHomeScreen } from "./features/cabinHome.js";
import { createScenePlayerScreen } from "./features/scenePlayer.js";
import { createSafetyGuideScreen } from "./features/safetyGuide.js";
import { createPlaceholderScreen } from "./features/placeholderScreen.js";

/**
 * 구름에 기대 V2 프론트엔드 진입점 (V2-P1-03 · V2-P1-04 · V2-P1-05).
 *
 * - 기기에 첫 방문 완료 표시(gureum_v2_firstVisitDone)가 없으면 S01, 있으면 S02에서 시작한다.
 * - 이름(gureum_v2_userName)은 사용자가 기억을 선택한 경우에만 기기 저장소에서 불러온다.
 * - 전역 바의 소리·모션·안전 안내(S09)는 모든 화면에서 유지된다.
 */
export function bootstrapApp({ root, env = globalThis, storage = null } = {}) {
  const doc = root.ownerDocument || env.document;
  const prefersReducedMotion =
    typeof env.matchMedia === "function"
      ? env.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const store = new LocalStore(storage);
  const savedName = store.get(STORAGE_KEYS.USER_NAME, null);
  const hasSavedName = typeof savedName === "string" && savedName.trim().length > 0;
  const firstVisitDone = store.get(STORAGE_KEYS.FIRST_VISIT_DONE, false) === true;

  const audio = new AudioManager(env);
  const state = new AppState({
    userName: hasSavedName ? savedName : DEFAULT_USER_NAME,
    rememberName: hasSavedName,
    firstVisitDone,
    soundEnabled: false,
    reducedMotion: prefersReducedMotion,
  });

  // 전역 헤더 컨트롤 (소리 / 모션 감소 / 안전 안내)
  const soundBtn = typeof doc.getElementById === "function" ? doc.getElementById("sound-toggle-btn") : null;
  const motionBtn = typeof doc.getElementById === "function" ? doc.getElementById("motion-toggle-btn") : null;
  const safetyBtn = typeof doc.getElementById === "function" ? doc.getElementById("safety-guide-btn") : null;

  const syncGlobalControls = () => {
    const soundOn = state.get("soundEnabled");
    const motionReduced = state.get("reducedMotion");

    if (soundBtn) {
      soundBtn.setAttribute("aria-pressed", String(soundOn));
      soundBtn.textContent = soundOn ? "소리 켜짐" : "소리 꺼짐";
    }
    if (motionBtn) {
      motionBtn.setAttribute("aria-pressed", String(motionReduced));
      motionBtn.textContent = motionReduced ? "모션 줄임" : "모션 보통";
    }
    if (doc.documentElement) {
      doc.documentElement.dataset.reducedMotion = String(motionReduced);
    }
  };

  const onSoundClick = () => {
    const nextSound = audio.toggle();
    state.set({ soundEnabled: nextSound });
    if (nextSound) {
      audio.playChime(["E5", "G5"]);
    }
    syncGlobalControls();
  };

  const onMotionClick = () => {
    state.set({ reducedMotion: !state.get("reducedMotion") });
    syncGlobalControls();
  };

  if (soundBtn) {
    soundBtn.addEventListener("click", onSoundClick);
  }
  if (motionBtn) {
    motionBtn.addEventListener("click", onMotionClick);
  }

  syncGlobalControls();

  const navigation = new NavigationController({
    container: root,
    screens: {
      S01: createFirstVisitScreen(),
      S02: createCabinHomeScreen(),
      "S04-sample": createScenePlayerScreen(SAMPLE_SCENARIO_A),
      S05: createPlaceholderScreen({
        screenId: "S05",
        badge: "S05 · 덜어내기",
        title: "그냥 쉬러 왔어",
        description: "감정에 맞춘 짧은 덜어내기 인터랙션은 Phase 4에서 연결될 예정입니다.",
      }),
      S08: createPlaceholderScreen({
        screenId: "S08",
        badge: "S08 · 우편함",
        title: "우편함",
        description: "편지와 다음 날 답장을 모아 보는 우편함은 Phase 4에서 연결될 예정입니다.",
      }),
      S09: createSafetyGuideScreen(),
      S10: createPlaceholderScreen({
        screenId: "S10",
        badge: "S10 · 설정",
        title: "설정",
        description: "알림 시각 설정은 Phase 3에서, 기기 데이터 정책 확정은 V2-P0-15에서 연결될 예정입니다.",
        isSettings: true,
      }),
      S11: createPlaceholderScreen({
        screenId: "S11",
        badge: "S11 · 친구들의 이야기",
        title: "친구들의 이야기",
        description: "오두막 친구들의 이야기는 Phase 4에서 연결될 예정입니다.",
      }),
    },
    context: { state, audio, store },
    env,
  });

  const onSafetyClick = () => {
    if (navigation.currentScreenId === "S09") return;
    const returnTo = navigation.getCurrentSnapshot();
    navigation.navigate("S09", {
      origin: "global-bar",
      returnTo,
    });
  };

  if (safetyBtn) {
    safetyBtn.addEventListener("click", onSafetyClick);
  }

  navigation.navigate(firstVisitDone ? "S02" : "S01");

  return {
    state,
    audio,
    store,
    navigation,
    destroy: () => {
      if (soundBtn) soundBtn.removeEventListener("click", onSoundClick);
      if (motionBtn) motionBtn.removeEventListener("click", onMotionClick);
      if (safetyBtn) safetyBtn.removeEventListener("click", onSafetyClick);
      navigation.destroy();
      audio.dispose();
    },
  };
}

if (typeof document !== "undefined") {
  const rootEl = document.getElementById("app-root");
  if (rootEl) {
    bootstrapApp({ root: rootEl, env: window });
  }
}
