import { createCharacterElement, CHARACTERS } from "../content/characters.js";
import { createUiIcon } from "../content/uiIcons.js";
import { buildCabinGreeting, formatLocalDate } from "../core/routineDomain.js";
import { evaluateReplies } from "../storage/routineMemoryStore.js";
import { DEFAULT_USER_NAME, normalizeUserName } from "../core/state.js";
import { STORAGE_KEYS } from "../storage/localStore.js";

const EXIT_REASON_TEXT = Object.freeze({
  complete: "이야기를 마치고 오두막으로 돌아왔어.",
  skip: "이야기를 건너뛰고 오두막으로 돌아왔어.",
  abort: "잠깐 멈추고 오두막으로 돌아왔어. 언제든 다시 이어갈 수 있어.",
  safety: "잠시 쉬어 갈 수 있게 오두막으로 돌아왔어.",
});

/**
 * S02 오두막 홈의 방 내부 메뉴 3개 (D-021 개정 2026-12-20, V2-P2-01, SCREEN_DESIGN §3.1·§6.3 L04).
 * 나머지 2개(설정 → S10, 도움받을 곳 → S09)는 상단 흰 바에 1번 누름으로 둔다(L03·L09).
 * '그냥 쉬러 왔어(S05)'는 고민 고르기 선택지(S03)에 둔다.
 */
export const CABIN_ROOM_MENUS = Object.freeze({
  routine: Object.freeze({
    id: "routine",
    action: "start-routine",
    title: "이야기하러 왔어",
    target: "S03",
    params: Object.freeze({ entrySource: "S02" }),
    primary: true,
  }),
  stories: Object.freeze({
    id: "stories",
    action: "menu-stories",
    title: "친구들의 이야기",
    target: "S11",
  }),
  mailbox: Object.freeze({
    id: "mailbox",
    action: "menu-mailbox",
    title: "우편함",
    target: "S08",
  }),
});

/**
 * S02 오두막 홈 화면 (D-021, V2-P1-11, SCREEN_DESIGN §6, INTERACTION_DESIGN I01~I06).
 *
 * - 구름 하늘 위 흰 바 → 80% 높이의 방(판자벽·전구·소품 입구 3개·바닥 러그와 강아지 3마리·대화창 CTA) → 아래 고지.
 * - 이름 입력은 대화창의 "이름 바꾸기"로 여는 접힘 패널에 둔다(L08, I03, I04).
 * - 저장 키(gureum_v2_userName, gureum_v2_firstVisitDone)와 기기 내 처리 원칙(R19)은 불변이다.
 */
export function createCabinHomeScreen() {
  return {
    mount({ container, scope, state, audio, store, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;

      const section = doc.createElement("section");
      section.className = "screen cabin-home cabin-room";
      section.setAttribute("aria-label", "오두막 홈");
      section.dataset.screenId = "S02";

      // 화면 제목은 상단 바 서비스 이름과 중복되지 않게 시각적으로만 숨긴다(L10).
      const srHeading = doc.createElement("h1");
      srHeading.className = "sr-only";
      srHeading.textContent = "오두막 홈";
      section.appendChild(srHeading);

      // 1. 오두막 벽면: 판자벽 + 천장 전구 + 소품 입구 3개(우편함·책장·벽난로)
      const wall = doc.createElement("nav");
      wall.className = "cabin-wall";
      wall.setAttribute("aria-label", "오두막 공간 메뉴");
      wall.dataset.role = "cabin-wall";

      const lamp = doc.createElement("div");
      lamp.className = "cabin-lamp";
      lamp.setAttribute("aria-hidden", "true");
      lamp.appendChild(createUiIcon(doc, "lamp"));
      wall.appendChild(lamp);

      const createIconPropButton = (item, iconName, extraClass, badgeCount = 0) => {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = `cabin-prop ${extraClass}`;
        btn.dataset.action = item.action;
        btn.dataset.menu = item.id;

        if (item.id === "mailbox") {
          const badge = doc.createElement("span");
          badge.className = "prop-badge";
          badge.dataset.role = "mailbox-badge";
          if (badgeCount > 0) {
            badge.textContent = `새 답장 ${badgeCount}`;
            badge.hidden = false;
          } else {
            badge.textContent = "";
            badge.hidden = true;
          }
          btn.appendChild(badge);
        }

        const iconBox = doc.createElement("span");
        iconBox.className = "prop-icon-box";
        iconBox.setAttribute("aria-hidden", "true");
        iconBox.appendChild(createUiIcon(doc, iconName));

        const label = doc.createElement("span");
        label.className = "prop-label";
        label.textContent = item.title;

        btn.appendChild(iconBox);
        btn.appendChild(label);
        return btn;
      };

      const todayLocalDate = params.todayLocalDate || formatLocalDate();
      const computedUnread = evaluateReplies({
        replies: state.get("memoryRecords")?.replies,
        todayLocalDate,
      }).unreadCount;
      const unreadCount = Number(
        params.unreadReplyCount ?? state.get("unreadReplyCount") ?? computedUnread
      );
      const mailboxBtn = createIconPropButton(
        CABIN_ROOM_MENUS.mailbox,
        "mailbox",
        "cabin-prop--mailbox",
        Number.isFinite(unreadCount) && unreadCount > 0 ? unreadCount : 0
      );
      const storiesBtn = createIconPropButton(
        CABIN_ROOM_MENUS.stories,
        "book",
        "cabin-prop--stories"
      );

      // 벽난로: 순수 오두막 배경 장식(클릭·라벨 없음, '그냥 쉬러 왔어'는 고민 고르기 선택지로 이동)
      const fireplaceDecor = doc.createElement("div");
      fireplaceDecor.className = "cabin-fireplace";
      fireplaceDecor.setAttribute("aria-hidden", "true");
      fireplaceDecor.appendChild(createUiIcon(doc, "fireplace"));

      wall.appendChild(mailboxBtn);
      wall.appendChild(storiesBtn);
      wall.appendChild(fireplaceDecor);
      section.appendChild(wall);

      // 2. 오두막 바닥: 러그 + 강아지 3마리(S02에서는 역할 칩 숨김, aria-label 유지 — L07)
      const floor = doc.createElement("div");
      floor.className = "cabin-floor";
      floor.dataset.role = "cabin-floor";

      const rug = doc.createElement("div");
      rug.className = "cabin-rug";
      rug.setAttribute("aria-hidden", "true");
      floor.appendChild(rug);

      const castRow = doc.createElement("div");
      castRow.className = "character-stage character-stage--home";
      for (const characterId of Object.keys(CHARACTERS)) {
        castRow.appendChild(
          createCharacterElement(doc, characterId, { pose: "idle", showRole: false })
        );
      }
      floor.appendChild(castRow);
      section.appendChild(floor);

      // 3. 대화창: 상단(친구 이름표 + 이름 바꾸기) + 흰색 말풍선 발화 + 강조 CTA 1개
      const dialogue = doc.createElement("div");
      dialogue.className = "cabin-dialogue";
      dialogue.dataset.role = "cabin-dialogue";

      const dialogueHeader = doc.createElement("div");
      dialogueHeader.className = "cabin-dialogue-header";

      const nameTag = doc.createElement("p");
      nameTag.className = "dialogue-nametag";
      nameTag.textContent = "오두막 친구들";

      const toggleNameBtn = doc.createElement("button");
      toggleNameBtn.type = "button";
      toggleNameBtn.className = "btn-name-toggle";
      toggleNameBtn.dataset.action = "toggle-name-panel";
      toggleNameBtn.setAttribute("aria-expanded", "false");
      toggleNameBtn.setAttribute("aria-controls", "s02-name-panel");

      const toggleNamePill = doc.createElement("span");
      toggleNamePill.className = "btn-name-toggle-pill";
      toggleNamePill.textContent = "이름 바꾸기";
      toggleNameBtn.appendChild(toggleNamePill);

      dialogueHeader.appendChild(nameTag);
      dialogueHeader.appendChild(toggleNameBtn);
      dialogue.appendChild(dialogueHeader);

      const statusRegion = doc.createElement("div");
      statusRegion.className = "cabin-dialogue-status speech-bubble";
      statusRegion.setAttribute("role", "status");

      const formatGreeting = (name) =>
        buildCabinGreeting({
          userName: name,
          lastVisitLocalDate: state.get("memoryRecords")?.activity?.lastVisitLocalDate ?? null,
          todayLocalDate: params.todayLocalDate || formatLocalDate(),
        });

      const greeting = doc.createElement("p");
      greeting.className = "cabin-greeting";
      greeting.dataset.role = "greeting";
      greeting.textContent = formatGreeting(state.get("userName"));
      statusRegion.appendChild(greeting);

      const exitReason = params.exitReason || state.get("lastExitReason");
      if (exitReason && EXIT_REASON_TEXT[exitReason]) {
        const statusBanner = doc.createElement("p");
        statusBanner.className = "status-banner";
        statusBanner.dataset.exitReason = exitReason;
        statusBanner.textContent = EXIT_REASON_TEXT[exitReason];
        statusRegion.appendChild(statusBanner);
      }
      dialogue.appendChild(statusRegion);

      const routineItem = CABIN_ROOM_MENUS.routine;
      const ctaBtn = doc.createElement("button");
      ctaBtn.type = "button";
      ctaBtn.className = "btn btn-cta cabin-menu-btn--primary";
      ctaBtn.dataset.action = routineItem.action;
      ctaBtn.dataset.menu = routineItem.id;

      const ctaLabel = doc.createElement("span");
      ctaLabel.className = "cabin-cta-label";
      ctaLabel.textContent = routineItem.title;
      ctaBtn.appendChild(ctaLabel);
      ctaBtn.appendChild(createUiIcon(doc, "play"));
      dialogue.appendChild(ctaBtn);
      section.appendChild(dialogue);

      // 4. 접힌 이름 바꾸기 패널 (방 하단 대화창 위에 열려 강아지 얼굴을 가리지 않음 — L08, I03, X08)
      const namePanel = doc.createElement("div");
      namePanel.id = "s02-name-panel";
      namePanel.className = "name-panel";
      namePanel.setAttribute("role", "region");
      namePanel.setAttribute("aria-label", "이름 바꾸기");
      namePanel.dataset.role = "name-panel";
      namePanel.hidden = true;

      const panelHeader = doc.createElement("div");
      panelHeader.className = "name-panel-header";

      const panelTitle = doc.createElement("h2");
      panelTitle.className = "name-panel-title";
      panelTitle.textContent = "이름 바꾸기";

      const closePanelBtn = doc.createElement("button");
      closePanelBtn.type = "button";
      closePanelBtn.className = "btn-panel-close";
      closePanelBtn.dataset.action = "close-name-panel";

      const closePanelPill = doc.createElement("span");
      closePanelPill.className = "btn-panel-close-pill";
      closePanelPill.textContent = "닫기";
      closePanelBtn.appendChild(closePanelPill);

      panelHeader.appendChild(panelTitle);
      panelHeader.appendChild(closePanelBtn);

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
      nameInput.placeholder = "예: 지민 (기기에서만 써요)";
      nameInput.value = state.get("userName") === DEFAULT_USER_NAME && !state.get("rememberName")
        ? ""
        : state.get("userName");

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

      namePanel.appendChild(panelHeader);
      namePanel.appendChild(nameForm);
      section.appendChild(namePanel);

      container.appendChild(section);

      // 이름 저장·적용·삭제 로직 (R19·SECURITY 기기 내 데이터 정책 불변)
      const applyName = () => {
        const normalized = normalizeUserName(nameInput.value);
        const remember = rememberCheckbox.checked && nameInput.value.trim().length > 0;
        state.set({ userName: normalized, rememberName: remember });
        greeting.textContent = formatGreeting(normalized);
        if (store) {
          if (remember) {
            store.set(STORAGE_KEYS.USER_NAME, normalized);
          } else {
            store.remove(STORAGE_KEYS.USER_NAME);
          }
        }
      };

      // 패널 열기/닫기 및 키보드 포커스·Escape 관리 (I03, I04, X06)
      let isPanelOpen = false;
      const onPanelKeydown = (event) => {
        if (event.key === "Escape" && isPanelOpen) {
          if (typeof event.preventDefault === "function") {
            event.preventDefault();
          }
          closeNamePanel({ restoreFocus: true });
        }
      };

      const openNamePanel = () => {
        if (isPanelOpen) return;
        isPanelOpen = true;
        namePanel.hidden = false;
        toggleNameBtn.setAttribute("aria-expanded", "true");
        doc.addEventListener("keydown", onPanelKeydown);
        if (typeof nameInput.focus === "function") {
          nameInput.focus();
        }
      };

      const closeNamePanel = ({ restoreFocus = true } = {}) => {
        if (!isPanelOpen) return;
        isPanelOpen = false;
        namePanel.hidden = true;
        toggleNameBtn.setAttribute("aria-expanded", "false");
        doc.removeEventListener("keydown", onPanelKeydown);
        if (restoreFocus && typeof toggleNameBtn.focus === "function") {
          toggleNameBtn.focus();
        }
      };

      scope.addDisposer(() => {
        closeNamePanel({ restoreFocus: false });
      });

      scope.addEventListener(toggleNameBtn, "click", () => {
        if (isPanelOpen) {
          closeNamePanel({ restoreFocus: true });
        } else {
          openNamePanel();
        }
      });

      scope.addEventListener(closePanelBtn, "click", () => {
        closeNamePanel({ restoreFocus: true });
      });

      scope.addEventListener(nameForm, "submit", (event) => {
        event.preventDefault();
        applyName();
        audio.playChime(["E5", "G5"]);
        closeNamePanel({ restoreFocus: true });
      });

      scope.addEventListener(rememberCheckbox, "change", () => {
        applyName();
      });

      scope.addEventListener(clearNameBtn, "click", () => {
        nameInput.value = "";
        rememberCheckbox.checked = false;
        state.set({ userName: DEFAULT_USER_NAME, rememberName: false });
        greeting.textContent = formatGreeting(DEFAULT_USER_NAME);
        if (store) {
          store.remove(STORAGE_KEYS.USER_NAME);
        }
      });

      // 방 안 메뉴 4개 이동 연결 (1번 누름, 대상·파라미터 불변)
      const bindMenuNavigation = (btn, item) => {
        scope.addEventListener(btn, "click", () => {
          applyName();
          if (item.primary) {
            audio.playChime(["C5", "E5", "G5"]);
          }
          navigate(item.target, item.params ? { ...item.params } : {});
        });
      };

      bindMenuNavigation(ctaBtn, CABIN_ROOM_MENUS.routine);
      bindMenuNavigation(storiesBtn, CABIN_ROOM_MENUS.stories);
      bindMenuNavigation(mailboxBtn, CABIN_ROOM_MENUS.mailbox);
    },
  };
}
