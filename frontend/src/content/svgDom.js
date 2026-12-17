/**
 * 자체 생성 SVG 문자열 → DOM 노드 변환기 (V2-P1-04).
 *
 * 프로젝트 규칙상 innerHTML·insertAdjacentHTML 등 HTML 문자열 삽입을 쓰지 않는다(테스트가 강제).
 * characterSvg.js가 만드는 SVG는 단순한 형태(큰따옴표 속성, 자체 닫힘 태그, <title> 텍스트)라
 * 작은 토크나이저로 읽어 createElementNS + setAttribute로만 노드를 만든다.
 * 허용 목록 밖의 태그·속성, on* 속성, 엔티티(&), 짝이 맞지 않는 태그는 오류로 처리한다.
 */

export const SVG_NS = "http://www.w3.org/2000/svg";

const ALLOWED_TAGS = new Set(["svg", "title", "g", "path", "ellipse", "circle", "line"]);

const ALLOWED_ATTRIBUTES = new Set([
  "aria-label",
  "class",
  "cx",
  "cy",
  "d",
  "fill",
  "filter",
  "opacity",
  "r",
  "role",
  "rx",
  "ry",
  "stroke",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-width",
  "style",
  "transform",
  "viewBox",
  "x1",
  "x2",
  "y1",
  "y2",
]);

const TOKEN_PATTERN =
  /<(\/?)([A-Za-z][A-Za-z0-9]*)((?:\s+[A-Za-z_:][-A-Za-z0-9_:.]*="[^"<>]*")*)\s*(\/?)>|([^<]+)/gy;
const ATTRIBUTE_PATTERN = /\s+([A-Za-z_:][-A-Za-z0-9_:.]*)="([^"<>]*)"/g;

/**
 * @param {Document} doc createElementNS를 가진 문서
 * @param {string} svgString characterSvg.js가 만든 루트 <svg> 문자열
 * @returns {Element} 루트 svg 요소(아직 문서에 붙지 않음)
 */
export function svgStringToElement(doc, svgString) {
  if (typeof svgString !== "string" || !svgString.startsWith("<svg")) {
    throw new Error("SVG 문자열이 <svg로 시작하지 않습니다.");
  }
  if (typeof doc.createElementNS !== "function") {
    throw new Error("문서에 createElementNS가 없습니다.");
  }

  let root = null;
  const stack = [];
  TOKEN_PATTERN.lastIndex = 0;

  let consumed = 0;
  let match;
  while ((match = TOKEN_PATTERN.exec(svgString)) !== null) {
    consumed = TOKEN_PATTERN.lastIndex;
    const [, closing, tagName, attributeText, selfClosing, text] = match;

    if (text !== undefined) {
      if (/&/.test(text)) throw new Error("SVG 텍스트에 엔티티는 허용하지 않습니다.");
      const parent = stack.at(-1);
      if (!parent || parent.tagName !== "title") {
        throw new Error("SVG 텍스트는 <title> 안에서만 허용합니다.");
      }
      parent.element.textContent = text;
      continue;
    }

    if (closing) {
      const open = stack.pop();
      if (!open || open.tagName !== tagName) {
        throw new Error(`SVG 태그가 짝이 맞지 않습니다: </${tagName}>`);
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) {
      throw new Error(`허용하지 않는 SVG 태그: <${tagName}>`);
    }
    const element = doc.createElementNS(SVG_NS, tagName);

    ATTRIBUTE_PATTERN.lastIndex = 0;
    let attributeMatch;
    let attributeConsumed = 0;
    while ((attributeMatch = ATTRIBUTE_PATTERN.exec(attributeText)) !== null) {
      attributeConsumed = ATTRIBUTE_PATTERN.lastIndex;
      const [, name, value] = attributeMatch;
      if (/^on/i.test(name) || !ALLOWED_ATTRIBUTES.has(name)) {
        throw new Error(`허용하지 않는 SVG 속성: ${name}`);
      }
      if (/&/.test(value)) throw new Error("SVG 속성 값에 엔티티는 허용하지 않습니다.");
      element.setAttribute(name, value);
    }
    if (attributeConsumed !== attributeText.length) {
      throw new Error(`SVG 속성을 읽지 못했습니다: <${tagName}>`);
    }

    const parent = stack.at(-1);
    if (parent) {
      parent.element.appendChild(element);
    } else if (root === null) {
      root = element;
    } else {
      throw new Error("SVG 루트가 둘 이상입니다.");
    }

    if (!selfClosing) {
      stack.push({ tagName, element });
    }
  }

  if (consumed !== svgString.length) {
    throw new Error("SVG 문자열 끝까지 읽지 못했습니다.");
  }
  if (stack.length !== 0 || root === null || root.tagName.toLowerCase() !== "svg") {
    throw new Error("SVG 태그가 닫히지 않았습니다.");
  }
  return root;
}
