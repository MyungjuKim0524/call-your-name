import { AppState } from "./core/state.js";
import { NavigationController } from "./core/navigation.js";
import { AudioManager } from "./audio/audioManager.js";
import { LocalStore } from "./storage/localStore.js";
import { SAMPLE_SCENARIO_A } from "./content/sampleScenario.js";
import { createCabinHomeScreen } from "./features/cabinHome.js";
import { createScenePlayerScreen } from "./features/scenePlayer.js";

/**
 * 구름에 기대 V2 프론트엔드 진입점 (Phase 1 골격, V2-P1-03).
 */
export function bootstrapApp({ root, env = globalThis } = {}) {
  const doc = root.ownerDocument || env.document;
  const prefersReducedMotion =
    typeof env.matchMedia === "function"
      ? env.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const store = new LocalStore();
  const audio = new AudioManager(env);
  const state = new AppState({
    soundEnabled: false,
    reducedMotion: prefersReducedMotion,
  });

  // 전역 헤더 컨트롤 (소리 / 모션 감소)
  const soundBtn = doc.getElementById("sound-toggle-btn");
  const motionBtn = doc.getElementById("motion-toggle-btn");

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

  if (soundBtn) {
    soundBtn.addEventListener("click", () => {
      const nextSound = audio.toggle();
      state.set({ soundEnabled: nextSound });
      if (nextSound) {
        audio.playChime(["E5", "G5"]);
      }
      syncGlobalControls();
    });
  }

  if (motionBtn) {
    motionBtn.addEventListener("click", () => {
      state.set({ reducedMotion: !state.get("reducedMotion") });
      syncGlobalControls();
    });
  }

  syncGlobalControls();

  const navigation = new NavigationController({
    container: root,
    screens: {
      S02: createCabinHomeScreen(),
      "S04-sample": createScenePlayerScreen(SAMPLE_SCENARIO_A),
    },
    context: { state, audio, store },
    env,
  });

  navigation.navigate("S02");

  return {
    state,
    audio,
    store,
    navigation,
    destroy: () => {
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
