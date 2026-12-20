import { createCharacterElement } from "../content/characters.js";

/**
 * S09 도움받을 곳(안전 안내) 화면 (V2-P1-05 · V2-P2-01 · D-024 반영).
 *
 * - 기준 문서: docs/design/SCENARIO.md "안전 경로", docs/SECURITY.md "안전 안내 연락처 출처"
 * - 고정 문자열만 사용하며 이름 치환을 하지 않는다(SAFE-04).
 * - (가) 위기 선택지(origin: "crisis"): 버몽(pogeun) 고정 2문장 + 친구 3총사 + 연락처 + [오두막에서 쉬다 갈래](→ S02).
 * - (나) 전역 바·S01·S10 진입: 친구 대사 없음 + 연락처 + 서비스 한계 안내 + [돌아가기](직전 화면 복원).
 * - 1388 번호·제외 사유는 화면에 노출하지 않는다(문서 전용 기록).
 * - 109 '마들랜' 안내 문구는 2026-12-21 공식 페이지(https://www.129.go.kr/etc/madlan)
 *   내 공식 포스터 이미지(madlan_pc.png) 직접 열람으로 교차 검증 후 반영했다(D-025).
 */

const SAFETY_CONTACTS = Object.freeze([
  Object.freeze({
    id: "109",
    href: "tel:109",
    // QA21 승인 예외 E01 (S09 연락처 목록, A11, 사용자 승인 2026-12-21, D-024·D-025)
    label: "자살예방 상담전화 109 · 24시간 · 무료 (문자 109 무료, 카카오톡·앱 '마들랜'은 데이터 요금 발생 가능)",
  }),
  Object.freeze({
    id: "1577-0199",
    href: "tel:1577-0199",
    label: "정신건강 위기상담전화 1577-0199 · 가까운 정신건강복지센터로 연결돼요",
  }),
  Object.freeze({
    id: "119",
    href: "tel:119",
    label: "지금 위험한 상황이라면 119",
  }),
]);

export function createSafetyGuideScreen() {
  return {
    mount({ container, scope, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;
      const isCrisis = params.origin === "crisis";

      const section = doc.createElement("section");
      section.className = "screen safety-screen";
      section.setAttribute("aria-label", "도움받을 곳");
      section.dataset.screenId = "S09";
      if (params.origin) {
        section.dataset.origin = params.origin;
      }

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badge = doc.createElement("span");
      badge.className = "scene-badge scene-badge--safety";
      badge.textContent = "도움받을 곳";

      const goHomeBtn = doc.createElement("button");
      goHomeBtn.type = "button";
      goHomeBtn.className = "topbar-btn";
      goHomeBtn.dataset.action = "go-home";

      const goHomePill = doc.createElement("span");
      goHomePill.className = "topbar-pill";
      goHomePill.textContent = "오두막으로";
      goHomeBtn.appendChild(goHomePill);

      topBar.appendChild(badge);
      topBar.appendChild(goHomeBtn);
      section.appendChild(topBar);

      const title = doc.createElement("h1");
      title.className = "cabin-title";
      title.textContent = isCrisis ? "지금 바로 이야기할 수 있는 곳" : "힘들 때 이야기할 수 있는 곳";
      section.appendChild(title);

      if (isCrisis) {
        const stageEl = doc.createElement("div");
        stageEl.className = "character-stage character-stage--trio";
        stageEl.dataset.role = "stage";
        for (const charId of ["banjjak", "pogeun", "todak"]) {
          stageEl.appendChild(createCharacterElement(doc, charId, { pose: "comfort", showRole: false }));
        }
        section.appendChild(stageEl);

        const companionCard = doc.createElement("div");
        companionCard.className = "safety-companion-card speech-bubble speech-bubble--scene";
        companionCard.dataset.role = "safety-companion";

        const speaker = doc.createElement("p");
        speaker.className = "dialogue-speaker";
        speaker.textContent = "버몽";

        const line1 = doc.createElement("p");
        line1.className = "dialogue-text";
        line1.textContent = "말해 줘서 고마워. 많이 힘들었겠다.";

        const line2 = doc.createElement("p");
        line2.className = "dialogue-text";
        line2.textContent =
          "우리는 여기 있을게. 그리고 지금 너랑 이야기 나눠 줄 사람들도 알려 줄게.";

        companionCard.appendChild(speaker);
        companionCard.appendChild(line1);
        companionCard.appendChild(line2);
        section.appendChild(companionCard);
      }

      const noticeCard = doc.createElement("div");
      noticeCard.className = "notice-card";

      const contactList = doc.createElement("ul");
      contactList.className = "safety-contact-list";
      contactList.dataset.role = "safety-contacts";

      for (const contact of SAFETY_CONTACTS) {
        const li = doc.createElement("li");
        li.className = "safety-contact-item";

        const link = doc.createElement("a");
        link.className = "safety-contact-link";
        link.href = contact.href;
        link.dataset.contactId = contact.id;
        link.textContent = contact.label;

        li.appendChild(link);
        contactList.appendChild(li);
      }

      noticeCard.appendChild(contactList);

      if (!isCrisis) {
        const limitNotice = doc.createElement("p");
        limitNotice.className = "safety-limit-notice";
        limitNotice.textContent = "오두막은 쉬어 가는 곳이라 상담이나 치료를 대신하지는 못해요.";
        noticeCard.appendChild(limitNotice);
      }

      const actions = doc.createElement("div");
      actions.className = "step-actions";

      const returnBtn = doc.createElement("button");
      returnBtn.type = "button";
      returnBtn.className = "btn btn-primary";
      returnBtn.dataset.action = "return";
      returnBtn.textContent = isCrisis ? "오두막에서 쉬다 갈래" : "돌아가기";

      actions.appendChild(returnBtn);

      section.appendChild(noticeCard);
      section.appendChild(actions);
      container.appendChild(section);

      const handleReturn = () => {
        if (isCrisis) {
          navigate("S02", { exitReason: "safety" });
          return;
        }
        if (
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
      scope.addEventListener(goHomeBtn, "click", () => navigate("S02", isCrisis ? { exitReason: "safety" } : {}));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          navigate("S02", isCrisis ? { exitReason: "safety" } : {});
        }
      });
    },
  };
}
