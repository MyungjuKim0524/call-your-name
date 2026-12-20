import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ResourceScope } from "../src/core/lifecycle.js";
import { NavigationController } from "../src/core/navigation.js";
import { AppState } from "../src/core/state.js";
import { AudioManager } from "../src/audio/audioManager.js";
import { LocalStore } from "../src/storage/localStore.js";
import { SAMPLE_SCENARIO_A } from "../src/content/sampleScenario.js";
import { createCabinHomeScreen } from "../src/features/cabinHome.js";
import { createScenePlayerScreen } from "../src/features/scenePlayer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, "../src");

/**
 * Node 환경에서 DOM 렌더링·이벤트·textContent 전용 사용을 검증하는 경량 DOM 스텁.
 * innerHTML에 쓰기가 발생하면 즉시 오류를 던져 XSS 결함 유입을 원천 차단한다.
 */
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
      this._textContent = "";
      this._listeners = new Map();
      this.classList = {
        _set: new Set(),
        add: (...names) => names.forEach((n) => this.classList._set.add(n)),
        remove: (...names) => names.forEach((n) => this.classList._set.delete(n)),
        contains: (name) => this.classList._set.has(name),
      };
    }

    get innerHTML() {
      throw new Error("innerHTML 접근은 금지되어 있습니다.");
    }

    set innerHTML(_val) {
      throw new Error("innerHTML 설정은 금지되어 있습니다(textContent만 사용해야 함).");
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

    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }

    replaceChildren(...nodes) {
      for (const c of this.children) {
        c.parentNode = null;
      }
      this.children = [];
      for (const n of nodes) {
        this.appendChild(n);
      }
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
        for (const fn of Array.from(set)) {
          fn(evt);
        }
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
      for (const c of this.children) {
        c.queryAll(predicate, acc);
      }
      return acc;
    }

    queryOne(predicate) {
      return this.queryAll(predicate)[0] || null;
    }

    listenerCount() {
      let total = 0;
      for (const set of this._listeners.values()) total += set.size;
      return total;
    }
  }

  const doc = {
    _listeners: new Map(),
    documentElement: new FakeElement("html", null),
    createElement(tag) {
      return new FakeElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new FakeElement(tag, doc);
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
        for (const fn of Array.from(set)) {
          fn(event);
        }
      }
    },
    listenerCount() {
      let total = 0;
      for (const set of doc._listeners.values()) total += set.size;
      return total;
    },
  };
  doc.documentElement.ownerDocument = doc;
  return doc;
}

function createFakeAudioEnv() {
  const createdOscs = [];
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = "running";
      this.destination = {};
    }
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: { setValueAtTime() {} },
        connect() {},
        disconnect() {},
        start() {},
        stop() {
          this.stopped = true;
        },
        stopped: false,
        onended: null,
      };
      createdOscs.push(osc);
      return osc;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
      };
    }
    close() {
      return Promise.resolve();
    }
  }
  return {
    AudioContext: FakeAudioContext,
    setTimeout,
    clearTimeout,
    createdOscs,
  };
}

test("ResourceScope releases all timeouts, intervals, rAFs, listeners, and disposers on dispose", () => {
  const clearedTimeouts = [];
  const clearedIntervals = [];
  const cancelledRafs = [];
  let disposedFlag = false;

  let nextId = 1;
  const fakeEnv = {
    setTimeout: () => nextId++,
    clearTimeout: (id) => clearedTimeouts.push(id),
    setInterval: () => nextId++,
    clearInterval: (id) => clearedIntervals.push(id),
    requestAnimationFrame: () => nextId++,
    cancelAnimationFrame: (id) => cancelledRafs.push(id),
  };

  const doc = createFakeDocument();
  const target = doc.createElement("button");
  const scope = new ResourceScope("test", fakeEnv);

  const tId = scope.setTimeout(() => {}, 5000);
  const iId = scope.setInterval(() => {}, 1000);
  const rId = scope.requestAnimationFrame(() => {});
  scope.addEventListener(target, "click", () => {});
  scope.addDisposer(() => {
    disposedFlag = true;
  });

  assert.equal(scope.getActiveCounts().total, 5);
  assert.equal(target.listenerCount(), 1);

  scope.dispose();

  assert.equal(scope.isDisposed, true);
  assert.equal(scope.getActiveCounts().total, 0);
  assert.equal(target.listenerCount(), 0);
  assert.deepEqual(clearedTimeouts, [tId]);
  assert.deepEqual(clearedIntervals, [iId]);
  assert.deepEqual(cancelledRafs, [rId]);
  assert.equal(disposedFlag, true);
});

test("renders malicious userName strictly via textContent and releases timers/listeners/audio on navigation (RTN-05)", () => {
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const audioEnv = createFakeAudioEnv();
  const audio = new AudioManager(audioEnv);
  audio.setEnabled(true);
  const payload = "<b><img src=x></b>";
  const state = new AppState({ userName: payload, soundEnabled: true });

  const navigation = new NavigationController({
    container: root,
    screens: {
      S02: createCabinHomeScreen(),
      S03: createScenePlayerScreen(SAMPLE_SCENARIO_A, { screenId: "S03" }),
    },
    context: { state, audio },
  });

  navigation.navigate("S02");
  const greeting = root.queryOne((el) => el.dataset.role === "greeting");
  assert.equal(greeting.textContent, `${payload}, 오늘도 오두막에 들러 줘서 반가워.`);
  assert.equal(greeting.children.length, 0);

  // S02 → S03 진입
  const startBtn = root.queryOne((el) => el.dataset.action === "start-routine");
  startBtn.dispatchEvent({ type: "click" });
  assert.equal(navigation.currentScreenId, "S03");

  const sceneScope = navigation.currentScope;
  assert.ok(sceneScope.getActiveCounts().total > 0);
  assert.equal(doc.listenerCount(), 1); // Escape keydown 리스너

  const dialogueText = root.queryOne((el) => el.dataset.role === "text");
  assert.equal(dialogueText.textContent.includes(payload), true);
  assert.equal(dialogueText.children.length, 0);

  // 오디오가 재생 중인 상태에서 Escape로 중단 → S02 복귀
  audio.playChime(["C5", "E5"]);
  assert.ok(audio.getActiveCounts().nodes > 0);

  doc.dispatchEvent({ type: "keydown", key: "Escape" });

  assert.equal(navigation.currentScreenId, "S02");
  assert.equal(sceneScope.isDisposed, true);
  assert.equal(sceneScope.getActiveCounts().total, 0);
  assert.equal(doc.listenerCount(), 0); // 이전 화면의 document 리스너가 해제됨
  assert.equal(audio.getActiveCounts().total, 0); // 오디오 노드 전부 stop/해제됨

  const statusBanner = root.queryOne((el) => el.dataset.exitReason === "abort");
  assert.ok(statusBanner);

  // 반복 진입·이탈 5회 후에도 누수 없음 확인
  for (let i = 0; i < 5; i += 1) {
    const btn = root.queryOne((el) => el.dataset.action === "start-routine");
    btn.dispatchEvent({ type: "click" });
    const capturedScope = navigation.currentScope;
    const abortBtn = root.queryOne((el) => el.dataset.action === "abort");
    abortBtn.dispatchEvent({ type: "click" });

    assert.equal(capturedScope.isDisposed, true);
    assert.equal(capturedScope.getActiveCounts().total, 0);
    assert.equal(doc.listenerCount(), 0);
    assert.equal(audio.getActiveCounts().total, 0);
  }

  navigation.destroy();
  audio.dispose();
});

test("UI integration: walks path A via clicks, skips via button, and returns to S02 cleanly", () => {
  const doc = createFakeDocument();
  const root = doc.createElement("main");
  const audio = new AudioManager(createFakeAudioEnv());
  const state = new AppState({ userName: "지민" });

  const navigation = new NavigationController({
    container: root,
    screens: {
      S02: createCabinHomeScreen(),
      S03: createScenePlayerScreen(SAMPLE_SCENARIO_A, { screenId: "S03" }),
    },
    context: { state, audio },
  });

  navigation.navigate("S02");
  root.queryOne((el) => el.dataset.action === "start-routine").dispatchEvent({ type: "click" });

  // welcome → ask → worry-choice
  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "ask") !== null, true);

  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "worry-choice") !== null, true);

  // 선택지 A 클릭 → a-encourage-1 → a-encourage-2 → outro → S02
  const choiceA = root.queryOne((el) => el.dataset.choiceId === "A");
  const choicesWrap = root.queryOne((el) => el.dataset.role === "choices");
  choicesWrap.dispatchEvent({ type: "click", target: choiceA });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "a-encourage-1") !== null, true);

  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "a-encourage-2") !== null, true);

  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "outro") !== null, true);

  root.queryOne((el) => el.dataset.action === "next").dispatchEvent({ type: "click" });
  assert.equal(navigation.currentScreenId, "S02");
  assert.ok(root.queryOne((el) => el.dataset.exitReason === "complete"));

  // 다시 진입해서 skip 버튼 2회로 outro → S02 복귀 확인
  root.queryOne((el) => el.dataset.action === "start-routine").dispatchEvent({ type: "click" });
  root.queryOne((el) => el.dataset.action === "skip").dispatchEvent({ type: "click" });
  assert.equal(root.queryOne((el) => el.dataset.nodeId === "outro") !== null, true);

  root.queryOne((el) => el.dataset.action === "skip").dispatchEvent({ type: "click" });
  assert.equal(navigation.currentScreenId, "S02");
  assert.ok(root.queryOne((el) => el.dataset.exitReason === "skip"));

  navigation.destroy();
  audio.dispose();
});

test("static security check: frontend/src does not use innerHTML, outerHTML, insertAdjacentHTML, or document.write", () => {
  const forbiddenPatterns = [
    /\binnerHTML\b/,
    /\bouterHTML\b/,
    /\binsertAdjacentHTML\b/,
    /\bdocument\.write\b/,
  ];

  const collectJsFiles = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...collectJsFiles(fullPath));
      } else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) {
        out.push(fullPath);
      }
    }
    return out;
  };

  const files = collectJsFiles(SRC_DIR);
  assert.ok(files.length >= 9, `기대한 모듈 수보다 적습니다: ${files.length}`);

  for (const file of files) {
    // 주석은 제외하고 실제 코드 토큰만 검사
    const raw = fs.readFileSync(file, "utf8");
    const withoutBlockComments = raw.replace(/\/\*[\s\S]*?\*\//g, "");
    const codeOnly = withoutBlockComments.replace(/\/\/.*$/gm, "");
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        pattern.test(codeOnly),
        false,
        `${path.relative(SRC_DIR, file)}에서 금지 DOM API(${pattern})가 발견되었습니다.`
      );
    }
  }
});

test("LocalStore isolates keys under gureum_v2_ prefix without touching v1 keys", () => {
  const backing = new Map([["call_your_name_guestbook_v1", "keep-v1"]]);
  const fakeStorage = {
    get length() {
      return backing.size;
    },
    key: (i) => Array.from(backing.keys())[i] ?? null,
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };

  const store = new LocalStore(fakeStorage);
  store.set("userName", "지민");
  assert.equal(store.get("userName"), "지민");
  assert.equal(backing.has("gureum_v2_userName"), true);

  store.clearAll();
  assert.equal(store.get("userName"), null);
  assert.equal(backing.get("call_your_name_guestbook_v1"), "keep-v1");
});
