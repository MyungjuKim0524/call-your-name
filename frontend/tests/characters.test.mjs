import test from "node:test";
import assert from "node:assert/strict";

import {
  CHARACTERS,
  createCharacterElement,
  createStandaloneCharacterSvg,
  resolveCharacterPose,
} from "../src/content/characters.js";
import { SAMPLE_SCENARIO_A } from "../src/content/sampleScenario.js";

function createFakeDocument() {
  class FakeElement {
    constructor(tagName) {
      this.tagName = tagName;
      this.dataset = {};
      this.attributes = new Map();
      this.children = [];
      this.className = "";
      this._text = "";
    }
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }
    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    }
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    get textContent() {
      return this._text + this.children.map((c) => c.textContent).join("");
    }
    set textContent(value) {
      this._text = String(value);
      this.children = [];
    }
    get innerHTML() {
      throw new Error("innerHTML 접근 금지");
    }
    set innerHTML(_value) {
      throw new Error("innerHTML 설정 금지");
    }
    walk(visit) {
      visit(this);
      for (const child of this.children) child.walk(visit);
    }
    find(predicate) {
      const found = [];
      this.walk((node) => predicate(node) && found.push(node));
      return found;
    }
  }
  return {
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (_ns, tag) => new FakeElement(tag),
  };
}

const svgOf = (card) => card.find((n) => n.tagName === "svg")[0];

test("세 캐릭터가 SVG 그림·이름·역할이 있는 접근 가능한 카드로 렌더된다", () => {
  const doc = createFakeDocument();
  for (const [id, meta] of Object.entries(CHARACTERS)) {
    const card = createCharacterElement(doc, id, { pose: "idle" });
    assert.equal(card.getAttribute("role"), "img");
    assert.equal(card.getAttribute("aria-label"), `${meta.name} (${meta.role})`);
    assert.equal(card.dataset.characterId, id);
    assert.equal(card.dataset.pose, "idle");

    const art = card.find((n) => n.className === "character-art")[0];
    assert.equal(art.getAttribute("aria-hidden"), "true");
    assert.ok(svgOf(card), `${id} svg`);
    assert.equal(card.find((n) => n.className === "character-name")[0].textContent, meta.name);
    assert.equal(card.find((n) => n.className === "character-role")[0].textContent, meta.role);
  }
});

test("같은 캐릭터를 한 화면에 여러 번 그려도 id 속성이 하나도 생기지 않는다", () => {
  const doc = createFakeDocument();
  const stage = doc.createElement("div");
  for (let i = 0; i < 6; i += 1) {
    stage.appendChild(createCharacterElement(doc, "pogeun", { pose: i % 2 ? "cheer" : "listen" }));
    stage.appendChild(createCharacterElement(doc, "todak", { pose: "wave" }));
  }
  const withId = stage.find((n) => n.getAttribute("id") !== null);
  assert.equal(withId.length, 0);
  assert.equal(stage.find((n) => n.tagName === "svg").length, 12);
});

test("장면 데이터의 포즈 이름이 모두 그림 포즈로 연결된다", () => {
  const valid = new Set(["default", "cheer", "comfort", "sleepy"]);
  const names = new Set();
  for (const node of Object.values(SAMPLE_SCENARIO_A.nodes)) {
    for (const member of node.cast ?? []) {
      if (member.pose) names.add(member.pose);
    }
  }
  assert.ok(names.size > 0);
  for (const name of names) {
    assert.ok(valid.has(resolveCharacterPose(name).pose), name);
  }
  assert.deepEqual(resolveCharacterPose("smile"), { pose: "default", smile: true });
  assert.deepEqual(resolveCharacterPose("listen"), { pose: "comfort", smile: false });
  assert.deepEqual(resolveCharacterPose("nope"), { pose: "default", smile: false });
  assert.deepEqual(resolveCharacterPose(undefined), { pose: "default", smile: false });
  assert.deepEqual(resolveCharacterPose("__proto__"), { pose: "default", smile: false });
});

test("포즈별 모션 클래스가 붙고 animate:false면 붙지 않는다", () => {
  const doc = createFakeDocument();
  const idle = svgOf(createCharacterElement(doc, "pogeun", { pose: "idle" }));
  assert.ok(idle.getAttribute("class").includes("char-idle pup-anim-breathe"));
  const cheer = svgOf(createCharacterElement(doc, "banjjak", { pose: "cheer" }));
  assert.ok(cheer.getAttribute("class").includes("pup-anim-cheer"));
  const listen = svgOf(createCharacterElement(doc, "pogeun", { pose: "listen" }));
  assert.ok(listen.getAttribute("class").includes("pup-anim-comfort"));
  const still = svgOf(createCharacterElement(doc, "pogeun", { pose: "cheer", animate: false }));
  assert.equal(still.getAttribute("class"), "w-full h-full svg-char ");
});

test("알 수 없는 캐릭터는 그림 없이 안내 카드로, 이름은 textContent로만 들어간다", () => {
  const doc = createFakeDocument();
  const card = createCharacterElement(doc, "<img src=x onerror=1>", {});
  assert.equal(card.getAttribute("aria-label"), "오두막 친구들 (함께 있음)");
  assert.equal(card.find((n) => n.tagName === "svg").length, 0);
  assert.equal(card.find((n) => n.tagName === "img").length, 0);
  assert.equal(createCharacterElement(doc, "__proto__", {}).dataset.characterId, "cabin-friends");
});

test("단독 이미지용 SVG는 알려진 캐릭터만 만든다", () => {
  for (const id of Object.keys(CHARACTERS)) {
    const svg = createStandaloneCharacterSvg(id, { pose: "cheer", size: 256 });
    assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('width="256" height="256"'));
    assert.equal(/pup-anim|char-idle/.test(svg), false);
  }
  assert.throws(() => createStandaloneCharacterSvg("nobody"), /알 수 없는 캐릭터/);
  assert.throws(() => createStandaloneCharacterSvg("__proto__"), /알 수 없는 캐릭터/);
});
