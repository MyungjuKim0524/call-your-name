import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bootstrapApp } from "../src/main.js";
import { normalizeUserName } from "../src/core/state.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_HTML_PATH = path.resolve(__dirname, "../index.html");

function createFakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    _map: map,
    get length() {
      return map.size;
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function createFakeDocument() {
  class FakeElement {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.id = "";
      this.className = "";
      this.dataset = {};
      this.style = {};
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.hidden = false;
      this.value = "";
      this.checked = false;
      this.focused = false;
      this._textContent = "";
      this._listeners = new Map();
      this.classList = {
        _set: new Set(),
        add: (...names) => names.forEach((n) => this.classList._set.add(n)),
        remove: (...names) => names.forEach((n) => this.classList._set.delete(n)),
        contains: (name) => this.classList._set.has(name),
      };
    }

    get firstElementChild() {
      return this.children[0] || null;
    }

    get innerHTML() {
      throw new Error("innerHTML 접근은 금지되어 있습니다.");
    }

    set innerHTML(_val) {
      throw new Error("innerHTML 설정은 금지되어 있습니다.");
    }

    get textContent() {
      if (this.children.length === 0) return this._textContent;
      return this._textContent + this.children.map((c) => c.textContent).join("");
    }

    set textContent(val) {
      this._textContent = String(val);
      this.children = [];
    }

    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }

    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    }

    focus() {
      this.focused = true;
    }

    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }

    replaceChildren(...nodes) {
      for (const c of this.children) c.parentNode = null;
      this.children = [];
      for (const n of nodes) this.appendChild(n);
    }

    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, new Set());
      this._listeners.get(type).add(fn);
    }

    removeEventListener(type, fn) {
      this._listeners.get(type)?.delete(fn);
    }

    dispatchEvent(event) {
      const evt = {
        type: event.type,
        key: event.key,
        target: event.target || this,
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
      };
      const set = this._listeners.get(evt.type);
      if (set) {
        for (const fn of Array.from(set)) fn(evt);
      }
      return evt;
    }

    closest(selector) {
      if (selector === "[data-choice-id]") {
        let cur = this;
        while (cur) {
          if (cur.dataset && cur.dataset.choiceId) return cur;
          cur = cur.parentNode;
        }
      }
      return null;
    }

    queryAll(predicate, acc = []) {
      if (predicate(this)) acc.push(this);
      for (const c of this.children) c.queryAll(predicate, acc);
      return acc;
    }

    queryOne(predicate) {
      return this.queryAll(predicate)[0] || null;
    }
  }

  const byId = new Map();
  const doc = {
    _listeners: new Map(),
    documentElement: new FakeElement("html", null),
    createElement(tag) {
      return new FakeElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new FakeElement(tag, doc);
    },
    registerById(id, el) {
      el.id = id;
      byId.set(id, el);
      return el;
    },
    getElementById(id) {
      return byId.get(id) || null;
    },
    addEventListener(type, fn) {
      if (!doc._listeners.has(type)) doc._listeners.set(type, new Set());
      doc._listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      doc._listeners.get(type)?.delete(fn);
    },
    dispatchEvent(event) {
      const set = doc._listeners.get(event.type);
      if (set) {
        for (const fn of Array.from(set)) fn(event);
      }
    },
    listenerCount() {
      let total = 0;
      for (const set of doc._listeners.values()) total += set.size;
      return total;
    },
  };
  doc.documentElement.ownerDocument = doc;
  const settingsEl = doc.registerById("settings-nav-btn", doc.createElement("button"));
  settingsEl.dataset.action = "menu-settings";
  settingsEl.dataset.menu = "settings";
  settingsEl.hidden = true;
  doc.registerById("sound-toggle-btn", doc.createElement("button"));
  doc.registerById("motion-toggle-btn", doc.createElement("button"));
  const safetyEl = doc.registerById("safety-guide-btn", doc.createElement("button"));
  safetyEl.dataset.action = "menu-safety";
  safetyEl.dataset.menu = "safety";
  return doc;
}

function createFakeEnv(doc) {
  return {
    document: doc,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
}

test("first visit starts at S01, proceeds without saving name, connects to first routine, and revisit starts at S02 (ONB-01~04)", () => {
  const storage = createFakeStorage({ call_your_name_guestbook_v1: "keep-v1" });
  const doc = createFakeDocument();
  const root = doc.createElement("main");

  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  assert.equal(app.navigation.currentScreenId, "S01");
  assert.equal(root.firstElementChild.focused, true);

  // 1단계: 이름 입력(기억 체크 안 함) → 2단계 소개로
  const nameInput = root.queryOne((el) => el.id === "s01-name-input");
  const rememberCb = root.queryOne((el) => el.id === "s01-remember-name");
  const form = root.queryOne((el) => el.tagName === "FORM");

  assert.equal(rememberCb.checked, false);
  nameInput.value = "지민";
  nameInput.dispatchEvent({ type: "input" });
  form.dispatchEvent({ type: "submit" });

  // 2단계: 이름 치환, 캐릭터 3총사, 서비스 성격 안내 + 안전 안내 링크
  const introGreeting = root.queryOne((el) => el.dataset.role === "intro-greeting");
  assert.equal(introGreeting.textContent, "지민, 오두막에 잘 왔어.");
  assert.equal(root.queryAll((el) => el.className === "character-card").length, 3);

  const serviceNotice = root.queryOne((el) => el.dataset.role === "service-notice");
  assert.equal(serviceNotice.textContent.includes("상담이나 치료가 아닙니다"), true);
  assert.equal(doc.getElementById("safety-guide-btn").hidden, false);

  // 첫 이야기 시작 → S03 진입
  root.queryOne((el) => el.dataset.action === "start-first-routine").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S03");
  assert.equal(root.queryOne((el) => el.dataset.role === "text").textContent.includes("지민"), true);

  // 저장소 계약: firstVisitDone만 저장, userName은 미저장, v1 키 보존
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), "true");
  assert.equal(storage.getItem("gureum_v2_userName"), null);
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");

  app.destroy();

  // 재방문 시 S02에서 시작, 이름 미저장이므로 기본 호칭 '친구'
  const doc2 = createFakeDocument();
  const root2 = doc2.createElement("main");
  const revisit = bootstrapApp({ root: root2, env: createFakeEnv(doc2), storage });
  assert.equal(revisit.navigation.currentScreenId, "S02");
  assert.equal(root2.queryOne((el) => el.dataset.role === "greeting").textContent, "친구, 오늘도 오두막에 들러 줘서 반가워.");
  revisit.destroy();
});

test("S01 remembers name when opted in, renders via textContent, and handles emoji 20-char limit", () => {
  const emojiLong = "😊".repeat(25);
  const normalizedEmoji = normalizeUserName(emojiLong);
  assert.equal(Array.from(normalizedEmoji).length, 20);
  assert.equal(normalizedEmoji, "😊".repeat(20));

  const storage = createFakeStorage();
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  const payload = "<b>하늘</b>";
  const nameInput = root.queryOne((el) => el.id === "s01-name-input");
  const rememberCb = root.queryOne((el) => el.id === "s01-remember-name");
  nameInput.value = payload;
  nameInput.dispatchEvent({ type: "input" });
  rememberCb.checked = true;
  rememberCb.dispatchEvent({ type: "change" });

  // 소개 건너뛰기 → S02
  root.queryOne((el) => el.dataset.action === "go-home").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(storage.getItem("gureum_v2_userName"), JSON.stringify(payload));
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), "true");

  const greeting = root.queryOne((el) => el.dataset.role === "greeting");
  assert.equal(greeting.textContent, `${payload}, 오늘도 오두막에 들러 줘서 반가워.`);
  assert.equal(greeting.children.length, 0);

  // S02에서 접힘 이름 패널을 열고 저장된 이름 지우기 (L08·I03)
  const namePanel = root.queryOne((el) => el.dataset.role === "name-panel");
  assert.equal(namePanel.hidden, true);
  const toggleBtn = root.queryOne((el) => el.dataset.action === "toggle-name-panel");
  toggleBtn.dispatchEvent({ type: "click" });
  assert.equal(namePanel.hidden, false);
  assert.equal(root.queryOne((el) => el.id === "v2-name-input").focused, true);

  root.queryOne((el) => el.dataset.action === "clear-name").dispatchEvent({ type: "click" });
  assert.equal(storage.getItem("gureum_v2_userName"), null);
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), "true");
  assert.equal(greeting.textContent, "친구, 오늘도 오두막에 들러 줘서 반가워.");

  // Escape로 패널 닫기 → 연 버튼으로 포커스 복귀, document 리스너 잔류 0 (I03·I04)
  doc.dispatchEvent({ type: "keydown", key: "Escape" });
  assert.equal(namePanel.hidden, true);
  assert.equal(toggleBtn.focused, true);
  assert.equal(doc.listenerCount(), 0);

  app.destroy();
});

test("S02 exposes 5 menu slots (3 room + 2 bar), S05 opens from S03, and every non-S02 screen returns to S02 via button or Escape", () => {
  const storage = createFakeStorage({
    gureum_v2_firstVisitDone: "true",
    call_your_name_guestbook_v1: "keep-v1",
  });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  assert.equal(app.navigation.currentScreenId, "S02");
  const settingsBtn = doc.getElementById("settings-nav-btn");
  const safetyBtn = doc.getElementById("safety-guide-btn");
  assert.equal(settingsBtn.hidden, false, "S02 바에는 설정 버튼이 보여야 함 (L03)");
  assert.equal(safetyBtn.hidden, false, "안전 안내 버튼은 항상 보여야 함 (L09)");

  const roomMenuButtons = root.queryAll((el) => Boolean(el.dataset.menu));
  const allMenuIds = [
    ...roomMenuButtons.map((b) => b.dataset.menu),
    settingsBtn.dataset.menu,
    safetyBtn.dataset.menu,
  ].sort();
  assert.deepEqual(allMenuIds, ["mailbox", "routine", "safety", "settings", "stories"]);

  // S02 강아지 역할 칩은 숨기고 aria-label에 역할을 유지한다 (L07)
  assert.equal(root.queryAll((el) => el.className === "character-role").length, 0);
  const pupCards = root.queryAll((el) => el.className === "character-card");
  assert.equal(pupCards.length, 3);
  assert.equal(pupCards.every((c) => c.getAttribute("aria-label")?.includes("(")), true);

  // S11, S08, S10, S09 진입 후 다른 화면 바에는 설정 숨김, Escape로 S02 복귀 및 document 리스너 잔류 0 확인
  const triggerMenu = (action) => {
    if (action === "menu-settings") {
      settingsBtn.dispatchEvent({ type: "click" });
      return;
    }
    if (action === "menu-safety") {
      safetyBtn.dispatchEvent({ type: "click" });
      return;
    }
    root.queryOne((el) => el.dataset.action === action).dispatchEvent({ type: "click" });
  };

  const expectedTargets = [
    ["menu-stories", "S11"],
    ["menu-mailbox", "S08"],
    ["menu-settings", "S10"],
    ["menu-safety", "S09"],
  ];

  for (const [action, screenId] of expectedTargets) {
    triggerMenu(action);
    assert.equal(app.navigation.currentScreenId, screenId);
    assert.equal(settingsBtn.hidden, true, `${screenId} 바에는 설정 버튼이 숨겨져야 함 (L03)`);
    assert.ok(root.queryOne((el) => el.dataset.action === "go-home"), `${screenId}에 오두막으로 버튼이 있어야 함`);
    assert.equal(doc.listenerCount(), 1);

    // L10: 사용자 화면에 개발 표기(화면 ID·Phase·작업 ID·샘플)가 노출되지 않는다
    const screenText = root.textContent;
    assert.equal(/(S0[1-9]|S1[01]|Phase\s*\d|V2-P\d|샘플)/.test(screenText), false, `${screenId} 개발 표기 없음`);

    doc.dispatchEvent({ type: "keydown", key: "Escape" });
    assert.equal(app.navigation.currentScreenId, "S02");
    assert.equal(settingsBtn.hidden, false, "S02 복귀 시 설정 버튼이 다시 보여야 함");
    assert.equal(doc.listenerCount(), 0);
  }

  // '그냥 쉬러 왔어(S05)'는 고민 고르기 화면(S03) 선택지로 진입 후 Escape로 S02 복귀 (2026-12-20 사용자 승인)
  triggerMenu("start-routine");
  assert.equal(app.navigation.currentScreenId, "S03");
  const reliefChoice = root.queryOne((el) => el.dataset.choiceId === "relief-only");
  assert.ok(reliefChoice, "고민 선택지에 '그냥 쉬러 왔어'가 있어야 함");
  root.queryOne((el) => el.dataset.role === "special-choices").dispatchEvent({ type: "click", target: reliefChoice });
  assert.equal(app.navigation.currentScreenId, "S05");
  assert.equal(settingsBtn.hidden, true);
  assert.ok(root.queryOne((el) => el.dataset.action === "go-home"));
  doc.dispatchEvent({ type: "keydown", key: "Escape" });
  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(doc.listenerCount(), 0);

  // S10 설정에서 안전 안내 진입·복귀(SAFE-03) 및 기기 데이터 삭제 → S01 복귀(SCREEN_DESIGN §3.1)
  triggerMenu("menu-settings");
  assert.equal(app.navigation.currentScreenId, "S10");

  root.queryOne((el) => el.dataset.action === "open-safety").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S09");
  root.queryOne((el) => el.dataset.action === "return").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S10");

  // S10 전체 삭제: 1회 인라인 확인(취소 시 유지, 확정 시 gureum_v2_* 전체 삭제 + v1 키 보존)
  root.queryOne((el) => el.dataset.action === "clear-device-data").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.role === "delete-confirm").hidden, false);
  root.queryOne((el) => el.dataset.action === "cancel-clear-device-data").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S10");
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), "true");

  root.queryOne((el) => el.dataset.action === "clear-device-data").dispatchEvent({ type: "click" });
  root.queryOne((el) => el.dataset.action === "confirm-clear-device-data").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S01");
  assert.equal(settingsBtn.hidden, true);
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), null);
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");

  app.destroy();
});

test("S09 safety guide returns to exact prior step from global bar and S01 notice, and to S02 from crisis (SCREEN_DESIGN §4)", () => {
  const storage = createFakeStorage();
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  // S01 2단계에서 전역 바 안전 안내 → S09 → 돌아가기 → S01 2단계 유지 (ONB-03)
  const nameInput = root.queryOne((el) => el.id === "s01-name-input");
  nameInput.value = "수아";
  nameInput.dispatchEvent({ type: "input" });
  root.queryOne((el) => el.tagName === "FORM").dispatchEvent({ type: "submit" });
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S01").dataset.step, "intro");

  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S09");

  // D-024·D-025: S09(나) 고정 안내·연락처(109 '마들랜' 공식 포스터 검증 문구·1577-0199·119, 1388 미노출) 및 개발 표기 미노출
  const s09Text = root.textContent;
  assert.equal(s09Text.includes("오두막은 쉬어 가는 곳이라"), true);
  assert.equal(s09Text.includes("V2-P0-06"), false);
  assert.equal(s09Text.includes("109"), true);
  assert.equal(s09Text.includes("마들랜"), true);
  assert.equal(s09Text.includes("문자 109 무료"), true);
  assert.equal(s09Text.includes("데이터 요금 발생 가능"), true);
  assert.equal(s09Text.includes("1577-0199"), true);
  assert.equal(s09Text.includes("119"), true);
  assert.equal(s09Text.includes("1388"), false);

  root.queryOne((el) => el.dataset.action === "return").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S01");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S01").dataset.step, "intro");
  assert.equal(root.queryOne((el) => el.dataset.role === "intro-greeting").textContent, "수아, 오두막에 잘 왔어.");

  // 첫 이야기(S03 → S04) 진행 중 노드 'line-2'에서 전역 바 도움받을 곳 → S09 → 돌아가기 → 노드 'line-2' 유지
  root.queryOne((el) => el.dataset.action === "start-first-routine").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S03");
  const sitBtn = root.queryOne((el) => el.dataset.situationId === "scene.career.myPath");
  root.queryOne((el) => el.dataset.role === "situation-choices").dispatchEvent({ type: "click", target: sitBtn });
  assert.equal(app.navigation.currentScreenId, "S04");
  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S04").dataset.nodeId, "line-2");

  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S09");

  root.queryOne((el) => el.dataset.action === "return").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S04");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S04").dataset.nodeId, "line-2");

  // 위기 선택지(origin: "crisis")로 진입한 S09는 돌아가기 시 S02로 이동
  app.navigation.navigate("S09", {
    origin: "crisis",
    returnTo: { screenId: "S04", params: { resumeNodeId: "empathize" } },
  });
  root.queryOne((el) => el.dataset.action === "return").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S02");

  // R19: 저장소에는 허용된 두 키(firstVisitDone, 선택 시 userName) 외 아무것도 저장되지 않음
  const v2Keys = Array.from(storage._map.keys()).filter((k) => k.startsWith("gureum_v2_"));
  assert.deepEqual(v2Keys, ["gureum_v2_firstVisitDone"]);

  app.destroy();
});

test("remember-name with an empty name does not store the default '친구' as the user's name (S01 and S02)", () => {
  // S01: 이름을 비우고 '기억'만 체크한 채 건너뛰기
  const storage = createFakeStorage();
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  const rememberCb = root.queryOne((el) => el.id === "s01-remember-name");
  rememberCb.checked = true;
  rememberCb.dispatchEvent({ type: "change" });
  root.queryOne((el) => el.dataset.action === "go-home").dispatchEvent({ type: "click" });

  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(storage.getItem("gureum_v2_userName"), null);
  assert.equal(storage.getItem("gureum_v2_firstVisitDone"), "true");

  // S02: 입력이 비어 있는 상태에서 '기억' 체크 및 메뉴 이동
  const remember2 = root.queryOne((el) => el.id === "v2-remember-name");
  remember2.checked = true;
  remember2.dispatchEvent({ type: "change" });
  assert.equal(storage.getItem("gureum_v2_userName"), null);

  // 이름을 입력하면 정상 저장, 다시 비우고 적용하면 저장값 제거
  const nameInput = root.queryOne((el) => el.id === "v2-name-input");
  nameInput.value = "지민";
  remember2.dispatchEvent({ type: "change" });
  assert.equal(storage.getItem("gureum_v2_userName"), JSON.stringify("지민"));
  nameInput.value = "";
  remember2.dispatchEvent({ type: "change" });
  assert.equal(storage.getItem("gureum_v2_userName"), null);

  app.destroy();
});

test("frontend/index.html global bar includes settings(S02-only), sound, motion, safety controls and cloud sky", () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
  assert.equal(html.includes('id="settings-nav-btn"'), true);
  assert.equal(html.includes('id="sound-toggle-btn"'), true);
  assert.equal(html.includes('id="motion-toggle-btn"'), true);
  assert.equal(html.includes('id="safety-guide-btn"'), true);
  assert.equal(html.includes("도움받을 곳"), true);
  assert.equal(html.includes('class="cloud-sky"'), true);
});

test("S02 mailbox badge slot renders text+number when unreadReplyCount > 0 and stays hidden at 0 (L12)", () => {
  const storage = createFakeStorage({ gureum_v2_firstVisitDone: "true" });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  const hiddenBadge = root.queryOne((el) => el.dataset.role === "mailbox-badge");
  assert.ok(hiddenBadge);
  assert.equal(hiddenBadge.hidden, true);

  app.navigation.navigate("S02", { unreadReplyCount: 2 });
  const visibleBadge = root.queryOne((el) => el.dataset.role === "mailbox-badge");
  assert.equal(visibleBadge.hidden, false);
  assert.equal(visibleBadge.textContent, "새 답장 2");

  app.destroy();
});
