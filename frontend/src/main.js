import { AppState, DEFAULT_USER_NAME } from "./core/state.js";
import { NavigationController } from "./core/navigation.js";
import { AudioManager } from "./audio/audioManager.js";
import { LocalStore, STORAGE_KEYS } from "./storage/localStore.js";
import { loadPrefs, loadRoutineRecords, savePrefs, saveRoutineRecords } from "./storage/routineMemoryStore.js";
import { ROUTINE_CONTENT } from "./content/routineContent.js";
import { createUiIcon } from "./content/uiIcons.js";
import { createFirstVisitScreen } from "./features/firstVisit.js";
import { createCabinHomeScreen } from "./features/cabinHome.js";
import { createWorryChoiceScreen } from "./features/worryChoice.js";
import { createScenePlayerScreen } from "./features/scenePlayer.js";
import { createReliefStepScreen } from "./features/routineRelief.js";
import { createOneStepScreen } from "./features/oneStep.js";
import { createLetterFarewellScreen } from "./features/letterFarewell.js";
import { createMailboxScreen } from "./features/mailbox.js";
import { createSafetyGuideScreen } from "./features/safetyGuide.js";
import { createSettingsScreen } from "./features/settingsScreen.js";
import { createPlaceholderScreen } from "./features/placeholderScreen.js";

/**
 * 구름에 기대 V2 프론트엔드 진입점 (V2-P1-03~05 · V2-P2-01).
 *
 * - 기기에 첫 방문 완료 표시(gureum_v2_firstVisitDone)가 없으면 S01, 있으면 S02에서 시작한다.
 * - 이름(gureum_v2_userName)은 사용자가 기억을 선택한 경우에만 기기 저장소에서 불러온다.
 * - V2-P0-15 확정(D-025): 이름(선택)·첫 방문 표시·편지·답장·활동 요약·모션 설정 6종만
 *   `gureum_v2_` 접두사로 기기 내 localStorage에 저장하며 서버로 전송하지 않는다.
 * - `soundEnabled`는 자동 재생 제한(COMMON-01) 준수를 위해 매 방문 꺼짐으로 시작한다.
 * - 전역 바의 소리·모션·도움받을 곳(S09)은 모든 화면에서 유지된다.
 */
export function bootstrapApp({ root, env = globalThis, storage = null, notificationConfig = null } = {}) {
  const doc = root.ownerDocument || env.document;
  const metaApiBase =
    typeof doc.querySelector === "function"
      ? doc.querySelector('meta[name="gureum-notification-api"]')?.getAttribute("content") || ""
      : "";
  const notificationApiBase =
    notificationConfig && typeof notificationConfig.apiBaseUrl === "string"
      ? notificationConfig.apiBaseUrl
      : metaApiBase;
  const notificationFetch =
    notificationConfig && typeof notificationConfig.fetchImpl === "function"
      ? notificationConfig.fetchImpl
      : null;
  const prefersReducedMotion =
    typeof env.matchMedia === "function"
      ? env.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const store = new LocalStore(storage);
  const savedName = store.get(STORAGE_KEYS.USER_NAME, null);
  const hasSavedName = typeof savedName === "string" && savedName.trim().length > 0;
  const firstVisitDone = store.get(STORAGE_KEYS.FIRST_VISIT_DONE, false) === true;
  const initialMemoryRecords = loadRoutineRecords(store);
  const savedPrefs = loadPrefs(store);
  const initialReducedMotion =
    typeof savedPrefs.reducedMotion === "boolean" ? savedPrefs.reducedMotion : prefersReducedMotion;

  const audio = new AudioManager(env);
  const state = new AppState({
    userName: hasSavedName ? savedName : DEFAULT_USER_NAME,
    rememberName: hasSavedName,
    firstVisitDone,
    soundEnabled: false,
    reducedMotion: initialReducedMotion,
    memoryRecords: initialMemoryRecords,
  });

  // memoryRecords가 변경될 때마다 LocalStore에 영속 동기화(V2-P0-15, 빈 초기 상태면 키 제거)
  let lastPersistedRecords = initialMemoryRecords;
  const unsubscribeRecords = state.subscribe((next) => {
    if (next.memoryRecords !== lastPersistedRecords) {
      lastPersistedRecords = next.memoryRecords;
      saveRoutineRecords(store, next.memoryRecords);
    }
  });

  // 전역 헤더 컨트롤 (S02 전용 설정 / 소리 / 모션 감소 / 도움받을 곳)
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
    const nextReduced = !state.get("reducedMotion");
    state.set({ reducedMotion: nextReduced });
    savePrefs(store, { reducedMotion: nextReduced });
    syncGlobalControls();
  };

  if (soundBtn) {
    soundBtn.addEventListener("click", onSoundClick);
  }
  if (motionBtn) {
    motionBtn.addEventListener("click", onMotionClick);
  }

  syncGlobalControls();

  // 화면 코드가 state의 소리·모션 값을 바꾸면(예: S10 전체 삭제) 전역 바를 즉시 동기화한다.
  let syncedSound = state.get("soundEnabled");
  let syncedMotion = state.get("reducedMotion");
  const unsubscribeControls = state.subscribe((next) => {
    if (next.soundEnabled !== syncedSound || next.reducedMotion !== syncedMotion) {
      syncedSound = next.soundEnabled;
      syncedMotion = next.reducedMotion;
      syncGlobalControls();
    }
  });

  const navigation = new NavigationController({
    container: root,
    screens: {
      S01: createFirstVisitScreen(),
      S02: createCabinHomeScreen(),
      S03: createWorryChoiceScreen(ROUTINE_CONTENT),
      S04: createScenePlayerScreen(ROUTINE_CONTENT, { screenId: "S04" }),
      S05: createReliefStepScreen(ROUTINE_CONTENT),
      S06: createOneStepScreen(ROUTINE_CONTENT),
      S07: createLetterFarewellScreen(ROUTINE_CONTENT),
      S08: createMailboxScreen(),
      S09: createSafetyGuideScreen(),
      S10: createSettingsScreen({
        notificationApiBase,
        fetchImpl: notificationFetch,
      }),
      S11: createPlaceholderScreen({
        screenId: "S11",
        badge: "친구들의 이야기",
        title: "친구들의 이야기",
        description: "별둥, 버몽, 잎콩이 들려줄 작은 이야기들을 차근차근 준비하고 있어요.",
      }),
    },
    context: { state, audio, store, env, defaults: { reducedMotion: prefersReducedMotion } },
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
      unsubscribeRecords();
      unsubscribeControls();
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
