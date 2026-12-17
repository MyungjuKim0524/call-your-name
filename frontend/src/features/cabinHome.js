import { createCharacterElement, CHARACTERS } from "../content/characters.js";
import { normalizeUserName } from "../core/state.js";

const EXIT_REASON_TEXT = Object.freeze({
  complete: "이야기를 마치고 오두막으로 돌아왔어.",
  skip: "이야기를 건너뛰고 오두막으로 돌아왔어.",
  abort: "잠깐 멈추고 오두막으로 돌아왔어. 언제든 다시 이어갈 수 있어.",
});

/**
 * S02 오두막 홈 화면 (V2-P1-03 뼈대).
 * 전체 메뉴·첫 방문(S01)·이름 기억 옵션은 V2-P1-05에서 완성한다.
 */
export function createCabinHomeScreen() {
  return {
    mount({ container, scope, state, audio, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;

      const section = doc.createElement("section");
      section.className = "screen cabin-home";
      section.setAttribute("aria-label", "오두막 홈");
      section.dataset.screenId = "S02";

      const header = doc.createElement("header");
      header.className = "cabin-header";

      const badge = doc.createElement("p");
      badge.className = "scene-badge";
      badge.textContent = "S02 · 구름 위 오두막 (Phase 1 골격)";

      const title = doc.createElement("h1");
      title.className = "cabin-title";
      title.textContent = "구름에 기대";

      const greeting = doc.createElement("p");
      greeting.className = "cabin-greeting";
      greeting.dataset.role = "greeting";
      greeting.textContent = `${state.get("userName")}, 오두막에 잘 왔어.`;

      header.appendChild(badge);
      header.appendChild(title);
      header.appendChild(greeting);
      section.appendChild(header);

      const exitReason = params.exitReason || state.get("lastExitReason");
      if (exitReason && EXIT_REASON_TEXT[exitReason]) {
        const statusBanner = doc.createElement("p");
        statusBanner.className = "status-banner";
        statusBanner.setAttribute("role", "status");
        statusBanner.dataset.exitReason = exitReason;
        statusBanner.textContent = EXIT_REASON_TEXT[exitReason];
        section.appendChild(statusBanner);
      }

      // 캐릭터 3총사 자리 (V2-P1-04에서 새 SVG 통합)
      const castRow = doc.createElement("div");
      castRow.className = "character-stage character-stage--home";
      for (const characterId of Object.keys(CHARACTERS)) {
        castRow.appendChild(createCharacterElement(doc, characterId, { pose: "idle" }));
      }
      section.appendChild(castRow);

      // 이름 입력 (기기 내 메모리에서만 사용, R19)
      const nameForm = doc.createElement("form");
      nameForm.className = "name-form";

      const nameLabel = doc.createElement("label");
      nameLabel.className = "name-label";
      nameLabel.setAttribute("for", "v2-name-input");
      nameLabel.textContent = "불리고 싶은 이름 (비워 두면 '친구'로 불러 줘)";

      const nameRow = doc.createElement("div");
      nameRow.className = "name-input-row";

      const nameInput = doc.createElement("input");
      nameInput.id = "v2-name-input";
      nameInput.type = "text";
      nameInput.maxLength = 20;
      nameInput.autocomplete = "off";
      nameInput.placeholder = "예: 지민 (입력한 이름은 기기에서만 써요)";
      nameInput.value = state.get("userName") === "친구" ? "" : state.get("userName");

      const applyBtn = doc.createElement("button");
      applyBtn.type = "submit";
      applyBtn.className = "btn btn-secondary";
      applyBtn.textContent = "이름 적용";

      nameRow.appendChild(nameInput);
      nameRow.appendChild(applyBtn);
      nameForm.appendChild(nameLabel);
      nameForm.appendChild(nameRow);
      section.appendChild(nameForm);

      const applyName = () => {
        const normalized = normalizeUserName(nameInput.value);
        state.set({ userName: normalized });
        greeting.textContent = `${normalized}, 오두막에 잘 왔어.`;
      };

      scope.addEventListener(nameForm, "submit", (event) => {
        event.preventDefault();
        applyName();
        audio.playChime(["E5", "G5"]);
      });

      // 주요 진입 버튼
      const actions = doc.createElement("div");
      actions.className = "cabin-actions";

      const startBtn = doc.createElement("button");
      startBtn.type = "button";
      startBtn.className = "btn btn-primary";
      startBtn.dataset.action = "start-sample";
      startBtn.textContent = "이야기하러 왔어 (샘플 경로 A)";

      scope.addEventListener(startBtn, "click", () => {
        applyName();
        audio.playChime(["C5", "E5", "G5"]);
        navigate("S04-sample");
      });

      actions.appendChild(startBtn);
      section.appendChild(actions);

      // 후속 Phase 예정 메뉴 자리 안내 (V2-P1-05에서 정식 S02 메뉴로 확장)
      const upcomingWrap = doc.createElement("div");
      upcomingWrap.className = "upcoming-menu";

      const upcomingTitle = doc.createElement("p");
      upcomingTitle.className = "upcoming-title";
      upcomingTitle.textContent = "준비 중인 오두막 메뉴 (후속 작업에서 연결)";
      upcomingWrap.appendChild(upcomingTitle);

      const upcomingList = doc.createElement("div");
      upcomingList.className = "upcoming-chips";
      const placeholders = [
        "그냥 쉬러 왔어",
        "친구들의 이야기",
        "우편함",
        "설정",
        "안전 안내",
      ];
      for (const label of placeholders) {
        const chip = doc.createElement("span");
        chip.className = "upcoming-chip";
        chip.textContent = label;
        upcomingList.appendChild(chip);
      }
      upcomingWrap.appendChild(upcomingList);
      section.appendChild(upcomingWrap);

      container.appendChild(section);
    },
  };
}
