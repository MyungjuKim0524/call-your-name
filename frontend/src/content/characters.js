import { buildStandaloneCharacterSvg, getCharSVG } from "./characterSvg.js";
import { svgStringToElement } from "./svgDom.js";

/**
 * V2 캐릭터 3총사 메타데이터와 렌더 계약 (D-012·D-020·D-024, docs/design/CHARACTERS.md).
 * 그림은 characterSvg.js(확정본, 2026-12-18)가 만들고 DOM 삽입은 svgDom.js의 안전 변환기만 쓴다.
 */
export const CHARACTERS = Object.freeze({
  banjjak: Object.freeze({
    characterId: "banjjak",
    name: "별둥",
    role: "이름 · 응원",
  }),
  pogeun: Object.freeze({
    characterId: "pogeun",
    name: "버몽",
    role: "위로",
  }),
  todak: Object.freeze({
    characterId: "todak",
    name: "잎콩",
    role: "격려 · 편지",
  }),
});

const FALLBACK_META = Object.freeze({
  characterId: "cabin-friends",
  name: "오두막 친구들",
  role: "함께 있음",
});

/**
 * 장면 데이터가 쓰는 포즈 이름 → 그림 모듈의 포즈(default·cheer·comfort·sleepy)와 표정 옵션.
 * 알 수 없는 이름은 기본 포즈로 그린다.
 */
const POSE_TABLE = Object.freeze({
  idle: Object.freeze({ pose: "default" }),
  default: Object.freeze({ pose: "default" }),
  greet: Object.freeze({ pose: "default" }),
  smile: Object.freeze({ pose: "default", smile: true }),
  listen: Object.freeze({ pose: "comfort" }),
  comfort: Object.freeze({ pose: "comfort" }),
  cheer: Object.freeze({ pose: "cheer" }),
  fist: Object.freeze({ pose: "cheer" }),
  wave: Object.freeze({ pose: "cheer" }),
  rest: Object.freeze({ pose: "sleepy" }),
  sleepy: Object.freeze({ pose: "sleepy" }),
});

const MOTION_CLASS_BY_POSE = Object.freeze({
  default: "char-idle pup-anim-breathe",
  cheer: "pup-anim-cheer",
  comfort: "pup-anim-comfort",
  sleepy: "pup-anim-breathe",
});

export function resolveCharacterPose(poseName) {
  const entry = Object.hasOwn(POSE_TABLE, poseName) ? POSE_TABLE[poseName] : POSE_TABLE.default;
  return { pose: entry.pose, smile: Boolean(entry.smile) };
}

function buildSvgString(characterId, options, extraClass) {
  const resolved = resolveCharacterPose(options.pose);
  return getCharSVG(characterId, {
    pose: resolved.pose,
    smile: options.smile ?? resolved.smile,
    flip: Boolean(options.flip),
    showProp: options.showProp ?? true,
    extraClass: extraClass ?? "",
  });
}

/**
 * 캐릭터 카드 DOM을 만든다. innerHTML을 쓰지 않는다.
 * @param {Document} doc
 * @param {string} characterId banjjak | pogeun | todak (그 밖의 값은 그림 없는 안내 카드)
 * @param {{ pose?: string, smile?: boolean, flip?: boolean, showProp?: boolean, animate?: boolean, showRole?: boolean }} [options]
 */
export function createCharacterElement(doc, characterId, options = {}) {
  const known = Object.hasOwn(CHARACTERS, characterId);
  const meta = known ? CHARACTERS[characterId] : FALLBACK_META;

  const card = doc.createElement("div");
  card.className = "character-card";
  card.setAttribute("role", "img");
  card.setAttribute("aria-label", `${meta.name} (${meta.role})`);
  card.dataset.characterId = meta.characterId;
  if (options.pose) {
    card.dataset.pose = options.pose;
  }

  if (known) {
    const resolved = resolveCharacterPose(options.pose);
    const extraClass = options.animate === false ? "" : MOTION_CLASS_BY_POSE[resolved.pose];

    // 카드 전체가 이름·역할로 읽히므로 그림은 보조기기에서 숨긴다.
    const art = doc.createElement("div");
    art.className = "character-art";
    art.setAttribute("aria-hidden", "true");
    art.appendChild(svgStringToElement(doc, buildSvgString(characterId, options, extraClass)));
    card.appendChild(art);
  }

  const nameEl = doc.createElement("span");
  nameEl.className = "character-name";
  nameEl.textContent = meta.name;
  card.appendChild(nameEl);

  if (options.showRole !== false) {
    const roleEl = doc.createElement("span");
    roleEl.className = "character-role";
    roleEl.textContent = meta.role;
    card.appendChild(roleEl);
  }

  return card;
}

/**
 * 이미지 변환(Blob → Image → Canvas)용 단독 SVG 문자열 (IP-03).
 * 페이지 DOM 없이 그려지도록 공용 defs와 크기를 넣고, 모션 클래스는 붙이지 않는다.
 * @param {string} characterId
 * @param {{ pose?: string, smile?: boolean, flip?: boolean, showProp?: boolean, size?: number }} [options]
 */
export function createStandaloneCharacterSvg(characterId, options = {}) {
  if (!Object.hasOwn(CHARACTERS, characterId)) {
    throw new Error(`알 수 없는 캐릭터: ${characterId}`);
  }
  return buildStandaloneCharacterSvg(buildSvgString(characterId, options, ""), { size: options.size });
}
