import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  ALLOWED_EXTRA_CLASSES,
  CHARACTER_ART,
  SHARED_SVG_DEFS,
  buildStandaloneCharacterSvg,
  getCharSVG,
} from "../src/content/characterSvg.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL_PATH = path.resolve(__dirname, "../../docs/assets/characters/characters.js");
const INDEX_HTML_PATH = path.resolve(__dirname, "../index.html");

const IDS = ["pogeun", "todak", "banjjak"];
const POSES = ["default", "cheer", "comfort", "sleepy"];

function* allOptions() {
  for (const id of IDS) {
    for (const pose of POSES) {
      for (const flip of [false, true]) {
        for (const smile of [false, true]) {
          for (const showProp of [false, true]) {
            yield [id, { pose, flip, smile, showProp }];
          }
        }
      }
    }
  }
}

test("그림 출력은 확정 원본(docs/assets/characters/characters.js)과 완전히 같다", async () => {
  const original = await import(pathToFileURL(ORIGINAL_PATH).href);
  let compared = 0;
  for (const [id, opts] of allOptions()) {
    for (const extraClass of [undefined, "", "char-idle pup-anim-breathe", "pup-anim-cheer"]) {
      const withClass = extraClass === undefined ? opts : { ...opts, extraClass };
      assert.equal(getCharSVG(id, withClass), original.getCharSVG(id, withClass), `${id} ${JSON.stringify(withClass)}`);
      compared += 1;
    }
  }
  // 알 수 없는 캐릭터·포즈는 원본과 같은 기본값으로 처리된다
  assert.equal(getCharSVG("nobody", { pose: "nope" }), original.getCharSVG("nobody", { pose: "nope" }));
  assert.equal(compared, 3 * 4 * 2 * 2 * 2 * 4);
  assert.deepEqual(
    CHARACTER_ART.map((c) => c.id),
    original.CHARACTERS.map((c) => c.id)
  );
});

test("SVG 계약: 루트 형식 유지, 내부 id 없음 (같은 캐릭터를 여러 번 그려도 id가 겹치지 않는 조건)", () => {
  for (const [id, opts] of allOptions()) {
    const svg = getCharSVG(id, { ...opts, extraClass: "" });
    assert.ok(
      svg.startsWith(
        `<svg viewBox="0 0 260 260" class="w-full h-full svg-char " role="img" aria-label="${CHARACTER_ART.find((c) => c.id === id).name}"><title>`
      ),
      `${id} root`
    );
    assert.equal(/\sid="/.test(svg), false, `${id} must not contain id attributes`);
    assert.equal(/<script|\son[a-z]+=/i.test(svg), false);
  }
});

test("extraClass는 고정 목록만 통과하고 속성 주입 문자열은 버린다", () => {
  const injected = getCharSVG("pogeun", { extraClass: '"><script>alert(1)</script><svg onload="x' });
  assert.equal(/<script|onload|alert/.test(injected), false);
  assert.ok(injected.includes('class="w-full h-full svg-char "'));

  const mixed = getCharSVG("pogeun", { extraClass: "char-idle evil pup-anim-cheer  EVIL2" });
  assert.ok(mixed.includes('class="w-full h-full svg-char char-idle pup-anim-cheer"'));

  assert.ok(getCharSVG("pogeun", { extraClass: 123 }).includes('class="w-full h-full svg-char "'));
  assert.ok(getCharSVG("pogeun").includes('class="w-full h-full svg-char char-idle"'));
  assert.deepEqual([...ALLOWED_EXTRA_CLASSES].sort(), [
    "char-idle",
    "pup-anim-breathe",
    "pup-anim-cheer",
    "pup-anim-comfort",
    "pup-anim-wag",
  ]);
});

test("단독 SVG(IP-03 이미지 변환용)에는 xmlns·크기·공용 defs가 들어가고 모션 클래스는 없다", () => {
  for (const id of IDS) {
    const standalone = buildStandaloneCharacterSvg(getCharSVG(id, { extraClass: "" }), { size: 300 });
    assert.ok(standalone.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="300" height="300"'));
    for (const defId of ["crayonBrush", "blushPink", "blushPeach"]) {
      assert.ok(standalone.includes(`<filter id="${defId}"`) || standalone.includes(`<radialGradient id="${defId}"`), defId);
    }
    assert.equal(standalone.split("<defs>").length - 1, 1);
    assert.equal(/pup-anim|char-idle/.test(standalone), false);
  }
  assert.ok(buildStandaloneCharacterSvg(getCharSVG("todak", { extraClass: "" })).includes('width="520" height="520"'));
  assert.throws(() => buildStandaloneCharacterSvg("<svg></svg>"), /getCharSVG/);
  assert.throws(() => buildStandaloneCharacterSvg(null), /getCharSVG/);
});

test("index.html의 공용 defs와 SHARED_SVG_DEFS가 같다(화면과 이미지 변환의 그림이 같아지는 조건)", () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");
  const start = html.indexOf('<defs id="shared-defs">');
  assert.ok(start >= 0, "index.html에 shared-defs가 있어야 합니다");
  const inner = html.slice(html.indexOf(">", start) + 1, html.indexOf("</defs>", start));
  const normalize = (text) => text.replace(/\s+/g, " ").replace(/> </g, "><").trim();
  assert.equal(normalize(inner), normalize(SHARED_SVG_DEFS));

  // 페이지 전체에서 id가 겹치지 않는다
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.join(",")}`);
});
