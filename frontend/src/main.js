import { AppState, DEFAULT_USER_NAME } from "./core/state.js";
import { NavigationController } from "./core/navigation.js";
import { AudioManager } from "./audio/audioManager.js";
import { LocalStore, STORAGE_KEYS } from "./storage/localStore.js";
import { SAMPLE_SCENARIO_A } from "./content/sampleScenario.js";
import { createUiIcon } from "./content/uiIcons.js";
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

  // 전역 헤더 컨트롤 (S02 전용 설정 / 소리 / 모션 감소 / 안전 안내)
  const settingsBtn = typeof doc.getElementById === "function" ? doc.getElementById("settings-nav-btn") : null;
  const soundBtn = typeof doc.getElementById === "function" ? doc.getElementById("sound-toggle-btn") : null;
  const motionBtn = typeof doc.getElementById === "function" ? doc.getElementById("motion-toggle-btn") : null;
  const safetyBtn = typeof doc.getElementById === "function" ? doc.getElementById("safety-guide-btn") : null;

  const syncIconBarButton = (btn, text, iconName) => {
    btn.setAttribute("aria-label", text);
    btn.setAttribute("title", text);
    const iconSlot = typeof btn.querySelector === "function" ? btn.querySelector(".bar-btn-icon-slot") : null;
    const srEl = typeof btn.querySelector === "function" ? btn.querySelector(".bar-btn-sr") : null;
    if (iconSlot && typeof iconSlot.replaceChildren === "function") {
      iconSlot.replaceChildren(createUiIcon(doc, iconName));
    }
    if (srEl) {
      srEl.textContent = text;
    } else {
      btn.textContent = text;
    }
  };

  const syncGlobalControls = () => {
    const soundOn = state.get("soundEnabled");
    const motionReduced = state.get("reducedMotion");

    if (soundBtn) {
      soundBtn.setAttribute("aria-pressed", String(soundOn));
      syncIconBarButton(soundBtn, soundOn ? "소리 켜짐" : "소리 꺼짐", soundOn ? "soundOn" : "soundOff");
    }
    if (motionBtn) {
      motionBtn.setAttribute("aria-pressed", String(motionReduced));
      syncIconBarButton(motionBtn, motionReduced ? "모션 줄임" : "모션 보통", motionReduced ? "motionOff" : "motionOn");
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
        badge: "잠시 쉬어가기",
        title: "그냥 쉬러 왔어",
        description: "마음이 복잡할 때 잠시 숨을 고를 수 있는 쉬어가기 공간을 준비하고 있어요.",
      }),
      S08: createPlaceholderScreen({
        screenId: "S08",
        badge: "우편함",
        title: "우편함",
        description: "친구들이 남긴 편지와 다음 날 도착하는 답장을 모아 둘 우편함을 준비하고 있어요.",
      }),
      S09: createSafetyGuideScreen(),
      S10: createPlaceholderScreen({
        screenId: "S10",
        badge: "설정",
        title: "설정",
        description: "기기에 저장된 기록을 지우거나 안전 안내를 확인할 수 있어요. 알림 시각 설정은 차근차근 준비하고 있어요.",
        isSettings: true,
      }),
      S11: createPlaceholderScreen({
        screenId: "S11",
        badge: "친구들의 이야기",
        title: "친구들의 이야기",
        description: "반짝이, 포근이, 토닥이가 들려줄 작은 이야기들을 차근차근 준비하고 있어요.",
      }),
    },
    context: { state, audio, store },
    env,
  });

  const syncScreenChrome = (screenId) => {
    // 설정 버튼은 S02 바에만 둔다 (D-021, SCREEN_DESIGN §6.3 L03·§6.5).
    if (settingsBtn) {
      settingsBtn.hidden = screenId !== "S02";
    }
    if (doc.documentElement) {
      doc.documentElement.dataset.screenId = screenId || "";
    }
  };

  navigation.onNavigate(({ screenId }) => {
    syncScreenChrome(screenId);
  });

  const onSettingsClick = () => {
    if (navigation.currentScreenId !== "S02") return;
    navigation.navigate("S10", {});
  };

  const onSafetyClick = () => {
    if (navigation.currentScreenId === "S09") return;
    const returnTo = navigation.getCurrentSnapshot();
    navigation.navigate("S09", {
      origin: "global-bar",
      returnTo,
    });
  };

  if (settingsBtn) {
    settingsBtn.addEventListener("click", onSettingsClick);
  }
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
      if (settingsBtn) settingsBtn.removeEventListener("click", onSettingsClick);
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
