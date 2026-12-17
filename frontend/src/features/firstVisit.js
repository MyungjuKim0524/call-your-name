import { createCharacterElement, CHARACTERS } from "../content/characters.js";
import { DEFAULT_USER_NAME, normalizeUserName } from "../core/state.js";
import { STORAGE_KEYS } from "../storage/localStore.js";

/**
 * S01 첫 방문 화면 (V2-P1-05, PRD ONB-01~04, SCREEN_DESIGN §1·§3·§4).
 *
 * - 1단계: 오프닝(「구름에 기대」), 이름 입력, 이름 기억 선택(저장 없이 진행 가능), 소개 건너뛰기
 * - 2단계: 오두막·친구 3총사 소개, 서비스 성격 안내 + 안전 안내(S09) 진입, 첫 루틴 연결
 * - 모든 텍스트와 이름은 textContent로만 렌더한다.
 */
export function createFirstVisitScreen() {
  return {
    mount({ container, scope, state, audio, store, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;

      let currentStep = params.step === "intro" ? "intro" : "name";
      let draftName =
        typeof params.draftName === "string"
          ? params.draftName
          : state.get("userName") === DEFAULT_USER_NAME
            ? ""
            : state.get("userName");
      let rememberName =
        typeof params.rememberName === "boolean"
          ? params.rememberName
          : Boolean(state.get("rememberName"));

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          step: currentStep,
          draftName,
          rememberName,
        }));
      }

      const section = doc.createElement("section");
      section.className = "screen first-visit";
      section.setAttribute("aria-label", "첫 방문 안내");
      section.dataset.screenId = "S01";

      // 상단 바: 배지 + 소개 건너뛰기 + 오두막으로 (SCREEN_DESIGN §1)
      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.dataset.role = "badge";

      const topControls = doc.createElement("div");
      topControls.className = "scene-controls";

      const skipIntroTopBtn = doc.createElement("button");
      skipIntroTopBtn.type = "button";
      skipIntroTopBtn.className = "btn btn-ghost";
      skipIntroTopBtn.dataset.action = "skip-intro";
      skipIntroTopBtn.textContent = "소개 건너뛰기";

      const goHomeBtn = doc.createElement("button");
      goHomeBtn.type = "button";
      goHomeBtn.className = "btn btn-ghost";
      goHomeBtn.dataset.action = "go-home";
      goHomeBtn.textContent = "오두막으로";

      topControls.appendChild(skipIntroTopBtn);
      topControls.appendChild(goHomeBtn);
      topBar.appendChild(badgeEl);
      topBar.appendChild(topControls);
      section.appendChild(topBar);

      const bodyEl = doc.createElement("div");
      bodyEl.className = "first-visit-body";
      bodyEl.dataset.role = "body";
      section.appendChild(bodyEl);

      container.appendChild(section);

      const commitNamePreference = () => {
        const normalized = normalizeUserName(draftName);
        state.set({
          userName: normalized,
          rememberName,
        });
        if (store) {
          // 기본 호칭('친구')은 사용자가 입력한 이름이 아니므로 저장하지 않는다(SECURITY V2 기기 내 데이터 정책).
          if (rememberName && normalized !== DEFAULT_USER_NAME) {
            store.set(STORAGE_KEYS.USER_NAME, normalized);
          } else {
            store.remove(STORAGE_KEYS.USER_NAME);
          }
        }
        return normalized;
      };

      const finishFirstVisit = (targetScreen) => {
        commitNamePreference();
        state.set({ firstVisitDone: true });
        if (store) {
          store.set(STORAGE_KEYS.FIRST_VISIT_DONE, true);
        }
        navigate(targetScreen);
      };

      let stepScopeListeners = [];
      const clearStepListeners = () => {
        for (const off of stepScopeListeners) off();
        stepScopeListeners = [];
      };
      scope.addDisposer(clearStepListeners);

      const bindStepListener = (target, type, fn) => {
        target.addEventListener(type, fn);
        stepScopeListeners.push(() => target.removeEventListener(type, fn));
      };

      const renderStep = () => {
        clearStepListeners();
        bodyEl.replaceChildren();
        section.dataset.step = currentStep;

        if (currentStep === "name") {
          badgeEl.textContent = "S01 · 첫 방문 (1/2)";

          const heading = doc.createElement("h1");
          heading.className = "cabin-title";
          heading.textContent = "구름에 기대";

          const lead = doc.createElement("p");
          lead.className = "cabin-greeting";
          lead.textContent = "구름 위 작은 오두막에 잠시 들러 숨을 고르고 가는 곳이에요.";

          const form = doc.createElement("form");
          form.className = "name-form";

          const label = doc.createElement("label");
          label.className = "name-label";
          label.setAttribute("for", "s01-name-input");
          label.textContent = "불리고 싶은 이름 (비워 두면 '친구'로 불러 줘)";

          const inputRow = doc.createElement("div");
          inputRow.className = "name-input-row";

          const nameInput = doc.createElement("input");
          nameInput.id = "s01-name-input";
          nameInput.type = "text";
          nameInput.maxLength = 20;
          nameInput.autocomplete = "off";
          nameInput.placeholder = "예: 지민 (입력한 이름은 기기에서만 써요)";
          nameInput.value = draftName;

          inputRow.appendChild(nameInput);

          const rememberRow = doc.createElement("div");
          rememberRow.className = "remember-row";

          const rememberLabel = doc.createElement("label");
          rememberLabel.className = "remember-label";
          rememberLabel.setAttribute("for", "s01-remember-name");

          const rememberCheckbox = doc.createElement("input");
          rememberCheckbox.id = "s01-remember-name";
          rememberCheckbox.type = "checkbox";
          rememberCheckbox.checked = rememberName;

          const rememberText = doc.createElement("span");
          rememberText.textContent = "이 기기에 이름 기억하기 (선택 · 저장하지 않아도 진행할 수 있어요)";

          rememberLabel.appendChild(rememberCheckbox);
          rememberLabel.appendChild(rememberText);
          rememberRow.appendChild(rememberLabel);

          const actions = doc.createElement("div");
          actions.className = "step-actions";

          const nextBtn = doc.createElement("button");
          nextBtn.type = "submit";
          nextBtn.className = "btn btn-primary";
          nextBtn.dataset.action = "next-step";
          nextBtn.textContent = "오두막과 친구들 만나기";

          const skipBtn = doc.createElement("button");
          skipBtn.type = "button";
          skipBtn.className = "btn btn-secondary";
          skipBtn.dataset.action = "skip-intro-inline";
          skipBtn.textContent = "소개 건너뛰고 오두막으로";

          actions.appendChild(nextBtn);
          actions.appendChild(skipBtn);

          form.appendChild(label);
          form.appendChild(inputRow);
          form.appendChild(rememberRow);
          form.appendChild(actions);

          bodyEl.appendChild(heading);
          bodyEl.appendChild(lead);
          bodyEl.appendChild(form);

          bindStepListener(nameInput, "input", () => {
            draftName = nameInput.value;
          });

          bindStepListener(rememberCheckbox, "change", () => {
            rememberName = Boolean(rememberCheckbox.checked);
          });

          bindStepListener(form, "submit", (event) => {
            event.preventDefault();
            draftName = nameInput.value;
            rememberName = Boolean(rememberCheckbox.checked);
            commitNamePreference();
            audio.playChime(["E5", "G5"]);
            currentStep = "intro";
            renderStep();
          });

          bindStepListener(skipBtn, "click", () => {
            draftName = nameInput.value;
            rememberName = Boolean(rememberCheckbox.checked);
            audio.playChime(["G4", "B4"]);
            finishFirstVisit("S02");
          });
          return;
        }

        // 2단계: 오두막·친구 소개 + 서비스 성격 안내 + 첫 루틴 연결
        badgeEl.textContent = "S01 · 첫 방문 (2/2)";
        const displayName = normalizeUserName(draftName || state.get("userName"));

        const heading = doc.createElement("h1");
        heading.className = "cabin-title";
        heading.dataset.role = "intro-greeting";
        heading.textContent = `${displayName}, 오두막에 잘 왔어.`;

        const introBox = doc.createElement("div");
        introBox.className = "intro-box";

        const cabinDesc = doc.createElement("p");
        cabinDesc.textContent =
          "이 오두막은 하루 끝에 잠시 쉬어 가는 곳이에요. 쉬고 나서 문을 열면 다시 내 일상으로 돌아갈 수 있어요.";

        const friendsDesc = doc.createElement("p");
        friendsDesc.textContent =
          "오두막을 지키는 강아지 친구 셋이 이름을 불러 맞이하고 이야기를 들어 줘요.";

        introBox.appendChild(cabinDesc);
        introBox.appendChild(friendsDesc);

        const castRow = doc.createElement("div");
        castRow.className = "character-stage character-stage--intro";
        for (const characterId of Object.keys(CHARACTERS)) {
          castRow.appendChild(createCharacterElement(doc, characterId, { pose: "greet" }));
        }

        // ONB-03: 서비스 성격 안내 + 안전 안내 진입 경로
        const serviceNotice = doc.createElement("div");
        serviceNotice.className = "service-notice";
        serviceNotice.dataset.role = "service-notice";

        const noticeTitle = doc.createElement("p");
        noticeTitle.className = "service-notice-title";
        noticeTitle.textContent = "서비스 성격 안내";

        const noticeBody = doc.createElement("p");
        noticeBody.textContent =
          "「구름에 기대」는 하루를 돌아보는 일상 쉼터이며 의료·심리 상담이나 치료가 아닙니다. 입력한 이름은 기기 밖으로 보내지 않습니다.";

        const safetyLinkBtn = doc.createElement("button");
        safetyLinkBtn.type = "button";
        safetyLinkBtn.className = "btn btn-ghost text-link-btn";
        safetyLinkBtn.dataset.action = "open-safety";
        safetyLinkBtn.textContent = "안전 안내 보기";

        serviceNotice.appendChild(noticeTitle);
        serviceNotice.appendChild(noticeBody);
        serviceNotice.appendChild(safetyLinkBtn);

        const actions = doc.createElement("div");
        actions.className = "step-actions";

        const startRoutineBtn = doc.createElement("button");
        startRoutineBtn.type = "button";
        startRoutineBtn.className = "btn btn-primary";
        startRoutineBtn.dataset.action = "start-first-routine";
        startRoutineBtn.textContent = "첫 이야기 시작하기";

        const backBtn = doc.createElement("button");
        backBtn.type = "button";
        backBtn.className = "btn btn-secondary";
        backBtn.dataset.action = "prev-step";
        backBtn.textContent = "이름 다시 적기";

        actions.appendChild(startRoutineBtn);
        actions.appendChild(backBtn);

        bodyEl.appendChild(heading);
        bodyEl.appendChild(introBox);
        bodyEl.appendChild(castRow);
        bodyEl.appendChild(serviceNotice);
        bodyEl.appendChild(actions);

        bindStepListener(safetyLinkBtn, "click", () => {
          navigate("S09", {
            origin: "S01-notice",
            returnTo: {
              screenId: "S01",
              params: { step: "intro", draftName, rememberName },
            },
          });
        });

        bindStepListener(startRoutineBtn, "click", () => {
          audio.playChime(["C5", "E5", "G5"]);
          finishFirstVisit("S04-sample");
        });

        bindStepListener(backBtn, "click", () => {
          currentStep = "name";
          renderStep();
        });
      };

      scope.addEventListener(skipIntroTopBtn, "click", () => {
        audio.playChime(["G4", "B4"]);
        finishFirstVisit("S02");
      });

      scope.addEventListener(goHomeBtn, "click", () => {
        finishFirstVisit("S02");
      });

      // 키보드 접근성: S02 외 화면에서 Escape는 오두막(S02) 복귀 (SCREEN_DESIGN §1)
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          finishFirstVisit("S02");
        }
      });

      renderStep();
    },
  };
}
