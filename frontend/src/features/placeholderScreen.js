import { DEFAULT_USER_NAME } from "../core/state.js";

/**
 * 후속 Phase 구현 예정 화면(S05·S08·S10·S11)의 최소 연결 자리 (V2-P1-05).
 *
 * - SCREEN_DESIGN §1: S02 외 모든 화면에 "오두막으로" 버튼과 Escape 복귀를 둔다.
 * - S10(설정)은 SAFE-03(안전 안내 진입)과 기기 저장 데이터 삭제(→ S01, SCREEN_DESIGN §3.1)를 제공한다.
 */
export function createPlaceholderScreen({ screenId, badge, title, description, isSettings = false }) {
  return {
    mount({ container, scope, state, store, navigate }) {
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

      if (isSettings) {
        const safetyBtn = doc.createElement("button");
        safetyBtn.type = "button";
        safetyBtn.className = "btn btn-safety";
        safetyBtn.dataset.action = "open-safety";
        safetyBtn.textContent = "안전 안내";

        const clearBtn = doc.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "btn btn-ghost";
        clearBtn.dataset.action = "clear-device-data";
        clearBtn.textContent = "기기 저장 기록 지우고 첫 방문으로";

        scope.addEventListener(safetyBtn, "click", () => {
          navigate("S09", {
            origin: "S10-link",
            returnTo: { screenId: "S10", params: {} },
          });
        });

        scope.addEventListener(clearBtn, "click", () => {
          if (store) {
            store.clearAll();
          }
          state.set({
            userName: DEFAULT_USER_NAME,
            rememberName: false,
            firstVisitDone: false,
            lastExitReason: null,
            lastChoiceId: null,
          });
          navigate("S01");
        });

        actions.appendChild(safetyBtn);
        actions.appendChild(clearBtn);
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
          navigate("S02");
        }
      });
    },
  };
}
