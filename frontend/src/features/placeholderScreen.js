import { DEFAULT_USER_NAME } from "../core/state.js";
import { createInitialMemoryRecords } from "../core/routineDomain.js";

/**
 * 후속 Phase 구현 예정 화면(S05·S08·S10·S11)의 최소 연결 자리 (V2-P1-05).
 *
 * - SCREEN_DESIGN §1: S02 외 모든 화면에 "오두막으로" 버튼과 Escape 복귀를 둔다.
 * - S10(설정)은 SAFE-03(도움받을 곳 진입)과 기기 저장 데이터 삭제(→ S01, SCREEN_DESIGN §3.1)를 제공한다.
 */
export function createPlaceholderScreen({ screenId, badge, title, description, isSettings = false }) {
  return {
    mount({ container, scope, state, store, audio, defaults, navigate }) {
      const doc = container.ownerDocument || globalThis.document;

      const section = doc.createElement("section");
      section.className = "screen placeholder-screen";
      section.setAttribute("aria-label", title);
      section.dataset.screenId = screenId;

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = badge;

      const goHomeBtn = doc.createElement("button");
      goHomeBtn.type = "button";
      goHomeBtn.className = "topbar-btn";
      goHomeBtn.dataset.action = "go-home";

      const goHomePill = doc.createElement("span");
      goHomePill.className = "topbar-pill";
      goHomePill.textContent = "오두막으로";
      goHomeBtn.appendChild(goHomePill);

      topBar.appendChild(badgeEl);
      topBar.appendChild(goHomeBtn);
      section.appendChild(topBar);

      const heading = doc.createElement("h1");
      heading.className = "cabin-title";
      heading.textContent = title;

      const noticeCard = doc.createElement("div");
      noticeCard.className = "notice-card";

      const descEl = doc.createElement("p");
      descEl.textContent = description;
      noticeCard.appendChild(descEl);

      section.appendChild(heading);
      section.appendChild(noticeCard);

      const actions = doc.createElement("div");
      actions.className = "step-actions";

      let confirmBox = null;
      let clearTriggerBtn = null;
      let isConfirmOpen = false;

      if (isSettings) {
        const safetyBtn = doc.createElement("button");
        safetyBtn.type = "button";
        safetyBtn.className = "btn btn-safety";
        safetyBtn.dataset.action = "open-safety";
        safetyBtn.textContent = "도움받을 곳";

        const clearBtn = doc.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "btn btn-ghost";
        clearBtn.dataset.action = "clear-device-data";
        clearBtn.textContent = "기기 저장 기록 지우고 첫 방문으로";
        clearTriggerBtn = clearBtn;

        confirmBox = doc.createElement("div");
        confirmBox.className = "settings-confirm-card notice-card";
        confirmBox.dataset.role = "delete-confirm";
        confirmBox.setAttribute("role", "alertdialog");
        confirmBox.setAttribute("aria-label", "저장 기록 삭제 확인");
        confirmBox.hidden = true;

        const confirmText = doc.createElement("p");
        confirmText.className = "settings-confirm-text";
        confirmText.textContent = "저장된 이름, 편지, 답장, 기록이 모두 지워져요. 되돌릴 수 없어요.";

        const confirmActions = doc.createElement("div");
        confirmActions.className = "settings-confirm-actions";

        const cancelDeleteBtn = doc.createElement("button");
        cancelDeleteBtn.type = "button";
        cancelDeleteBtn.className = "btn btn-secondary";
        cancelDeleteBtn.dataset.action = "cancel-clear-device-data";
        cancelDeleteBtn.textContent = "취소";

        const confirmDeleteBtn = doc.createElement("button");
        confirmDeleteBtn.type = "button";
        confirmDeleteBtn.className = "btn btn-ghost";
        confirmDeleteBtn.dataset.action = "confirm-clear-device-data";
        confirmDeleteBtn.textContent = "정말 지우기";

        confirmActions.appendChild(cancelDeleteBtn);
        confirmActions.appendChild(confirmDeleteBtn);
        confirmBox.appendChild(confirmText);
        confirmBox.appendChild(confirmActions);

        const closeConfirm = () => {
          isConfirmOpen = false;
          confirmBox.hidden = true;
          clearBtn.hidden = false;
          if (typeof clearBtn.focus === "function") clearBtn.focus();
        };

        scope.addEventListener(safetyBtn, "click", () => {
          navigate("S09", {
            origin: "S10-link",
            returnTo: { screenId: "S10", params: {} },
          });
        });

        scope.addEventListener(clearBtn, "click", () => {
          isConfirmOpen = true;
          clearBtn.hidden = true;
          confirmBox.hidden = false;
          if (typeof cancelDeleteBtn.focus === "function") cancelDeleteBtn.focus();
        });

        scope.addEventListener(cancelDeleteBtn, "click", closeConfirm);

        scope.addEventListener(confirmDeleteBtn, "click", () => {
          if (store) {
            store.clearAll();
          }
          // 저장소가 비었으므로 메모리의 모션·소리 설정도 기본값으로 되돌린다(LTR-08).
          // 전역 바 UI·data-reduced-motion은 main.js가 state 구독으로 즉시 동기화한다.
          if (audio && typeof audio.setEnabled === "function") {
            audio.setEnabled(false);
          }
          if (audio && typeof audio.stopAll === "function") {
            audio.stopAll();
          }
          state.set({
            soundEnabled: false,
            reducedMotion: Boolean(defaults && defaults.reducedMotion),
            userName: DEFAULT_USER_NAME,
            rememberName: false,
            firstVisitDone: false,
            lastExitReason: null,
            lastChoiceId: null,
            memoryRecords: createInitialMemoryRecords(),
            routineVariationSeed: 0,
            routineSessionSeq: 0,
          });
          navigate("S01");
        });

        actions.appendChild(safetyBtn);
        actions.appendChild(clearBtn);
        section.appendChild(confirmBox);
      }

      const backHomeBtn = doc.createElement("button");
      backHomeBtn.type = "button";
      backHomeBtn.className = "btn btn-primary";
      backHomeBtn.dataset.action = "back-home";
      backHomeBtn.textContent = "오두막으로 돌아가기";

      scope.addEventListener(backHomeBtn, "click", () => navigate("S02"));
      actions.appendChild(backHomeBtn);
      section.appendChild(actions);

      container.appendChild(section);

      scope.addEventListener(goHomeBtn, "click", () => navigate("S02"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          if (isConfirmOpen && confirmBox) {
            isConfirmOpen = false;
            confirmBox.hidden = true;
            if (clearTriggerBtn) {
              clearTriggerBtn.hidden = false;
              if (typeof clearTriggerBtn.focus === "function") clearTriggerBtn.focus();
            }
            return;
          }
          navigate("S02");
        }
      });
    },
  };
}
