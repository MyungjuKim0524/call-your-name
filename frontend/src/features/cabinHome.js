import { createCharacterElement, CHARACTERS } from "../content/characters.js";
import { DEFAULT_USER_NAME, normalizeUserName } from "../core/state.js";
import { STORAGE_KEYS } from "../storage/localStore.js";

const EXIT_REASON_TEXT = Object.freeze({
  complete: "이야기를 마치고 오두막으로 돌아왔어.",
  skip: "이야기를 건너뛰고 오두막으로 돌아왔어.",
  abort: "잠깐 멈추고 오두막으로 돌아왔어. 언제든 다시 이어갈 수 있어.",
});

const CABIN_MENU_ITEMS = Object.freeze([
  Object.freeze({
    id: "routine",
    action: "start-sample",
    title: "이야기하러 왔어",
    description: "오늘 마음에 걸린 일을 털어놓기 (샘플 경로 A)",
    target: "S04-sample",
    primary: true,
  }),
  Object.freeze({
    id: "relief",
    action: "menu-relief",
    title: "그냥 쉬러 왔어",
    description: "덜어내기 (Phase 4 연결 예정)",
    target: "S05",
    params: { entry: "relief" },
  }),
  Object.freeze({
    id: "stories",
    action: "menu-stories",
    title: "친구들의 이야기",
    description: "오두막 친구들의 이야기 (Phase 4 연결 예정)",
    target: "S11",
  }),
  Object.freeze({
    id: "mailbox",
    action: "menu-mailbox",
    title: "우편함",
    description: "편지와 다음 날 답장 (Phase 4 연결 예정)",
    target: "S08",
  }),
  Object.freeze({
    id: "settings",
    action: "menu-settings",
    title: "설정",
    description: "알림·데이터 관리 (Phase 2·3 연결 예정)",
    target: "S10",
  }),
  Object.freeze({
    id: "safety",
    action: "menu-safety",
    title: "안전 안내",
    description: "공공 상담 자원 안내 (V2-P0-06 확정 전 임시)",
    target: "S09",
    params: { origin: "S02-menu", returnTo: { screenId: "S02", params: {} } },
  }),
]);

/**
 * S02 오두막 홈 화면 (V2-P1-05, PRD_V2 §3, SCREEN_DESIGN §1·§3.1).
 *
 * - 친구들이 저장된 이름(또는 기본 호칭 '친구')으로 맞이한다.
 * - 이름 기억 선택·삭제(gureum_v2_userName)와 오두막 메뉴 6개를 제공한다.
 */
export function createCabinHomeScreen() {
  return {
    mount({ container, scope, state, audio, store, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;

      const section = doc.createElement("section");
      section.className = "screen cabin-home";
      section.setAttribute("aria-label", "오두막 홈");
      section.dataset.screenId = "S02";

      const header = doc.createElement("header");
      header.className = "cabin-header";

      const badge = doc.createElement("p");
      badge.className = "scene-badge";
      badge.textContent = "S02 · 구름 위 오두막";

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

      // 캐릭터 3총사 (확정 SVG, V2-P1-04)
      const castRow = doc.createElement("div");
      castRow.className = "character-stage character-stage--home";
      for (const characterId of Object.keys(CHARACTERS)) {
        castRow.appendChild(createCharacterElement(doc, characterId, { pose: "idle" }));
      }
      section.appendChild(castRow);

      // 이름 입력 및 기억 선택·삭제 (기기 내 처리, R19)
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
      nameInput.value = state.get("userName") === DEFAULT_USER_NAME ? "" : state.get("userName");

      const applyBtn = doc.createElement("button");
      applyBtn.type = "submit";
      applyBtn.className = "btn btn-secondary";
      applyBtn.textContent = "이름 적용";

      nameRow.appendChild(nameInput);
      nameRow.appendChild(applyBtn);

      const rememberRow = doc.createElement("div");
      rememberRow.className = "remember-row";

      const rememberLabel = doc.createElement("label");
      rememberLabel.className = "remember-label";
      rememberLabel.setAttribute("for", "v2-remember-name");

      const rememberCheckbox = doc.createElement("input");
      rememberCheckbox.id = "v2-remember-name";
      rememberCheckbox.type = "checkbox";
      rememberCheckbox.checked = Boolean(state.get("rememberName"));

      const rememberText = doc.createElement("span");
      rememberText.textContent = "이 기기에 이름 기억하기";

      rememberLabel.appendChild(rememberCheckbox);
      rememberLabel.appendChild(rememberText);

      const clearNameBtn = doc.createElement("button");
      clearNameBtn.type = "button";
      clearNameBtn.className = "btn btn-ghost";
      clearNameBtn.dataset.action = "clear-name";
      clearNameBtn.textContent = "저장된 이름 지우기";

      rememberRow.appendChild(rememberLabel);
      rememberRow.appendChild(clearNameBtn);

      nameForm.appendChild(nameLabel);
      nameForm.appendChild(nameRow);
      nameForm.appendChild(rememberRow);
      section.appendChild(nameForm);

      const applyName = () => {
        const normalized = normalizeUserName(nameInput.value);
        const remember = Boolean(rememberCheckbox.checked);
        state.set({ userName: normalized, rememberName: remember });
        greeting.textContent = `${normalized}, 오두막에 잘 왔어.`;
        if (store) {
          // 기본 호칭('친구')은 사용자가 입력한 이름이 아니므로 저장하지 않는다(SECURITY V2 기기 내 데이터 정책).
          if (remember && normalized !== DEFAULT_USER_NAME) {
            store.set(STORAGE_KEYS.USER_NAME, normalized);
          } else {
            store.remove(STORAGE_KEYS.USER_NAME);
          }
        }
      };

      scope.addEventListener(nameForm, "submit", (event) => {
        event.preventDefault();
        applyName();
        audio.playChime(["E5", "G5"]);
      });

      scope.addEventListener(rememberCheckbox, "change", () => {
        applyName();
      });

      scope.addEventListener(clearNameBtn, "click", () => {
        nameInput.value = "";
        rememberCheckbox.checked = false;
        state.set({ userName: DEFAULT_USER_NAME, rememberName: false });
        greeting.textContent = `${DEFAULT_USER_NAME}, 오두막에 잘 왔어.`;
        if (store) {
          store.remove(STORAGE_KEYS.USER_NAME);
        }
      });

      // 오두막 메뉴 6개 (SCREEN_DESIGN §3.1)
      const menuNav = doc.createElement("nav");
      menuNav.className = "cabin-menu";
      menuNav.setAttribute("aria-label", "오두막 메뉴");
      menuNav.dataset.role = "cabin-menu";

      for (const item of CABIN_MENU_ITEMS) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = item.primary
          ? "btn cabin-menu-btn cabin-menu-btn--primary"
          : "btn cabin-menu-btn";
        btn.dataset.action = item.action;
        btn.dataset.menu = item.id;

        const btnTitle = doc.createElement("span");
        btnTitle.className = "cabin-menu-title";
        btnTitle.textContent = item.title;

        const btnDesc = doc.createElement("span");
        btnDesc.className = "cabin-menu-desc";
        btnDesc.textContent = item.description;

        btn.appendChild(btnTitle);
        btn.appendChild(btnDesc);

        scope.addEventListener(btn, "click", () => {
          applyName();
          if (item.primary) {
            audio.playChime(["C5", "E5", "G5"]);
          }
          navigate(item.target, item.params || {});
        });

        menuNav.appendChild(btn);
      }

      section.appendChild(menuNav);
      container.appendChild(section);
    },
  };
}
