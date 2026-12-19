import { svgStringToElement } from "./svgDom.js";

/**
 * 자체 제작 UI 인라인 SVG 소품·아이콘 모듈 (V2-P1-11, RIGHTS §1).
 *
 * - 외부 아이콘 세트·이모지를 쓰지 않고 svgDom.js 안전 변환기(createElementNS)로만 DOM을 만든다.
 * - 모든 아이콘은 문서 내 id 중복이 없으며(id 속성 미사용), 글자 라벨과 함께 쓰므로 aria-hidden="true"로 둔다(L05).
 */
const ICON_SVG_STRINGS = Object.freeze({
  mailbox:
    '<svg viewBox="0 0 36 36" class="ui-icon ui-icon--mailbox">' +
    '<path d="M5 10.5 C5 9 6.2 8 7.7 8 L28.3 8 C29.8 8 31 9 31 10.5 L31 25.5 C31 27 29.8 28 28.3 28 L7.7 28 C6.2 28 5 27 5 25.5 Z" fill="none" stroke="#3e3636" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M6.4 9.6 L18 19.2 L29.6 9.6" fill="none" stroke="#3e3636" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>",

  book:
    '<svg viewBox="0 0 36 36" class="ui-icon ui-icon--book">' +
    '<path d="M9.5 6.5 L25.5 6.5 C27 6.5 28 7.6 28 9 L28 27 C28 28.4 27 29.5 25.5 29.5 L9.5 29.5 C8.2 29.5 7.5 28.5 7.5 27.3 L7.5 8.7 C7.5 7.5 8.2 6.5 9.5 6.5 Z" fill="none" stroke="#3e3636" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<line x1="13" y1="6.5" x2="13" y2="29.5" stroke="#3e3636" stroke-width="2.4" stroke-linecap="round"/>' +
    '<line x1="16.8" y1="13.5" x2="23.5" y2="13.5" stroke="#3e3636" stroke-width="2.2" stroke-linecap="round"/>' +
    '<line x1="16.8" y1="18.5" x2="21.8" y2="18.5" stroke="#3e3636" stroke-width="2.2" stroke-linecap="round"/>' +
    "</svg>",

  lamp:
    '<svg viewBox="0 0 80 64" class="cabin-lamp-svg">' +
    '<line x1="40" y1="0" x2="40" y2="20" stroke="#2d180c" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="40" cy="42" r="8.5" fill="#fff2ad" stroke="#3e3636" stroke-width="2.2"/>' +
    '<path d="M18 39 C18 24 27 18 40 18 C53 18 62 24 62 39 Z" fill="#f3b63a" stroke="#3e3636" stroke-width="3" stroke-linejoin="round"/>' +
    "</svg>",

  fireplace:
    '<svg viewBox="0 0 168 138" class="fireplace-svg">' +
    '<path d="M14 28 L154 28 L154 136 L14 136 Z" fill="#683d25" stroke="#26150b" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<path d="M5 14 C5 12 6.5 11 8.5 11 L159.5 11 C161.5 11 163 12 163 14 L163 26 C163 28 161.5 29 159.5 29 L8.5 29 C6.5 29 5 28 5 26 Z" fill="#7c4a2e" stroke="#26150b" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<path d="M38 136 L38 88 C38 60 56 46 84 46 C112 46 130 60 130 88 L130 136 Z" fill="#231209" stroke="#26150b" stroke-width="3.5"/>' +
    '<g class="fireplace-flame">' +
    '<path d="M84 68 C72 84 65 98 67 112 C69 122 76 128 84 128 C92 128 99 122 101 112 C103 98 96 84 84 68 Z" fill="#f26b1d"/>' +
    '<path d="M84 83 C77 95 73 105 75 115 C76 121 80 125 84 125 C88 125 92 121 93 115 C95 105 91 95 84 83 Z" fill="#f9b233"/>' +
    '<path d="M84 99 C80 107 79 114 80.5 119.5 C81.5 122 83 123.5 84 123.5 C85 123.5 86.5 122 87.5 119.5 C89 114 88 107 84 99 Z" fill="#fff6c4"/>' +
    "</g>" +
    '<line x1="10" y1="135" x2="158" y2="135" stroke="#26150b" stroke-width="4" stroke-linecap="round"/>' +
    "</svg>",

  play:
    '<svg viewBox="0 0 18 18" class="ui-icon ui-icon--play">' +
    '<path d="M4.5 3.2 L14.8 9 L4.5 14.8 Z" fill="#3e3636" stroke="#3e3636" stroke-width="1.5" stroke-linejoin="round"/>' +
    "</svg>",
});

/**
 * 자체 제작 인라인 SVG 요소를 만든다.
 * @param {Document} doc
 * @param {"mailbox"|"book"|"lamp"|"fireplace"|"play"} iconName
 * @returns {Element}
 */
export function createUiIcon(doc, iconName) {
  if (!Object.hasOwn(ICON_SVG_STRINGS, iconName)) {
    throw new Error(`알 수 없는 UI 아이콘: ${String(iconName)}`);
  }
  const el = svgStringToElement(doc, ICON_SVG_STRINGS[iconName]);
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("focusable", "false");
  return el;
}
