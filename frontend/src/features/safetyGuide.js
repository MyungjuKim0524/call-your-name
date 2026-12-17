/**
 * S09 안전 안내 임시 화면 (V2-P1-05, SCREEN_DESIGN §1·§4, SAFE-03).
 *
 * - 실제 고정 안내 문구와 공공 상담 연락처는 V2-P0-06 확정 전이므로 지어내지 않고
 *   임시 안내까지만 표시한다.
 * - 전역 바 또는 S01 성격 안내 링크에서 진입한 경우 "돌아가기"로 직전 화면과 단계를 복원한다.
 * - 위기 선택지(origin: "crisis")에서 진입한 경우 "돌아가기"는 S02로 이동한다.
 */
export function createSafetyGuideScreen() {
  return {
    mount({ container, scope, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;

      const section = doc.createElement("section");
      section.className = "screen safety-screen";
      section.setAttribute("aria-label", "안전 안내");
      section.dataset.screenId = "S09";
      if (params.origin) {
        section.dataset.origin = params.origin;
      }

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badge = doc.createElement("span");
      badge.className = "scene-badge";
      badge.textContent = "S09 · 안전 안내";

      const goHomeBtn = doc.createElement("button");
      goHomeBtn.type = "button";
      goHomeBtn.className = "btn btn-ghost";
      goHomeBtn.dataset.action = "go-home";
      goHomeBtn.textContent = "오두막으로";

      topBar.appendChild(badge);
      topBar.appendChild(goHomeBtn);
      section.appendChild(topBar);

      const title = doc.createElement("h1");
      title.className = "cabin-title";
      title.textContent = "안전 안내 (준비 중)";

      const noticeCard = doc.createElement("div");
      noticeCard.className = "notice-card";

      const p1 = doc.createElement("p");
      p1.textContent =
        "안전 안내 고정 문구와 공공 상담 연락처는 공식 출처 확인(V2-P0-06)을 마친 뒤 이 화면에 반영됩니다.";

      const p2 = doc.createElement("p");
      p2.textContent =
        "어느 화면에서든 상단 전역 바의 '안전 안내'를 눌러 이 화면으로 들어올 수 있습니다.";

      noticeCard.appendChild(p1);
      noticeCard.appendChild(p2);

      const actions = doc.createElement("div");
      actions.className = "step-actions";

      const returnBtn = doc.createElement("button");
      returnBtn.type = "button";
      returnBtn.className = "btn btn-primary";
      returnBtn.dataset.action = "return";
      returnBtn.textContent = "돌아가기";

      actions.appendChild(returnBtn);

      section.appendChild(title);
      section.appendChild(noticeCard);
      section.appendChild(actions);
      container.appendChild(section);

      const handleReturn = () => {
        if (
          params.origin !== "crisis" &&
          params.returnTo &&
          params.returnTo.screenId &&
          params.returnTo.screenId !== "S09"
        ) {
          navigate(params.returnTo.screenId, params.returnTo.params || {});
          return;
        }
        navigate("S02");
      };

      scope.addEventListener(returnBtn, "click", handleReturn);
      scope.addEventListener(goHomeBtn, "click", () => navigate("S02"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          navigate("S02");
        }
      });
    },
  };
}
