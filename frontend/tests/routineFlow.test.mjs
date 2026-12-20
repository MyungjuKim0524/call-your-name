import test from "node:test";
import assert from "node:assert/strict";

import { bootstrapApp } from "../src/main.js";
import { ROUTINE_CONTENT } from "../src/content/routineContent.js";
import { validateRoutineContent } from "../src/core/routineValidator.js";
import {
  addDaysToLocalDate,
  buildCabinGreeting,
  composeRoutineLetter,
  createInitialMemoryRecords,
  createRoutineDraft,
  daysBetweenLocalDates,
  LETTER_RECORD_SCHEMA_VERSION,
  REPLY_RECORD_SCHEMA_VERSION,
} from "../src/core/routineDomain.js";
import { interpolateText } from "../src/core/sceneEngine.js";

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
      let cur = this;
      while (cur) {
        const set = cur._listeners?.get(evt.type);
        if (set) {
          for (const fn of Array.from(set)) fn(evt);
        }
        cur = event.type === "click" ? cur.parentNode : null;
      }
      return evt;
    }

    closest(selector) {
      const attrMatch = /^\[([a-z0-9-]+)\]$/i.exec(selector);
      if (!attrMatch) return null;
      const key = attrMatch[1]
        .replace(/^data-/, "")
        .replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      let cur = this;
      while (cur) {
        if (cur.dataset && key in cur.dataset) return cur;
        cur = cur.parentNode;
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

function clickEl(el) {
  assert.ok(el, "클릭 대상 요소가 존재해야 함");
  el.dispatchEvent({ type: "click", target: el });
}

test("ROUTINE_CONTENT (D-024) passes validateRoutineContent with 6 axes and 12 scenes", () => {
  const result = validateRoutineContent(ROUTINE_CONTENT);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.hasTemporaryContent, false);
  assert.equal(ROUTINE_CONTENT.axes.length, 6);
  assert.equal(Object.keys(ROUTINE_CONTENT.situations).length, 12);
  assert.equal(Object.keys(ROUTINE_CONTENT.scenes).length, 12);
  assert.equal(Object.keys(ROUTINE_CONTENT.steps).length, 12);

  // 깨진 참조 검증
  const broken = {
    ...ROUTINE_CONTENT,
    emotions: {
      ...ROUTINE_CONTENT.emotions,
      "emo.noConf": {
        ...ROUTINE_CONTENT.emotions["emo.noConf"],
        recommendedReliefId: "missing-relief",
      },
    },
  };
  const brokenResult = validateRoutineContent(broken);
  assert.equal(brokenResult.valid, false);
  assert.equal(brokenResult.errors.some((e) => e.code === "BROKEN_EMOTION_RELIEF_REF"), true);
});

test("interpolateText resolves {name:이/가} particle and preserves raw text safely", () => {
  assert.equal(interpolateText("{name:이/가} 왔어", "지민"), "지민이 왔어");
  assert.equal(interpolateText("{name:이/가} 왔어", "지수"), "지수가 왔어");
  assert.equal(interpolateText("{name:은/는} 괜찮아", "<b>민지</b>"), "<b>민지</b>는 괜찮아");
});

test("date boundary arithmetic, 7+ day greeting, weight intensity, record encouragement, piece variation, and crisis guard", () => {
  assert.equal(addDaysToLocalDate("2026-12-31", 1), "2027-01-01");
  assert.equal(addDaysToLocalDate("2026-04-30", 1), "2026-05-01");
  assert.equal(addDaysToLocalDate("2024-02-28", 1), "2024-02-29");
  assert.equal(addDaysToLocalDate("2024-02-29", 1), "2024-03-01");
  assert.equal(daysBetweenLocalDates("2026-12-01", "2026-12-08"), 7);

  assert.equal(
    buildCabinGreeting({ userName: "지민", lastVisitLocalDate: "2026-12-01", todayLocalDate: "2026-12-08" }),
    "지민, 다시 와 줘서 정말 반가워. 오두막 문은 늘 열려 있어."
  );
  assert.equal(
    buildCabinGreeting({ userName: "지민", lastVisitLocalDate: "2026-12-02", todayLocalDate: "2026-12-08" }),
    "지민, 오늘도 오두막에 들러 줘서 반가워."
  );
  assert.equal(
    buildCabinGreeting({ userName: "지민", lastVisitLocalDate: null, todayLocalDate: "2026-12-08" }),
    "지민, 오늘도 오두막에 들러 줘서 반가워."
  );

  // 무게별 세기
  for (const [emotionId, expectedIntensity] of [
    ["emo.noConf", "permit"],
    ["emo.makmak", "suggest"],
    ["emo.tteolryeo", "nudge"],
  ]) {
    const draft = {
      ...createRoutineDraft({ sessionId: 1, todayLocalDate: "2026-12-31", variationSeed: 0 }),
      axisId: "career",
      situationId: "scene.career.myPath",
      sceneId: "scene.career.myPath",
      emotionId,
      emotionWeight: ROUTINE_CONTENT.emotions[emotionId].weight,
      selectedStepId: "step.water",
      stepMode: "now",
    };
    const res = composeRoutineLetter({
      content: ROUTINE_CONTENT,
      draft,
      userName: "지민",
      activity: { visitCount: 3, doneCount: 2, lastVisitLocalDate: "2026-12-20" },
      todayLocalDate: "2026-12-31",
    });
    assert.equal(res.letterRecord.schemaVersion, LETTER_RECORD_SCHEMA_VERSION);
    assert.equal(res.pendingReplyRecord.schemaVersion, REPLY_RECORD_SCHEMA_VERSION);
    assert.equal(res.letterRecord.intensity, expectedIntensity);
    assert.equal(res.letterRecord.isTemporaryContent, false);
    assert.equal(res.pendingReplyRecord.unlockLocalDate, "2027-01-01");
    assert.equal(res.pendingReplyRecord.openedAtLocalDate, null);
    assert.ok(res.pendingReplyRecord.bodyText.includes("지민"));

    // 기록 근거 응원에는 해냄 횟수가 들어가고, 미완료·완료율·공백 일수 언급은 없다
    const joined = res.letterRecord.paragraphs.join(" ");
    assert.equal(joined.includes("2번"), true);
    assert.equal(/(완료율|미완료|못 했|11일)/.test(joined), false);
    // 7일 이상 공백 후 환영 문구 사용
    assert.equal(joined.includes("오랜만에 다시 문을 열어 줘서 정말 반가웠어"), true);
  }

  // 같은 입력에서도 variationSeed에 따라 조각 변형(LTR-01)
  const baseDraft = {
    ...createRoutineDraft({ sessionId: 2, todayLocalDate: "2026-12-21", variationSeed: 0 }),
    axisId: "career",
    situationId: "scene.career.myPath",
    sceneId: "scene.career.myPath",
    emotionId: "emo.makmak",
    emotionWeight: "normal",
    selectedStepId: "step.writeOne",
    stepMode: "think",
  };
  const v0 = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: { ...baseDraft, variationSeed: 0 },
    userName: "지민",
  });
  const v1 = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: { ...baseDraft, variationSeed: 1 },
    userName: "지민",
  });
  assert.notDeepEqual(v0.letterRecord.pieceIds, v1.letterRecord.pieceIds);

  // 안전 경로에서는 편지·응원 생성 차단
  assert.throws(
    () =>
      composeRoutineLetter({
        content: ROUTINE_CONTENT,
        draft: { ...baseDraft, mode: "crisis" },
        userName: "지민",
      }),
    /안전 경로/
  );
});

test("walks 0->1->2->3->4->5->S02 from S01 with name and keeps localStorage limited to approved keys", () => {
  const storage = createFakeStorage({ call_your_name_guestbook_v1: "keep-v1" });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  // S01 이름 입력 → 소개 → 첫 루틴(S03)
  const nameInput = root.queryOne((el) => el.id === "s01-name-input");
  nameInput.value = "<b>지민</b>";
  nameInput.dispatchEvent({ type: "input" });
  root.queryOne((el) => el.tagName === "FORM").dispatchEvent({ type: "submit" });
  clickEl(root.queryOne((el) => el.dataset.action === "start-first-routine"));

  assert.equal(app.navigation.currentScreenId, "S03");
  assert.equal(root.queryOne((el) => el.dataset.role === "text").textContent.includes("<b>지민</b>"), true);
  assert.equal(root.queryOne((el) => el.dataset.role === "text").children.length, 0);

  // S03 → S04
  clickEl(root.queryOne((el) => el.dataset.situationId === "scene.career.myPath"));
  assert.equal(app.navigation.currentScreenId, "S04");

  // line-1 → line-2 → line-3 → line-4 → emotion-choice → emo.noConf → S05
  clickEl(root.queryOne((el) => el.dataset.action === "next"));
  clickEl(root.queryOne((el) => el.dataset.action === "next"));
  clickEl(root.queryOne((el) => el.dataset.action === "next"));
  clickEl(root.queryOne((el) => el.dataset.action === "next"));
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "emotion-choice") !== null, true);
  clickEl(root.queryOne((el) => el.dataset.choiceId === "pick-emo.noConf"));

  // S05(routine): 추천 덜어내기는 pet(버몽), burn(잎콩) 선택 시 동행 캐릭터 전환
  assert.equal(app.navigation.currentScreenId, "S05");
  const s05 = root.queryOne((el) => el.dataset.screenId === "S05");
  assert.equal(s05.dataset.entry, "routine");
  assert.equal(s05.dataset.recommendedReliefId, "pet");
  assert.equal(root.queryOne((el) => el.dataset.role === "speaker").textContent, "버몽");
  clickEl(root.queryOne((el) => el.dataset.reliefId === "burn"));
  assert.equal(s05.dataset.selectedReliefId, "burn");
  assert.equal(root.queryOne((el) => el.dataset.role === "speaker").textContent, "잎콩");
  clickEl(root.queryOne((el) => el.dataset.action === "next"));

  // S06: heavy -> permit 응원, 한 걸음 선택 → S07
  assert.equal(app.navigation.currentScreenId, "S06");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S06").dataset.intensity, "permit");
  assert.equal(root.queryOne((el) => el.dataset.role === "speaker").textContent, "잎콩");
  clickEl(root.queryOne((el) => el.dataset.stepId === "step.water"));
  clickEl(root.queryOne((el) => el.dataset.action === "step-now"));

  // S07(letter 1/2) → S07(letter-enc 2/2) → S07(farewell, 잎콩 중앙 배달) → S02
  assert.equal(app.navigation.currentScreenId, "S07");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S07").dataset.phase, "letter");
  const s07Stage = root.queryOne((el) => el.dataset.role === "stage");
  assert.equal(s07Stage.className.includes("character-stage--close-trio"), true);
  const s07Cards = s07Stage.queryAll((el) => el.className === "character-card");
  assert.equal(s07Cards.length, 3);
  assert.deepEqual(
    s07Cards.map((c) => [c.dataset.characterId, c.dataset.pose]),
    [
      ["banjjak", "comfort"],
      ["pogeun", "comfort"],
      ["todak", "comfort"],
    ]
  );
  // 1/2 화면은 공감 문단(최대 3개)만 노출하고, 입 벌린 웃음·실눈 웃음 SVG path가 없다
  const p1Paragraphs = root.queryOne((el) => el.dataset.role === "letter-body").queryAll((el) => el.className === "letter-paragraph");
  assert.equal(p1Paragraphs.length, 3);
  assert.equal(root.queryOne((el) => el.dataset.role === "step-note"), null);
  assert.equal(root.queryOne((el) => el.dataset.role === "reply-notice"), null);
  // SVG 문자열 검사는 아래 getCharSVG로 직접 검증하지 않고FakeElement 속성으로 확인
  const s07Svgs = s07Stage.queryAll((el) => el.tagName === "PATH");
  assert.equal(
    s07Svgs.some((el) => /M121\s/.test(el.getAttribute("d") || "")),
    false,
    "S07 편지·격려 화면에는 입 벌린 웃음(openSmile) path가 없어야 함"
  );
  assert.equal(
    s07Svgs.some((el) => (el.getAttribute("stroke-width") === "2.9" && /^M\d+(\.\d+)?\s/.test(el.getAttribute("d") || "") && /Q\d+(\.\d+)?\s/.test(el.getAttribute("d") || ""))),
    false,
    "S07 편지·격려 화면에는 실눈 웃음(smile) path가 없어야 함"
  );

  clickEl(root.queryOne((el) => el.dataset.action === "letter-next"));
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S07").dataset.phase, "letter-enc");
  assert.equal(root.queryOne((el) => el.dataset.role === "step-note") !== null, true);
  assert.equal(root.queryOne((el) => el.dataset.role === "reply-notice") !== null, true);
  const s07EncCards = root
    .queryOne((el) => el.dataset.role === "stage")
    .queryAll((el) => el.className === "character-card");
  assert.deepEqual(
    s07EncCards.map((c) => [c.dataset.characterId, c.dataset.pose]),
    [
      ["banjjak", "comfort"],
      ["pogeun", "comfort"],
      ["todak", "comfort"],
    ]
  );

  clickEl(root.queryOne((el) => el.dataset.action === "farewell"));
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S07").dataset.phase, "farewell");
  assert.equal(root.queryOne((el) => el.dataset.role === "speaker").textContent, "잎콩");
  clickEl(root.queryOne((el) => el.dataset.action === "finish-routine"));

  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(doc.listenerCount(), 0);
  const mem = app.state.get("memoryRecords");
  assert.equal(mem.letters.length, 1);
  assert.equal(mem.replies.length, 1);
  assert.equal(mem.activity.visitCount, 1);
  assert.equal(mem.letters[0].reliefId, "burn");
  assert.equal(mem.letters[0].stepId, "step.water");
  assert.equal(mem.letters[0].stepMode, "now");

  // localStorage에는 V2-P0-15 승인 키(이름 미기억 시 userName 제외)만 남고 v1 키는 보존된다 (D-025)
  const v2Keys = Array.from(storage._map.keys()).filter((k) => k.startsWith("gureum_v2_")).sort();
  assert.deepEqual(v2Keys, [
    "gureum_v2_activity",
    "gureum_v2_firstVisitDone",
    "gureum_v2_letters",
    "gureum_v2_replies",
  ]);
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");

  // S10 전체 삭제: 인라인 확인 1회 후 localStorage gureum_v2_* 전체 + memoryRecords 초기화
  doc.getElementById("settings-nav-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "clear-device-data"));
  clickEl(root.queryOne((el) => el.dataset.action === "confirm-clear-device-data"));
  assert.equal(app.navigation.currentScreenId, "S01");
  assert.deepEqual(app.state.get("memoryRecords"), createInitialMemoryRecords());
  const keysAfterClear = Array.from(storage._map.keys()).filter((k) => k.startsWith("gureum_v2_"));
  assert.deepEqual(keysAfterClear, []);
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");

  app.destroy();
});

test("supports 30s mode, relief-only, crisis safety separation, global-bar S09 round-trip, skip, and abort", () => {
  const storage = createFakeStorage({ gureum_v2_firstVisitDone: "true" });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const app = bootstrapApp({ root, env: createFakeEnv(doc), storage });

  // 기본 호칭 '친구'로 시작
  assert.equal(app.navigation.currentScreenId, "S02");
  clickEl(root.queryOne((el) => el.dataset.action === "start-routine"));
  assert.equal(app.navigation.currentScreenId, "S03");

  // 1) 위기 선택지 → S09(crisis): 편지·답장 미생성, 이름 미치환, D-024·D-025 연락처(109 '마들랜' 공식 포스터 검증·1577-0199·119, 1388 미노출), 돌아가기 → S02
  app.state.set({ userName: "합성사용자" });
  clickEl(root.queryOne((el) => el.dataset.choiceId === "crisis-support"));
  assert.equal(app.navigation.currentScreenId, "S09");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S09").dataset.origin, "crisis");
  assert.equal(root.textContent.includes("합성사용자"), false);
  assert.equal(root.textContent.includes("버몽"), true);
  assert.equal(root.textContent.includes("109"), true);
  assert.equal(root.textContent.includes("마들랜"), true);
  assert.equal(root.textContent.includes("문자 109 무료"), true);
  assert.equal(root.textContent.includes("데이터 요금 발생 가능"), true);
  assert.equal(root.textContent.includes("1577-0199"), true);
  assert.equal(root.textContent.includes("119"), true);
  assert.equal(root.textContent.includes("1388"), false);
  assert.equal(root.queryOne((el) => el.dataset.action === "return").textContent, "오두막에서 쉬다 갈래");
  assert.equal(app.state.get("memoryRecords").letters.length, 0);
  assert.equal(app.state.get("memoryRecords").replies.length, 0);
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(doc.listenerCount(), 0);

  // 2) S03 → "그냥 쉬러 왔어" → S05(relief) → S02 (S06으로 가지 않음)
  clickEl(root.queryOne((el) => el.dataset.action === "start-routine"));
  clickEl(root.queryOne((el) => el.dataset.choiceId === "relief-only"));
  assert.equal(app.navigation.currentScreenId, "S05");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S05").dataset.entry, "relief");
  clickEl(root.queryOne((el) => el.dataset.action === "back-home"));
  assert.equal(app.navigation.currentScreenId, "S02");

  // 3) 30초 모드: S03 → "오늘은 말하기 어려워" → S07(quick-30s) → S02
  clickEl(root.queryOne((el) => el.dataset.action === "start-routine"));
  clickEl(root.queryOne((el) => el.dataset.choiceId === "hard-to-say"));
  assert.equal(app.navigation.currentScreenId, "S07");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S07").dataset.mode, "quick-30s");
  clickEl(root.queryOne((el) => el.dataset.action === "farewell"));
  clickEl(root.queryOne((el) => el.dataset.action === "finish-routine"));
  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(app.state.get("memoryRecords").letters.length, 1);

  // 4) 전역 바 S09 왕복: S03·S04·S05·S06·S07 상태 복원 및 편지 중복 생성 방지
  clickEl(root.queryOne((el) => el.dataset.action === "start-routine"));
  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  assert.equal(app.navigation.currentScreenId, "S09");
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(app.navigation.currentScreenId, "S03");

  clickEl(root.queryOne((el) => el.dataset.situationId === "scene.career.myPath"));
  clickEl(root.queryOne((el) => el.dataset.action === "next")); // line-2
  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  assert.equal(root.textContent.includes("오두막은 쉬어 가는 곳이라"), true);
  assert.equal(root.textContent.includes("말해 줘서 고마워"), false);
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S04").dataset.nodeId, "line-2");

  clickEl(root.queryOne((el) => el.dataset.action === "skip")); // emotion-choice
  clickEl(root.queryOne((el) => el.dataset.action === "skip")); // S05(routine, emotionId=null)
  assert.equal(app.navigation.currentScreenId, "S05");
  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(app.navigation.currentScreenId, "S05");
  assert.equal(root.queryOne((el) => el.dataset.screenId === "S05").dataset.entry, "routine");

  clickEl(root.queryOne((el) => el.dataset.action === "skip")); // S06
  assert.equal(app.navigation.currentScreenId, "S06");
  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(app.navigation.currentScreenId, "S06");

  clickEl(root.queryOne((el) => el.dataset.action === "skip")); // S07
  assert.equal(app.navigation.currentScreenId, "S07");
  assert.equal(app.state.get("memoryRecords").letters.length, 2);
  doc.getElementById("safety-guide-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "return"));
  assert.equal(app.navigation.currentScreenId, "S07");
  assert.equal(app.state.get("memoryRecords").letters.length, 2, "S09 왕복 시 편지가 중복 생성되면 안 됨");

  // 중단(Escape) → S02, 리스너 잔류 0
  doc.dispatchEvent({ type: "keydown", key: "Escape" });
  assert.equal(app.navigation.currentScreenId, "S02");
  assert.equal(doc.listenerCount(), 0);

  // S03·S05·S06 abort / Escape 검증
  for (const screenId of ["S03", "S05", "S06"]) {
    clickEl(root.queryOne((el) => el.dataset.action === "start-routine"));
    if (screenId === "S05" || screenId === "S06") {
      clickEl(root.queryOne((el) => el.dataset.situationId === "scene.career.myPath"));
      clickEl(root.queryOne((el) => el.dataset.action === "skip"));
      clickEl(root.queryOne((el) => el.dataset.action === "skip"));
    }
    if (screenId === "S06") {
      clickEl(root.queryOne((el) => el.dataset.action === "skip"));
    }
    assert.equal(app.navigation.currentScreenId, screenId);
    clickEl(root.queryOne((el) => el.dataset.action === "abort"));
    assert.equal(app.navigation.currentScreenId, "S02");
    assert.equal(doc.listenerCount(), 0);
  }

  app.destroy();
});

test("S10 full delete resets in-memory reducedMotion to the OS default and soundEnabled to false, syncing the global bar before any reload (R32 1차 발견 2)", () => {
  const storage = createFakeStorage({
    gureum_v2_firstVisitDone: "true",
    gureum_v2_prefs: JSON.stringify({ reducedMotion: true }),
    call_your_name_guestbook_v1: "keep-v1",
  });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  // OS 기본값은 모션 줄임 아님
  const env = { ...createFakeEnv(doc), matchMedia: () => ({ matches: false }) };
  const app = bootstrapApp({ root, env, storage });
  const motionBtn = doc.getElementById("motion-toggle-btn");
  const soundBtn = doc.getElementById("sound-toggle-btn");

  // 저장된 prefs(reducedMotion: true)가 OS 기본값(false)보다 우선해 시작한다
  assert.equal(app.state.get("reducedMotion"), true);
  assert.equal(motionBtn.getAttribute("aria-pressed"), "true");
  assert.equal(doc.documentElement.dataset.reducedMotion, "true");

  // 소리 켜짐 상태를 만든다(COMMON-01: 사용자 동작으로만 켜짐)
  app.audio.setEnabled(true);
  app.state.set({ soundEnabled: true });
  assert.equal(soundBtn.getAttribute("aria-pressed"), "true", "state 변경만으로 전역 바가 동기화되어야 함");

  doc.getElementById("settings-nav-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "clear-device-data"));
  clickEl(root.queryOne((el) => el.dataset.action === "confirm-clear-device-data"));

  // 새로고침 전 즉시 상태
  assert.equal(app.navigation.currentScreenId, "S01");
  assert.equal(storage.getItem("gureum_v2_prefs"), null);
  assert.equal(storage.getItem("call_your_name_guestbook_v1"), "keep-v1");
  assert.equal(app.state.get("reducedMotion"), false, "OS 기본값(prefersReducedMotion=false)으로 복원");
  assert.equal(app.state.get("soundEnabled"), false);
  assert.equal(app.audio.enabled, false);
  assert.equal(motionBtn.getAttribute("aria-pressed"), "false");
  assert.equal(doc.documentElement.dataset.reducedMotion, "false");
  assert.equal(soundBtn.getAttribute("aria-pressed"), "false");

  app.destroy();
});

test("S10 full delete restores reducedMotion to true when the OS prefers reduced motion", () => {
  const storage = createFakeStorage({
    gureum_v2_firstVisitDone: "true",
    gureum_v2_prefs: JSON.stringify({ reducedMotion: false }),
  });
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const env = { ...createFakeEnv(doc), matchMedia: () => ({ matches: true }) };
  const app = bootstrapApp({ root, env, storage });
  assert.equal(app.state.get("reducedMotion"), false);

  doc.getElementById("settings-nav-btn").dispatchEvent({ type: "click" });
  clickEl(root.queryOne((el) => el.dataset.action === "clear-device-data"));
  clickEl(root.queryOne((el) => el.dataset.action === "confirm-clear-device-data"));

  assert.equal(app.state.get("reducedMotion"), true);
  assert.equal(doc.getElementById("motion-toggle-btn").getAttribute("aria-pressed"), "true");
  assert.equal(doc.documentElement.dataset.reducedMotion, "true");
  assert.equal(storage.getItem("gureum_v2_prefs"), null, "OS 기본값 복원은 저장소에 다시 쓰지 않음");
  app.destroy();
});
