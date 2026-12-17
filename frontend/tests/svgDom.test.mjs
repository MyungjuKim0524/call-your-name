import test from "node:test";
import assert from "node:assert/strict";

import { getCharSVG } from "../src/content/characterSvg.js";
import { SVG_NS, svgStringToElement } from "../src/content/svgDom.js";

function createFakeSvgDocument() {
  class FakeNode {
    constructor(ns, tagName) {
      this.namespaceURI = ns;
      this.tagName = tagName;
      this.attributes = new Map();
      this.children = [];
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
    }
    get innerHTML() {
      throw new Error("innerHTML 접근 금지");
    }
    set innerHTML(_value) {
      throw new Error("innerHTML 설정 금지");
    }
    count() {
      return 1 + this.children.reduce((sum, c) => sum + c.count(), 0);
    }
  }
  return {
    created: [],
    createElementNS(ns, tag) {
      const node = new FakeNode(ns, tag);
      this.created.push(node);
      return node;
    },
  };
}

test("확정 SVG 전 조합이 오류 없이 DOM 노드로 변환되고 태그 수가 문자열과 같다", () => {
  for (const id of ["pogeun", "todak", "banjjak"]) {
    for (const pose of ["default", "cheer", "comfort", "sleepy"]) {
      for (const flip of [false, true]) {
        for (const showProp of [false, true]) {
          const svg = getCharSVG(id, { pose, flip, showProp, smile: flip, extraClass: "char-idle pup-anim-breathe" });
          const doc = createFakeSvgDocument();
          const root = svgStringToElement(doc, svg);
          const openTags = (svg.match(/<[A-Za-z]/g) || []).length;
          assert.equal(root.count(), openTags, `${id}/${pose}/${flip}/${showProp}`);
          assert.equal(root.tagName, "svg");
          assert.equal(root.getAttribute("viewBox"), "0 0 260 260");
          assert.equal(root.getAttribute("role"), "img");
          assert.equal(root.getAttribute("class"), "w-full h-full svg-char char-idle pup-anim-breathe");
          assert.ok(doc.created.every((n) => n.namespaceURI === SVG_NS));
        }
      }
    }
  }
});

test("title 텍스트와 접근성 속성이 그대로 들어간다", () => {
  const doc = createFakeSvgDocument();
  const root = svgStringToElement(doc, getCharSVG("pogeun", { extraClass: "" }));
  assert.equal(root.getAttribute("aria-label"), "포근이");
  assert.equal(root.children[0].tagName, "title");
  assert.equal(root.children[0].textContent, "포근이");
});

test("허용하지 않는 입력은 오류로 거부한다", () => {
  const doc = () => createFakeSvgDocument();
  const bad = [
    ['<svg><script>alert(1)</script></svg>', /허용하지 않는 SVG 태그/],
    ['<svg onload="x"></svg>', /허용하지 않는 SVG 속성/],
    ['<svg href="javascript:x"></svg>', /허용하지 않는 SVG 속성/],
    ['<svg><path d="M0 0" onclick="x"/></svg>', /허용하지 않는 SVG 속성/],
    ['<svg><title>a &amp; b</title></svg>', /엔티티/],
    ['<svg class="a&amp;b"></svg>', /엔티티/],
    ['<svg><g></svg>', /짝이 맞지 않습니다/],
    ['<svg></g></svg>', /짝이 맞지 않습니다/],
    ['<svg>텍스트</svg>', /<title> 안에서만/],
    ['<svg></svg><svg></svg>', /루트가 둘 이상/],
    ['<svg>', /닫히지 않았습니다/],
    ['<svg></svg>extra', /<title> 안에서만/],
    ['<svg></svg><', /끝까지 읽지 못했습니다/],
    ['<div></div>', /<svg로 시작/],
    ['<svg class=bare></svg>', /속성을 읽지 못했습니다|끝까지 읽지 못했습니다/],
  ];
  for (const [input, pattern] of bad) {
    assert.throws(() => svgStringToElement(doc(), input), pattern, input);
  }
  assert.throws(() => svgStringToElement({}, "<svg></svg>"), /createElementNS/);
  assert.throws(() => svgStringToElement(doc(), 123), /<svg로 시작/);
});
