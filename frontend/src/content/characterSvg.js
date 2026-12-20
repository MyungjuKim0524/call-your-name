/**
 * 구름에 기대 — 강아지 3총사 SVG 문자열 생성기 (V2-P1-04)
 *
 * 원본(확정본): docs/assets/characters/characters.js (2026-12-18 사용자 확정, 권리: docs/assets/RIGHTS.md).
 * 그림 데이터와 생성 로직은 원본과 같으며 frontend 통합을 위해 다음만 더했다.
 *   - extraClass 고정 목록 필터(속성 주입 방지)
 *   - 공용 defs 마크업 상수와 단독 SVG(이미지 변환용) 생성 함수
 * 원본과 출력이 달라지지 않는지는 frontend/tests/characterSvg.test.mjs가 검사한다.
 * 이 모듈은 문자열만 만든다. DOM 삽입은 svgDom.js의 안전 변환기를 쓴다(innerHTML 금지).
 * 스타일: 크레용·오일 파스텔 붓터치 + 아담한 봉제인형 비율 + 수채화 볼터치
 */

export const CHARACTER_ART = [
  {
    id: 'pogeun',
    name: '버몽',
    role: '위로 담당',
    propName: '연하늘 담요 · 버터색 머그컵',
    palette: [
      { label: '밀크 크림 털', hex: '#FAF0DC' },
      { label: '귀 음영', hex: '#F0DAB9' },
      { label: '크레용 외곽선', hex: '#4A3C36' },
      { label: '연하늘 담요', hex: '#E1EFF9' },
      { label: '버터색 머그컵', hex: '#FFE9A8' },
    ],
  },
  {
    id: 'todak',
    name: '잎콩',
    role: '격려 · 편지 배달',
    propName: '하트 단추 우편 가방 · 세잎클로버',
    palette: [
      { label: '주황 코기 털', hex: '#EFA962' },
      { label: '크림 털', hex: '#FFF8EC' },
      { label: '크레용 외곽선', hex: '#4A3C36' },
      { label: '우편 가방', hex: '#DEC19E' },
      { label: '세잎클로버', hex: '#9FC985' },
    ],
  },
  {
    id: 'banjjak',
    name: '별둥',
    role: '이름 부르기 · 응원',
    propName: '별 지팡이 · 작은 응원 깃발',
    palette: [
      { label: '화이트 솜털', hex: '#FFFCF8' },
      { label: '귀 안쪽 핑크', hex: '#FFD8E4' },
      { label: '크레용 외곽선', hex: '#4A3C36' },
      { label: '별 지팡이', hex: '#FFF0A8' },
      { label: '응원 깃발', hex: '#E0F0F4' },
    ],
  },
];

// 크레용 플랫·수채화 스타일이므로 추가 gradient/filter defs 불필요
export const CHARACTER_DEFS = '';

/**
 * 페이지 공용 defs(크레용 필터·볼터치 그라데이션) 내용. frontend/index.html의 <defs id="shared-defs">와 같아야 하며
 * 같은지는 테스트가 검사한다. 단독 SVG(이미지 변환)에는 이 마크업을 SVG 안에 넣는다.
 */
export const SHARED_SVG_DEFS = `<filter id="crayonBrush" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.15" numOctaves="3" seed="11" result="noise" />
<feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G" />
</filter>
<radialGradient id="blushPink" cx="50%" cy="50%" r="50%">
<stop offset="0%" stop-color="#ff8fb3" stop-opacity="0.72" />
<stop offset="65%" stop-color="#ffb3ca" stop-opacity="0.32" />
<stop offset="100%" stop-color="#ffb3ca" stop-opacity="0" />
</radialGradient>
<radialGradient id="blushPeach" cx="50%" cy="50%" r="50%">
<stop offset="0%" stop-color="#ff9494" stop-opacity="0.65" />
<stop offset="68%" stop-color="#ffb8ad" stop-opacity="0.28" />
<stop offset="100%" stop-color="#ffb8ad" stop-opacity="0" />
</radialGradient>`;

/** getCharSVG의 extraClass로 허용하는 클래스. 그 밖의 값은 버린다(속성 주입 방지). */
export const ALLOWED_EXTRA_CLASSES = Object.freeze([
  'char-idle',
  'pup-anim-breathe',
  'pup-anim-comfort',
  'pup-anim-cheer',
  'pup-anim-wag',
]);
const ALLOWED_CLASS_SET = new Set(ALLOWED_EXTRA_CLASSES);

function sanitizeExtraClass(value) {
  if (typeof value !== 'string') return '';
  return value
    .split(/\s+/)
    .filter((token) => ALLOWED_CLASS_SET.has(token))
    .join(' ');
}

const VALID_POSES = new Set(['default', 'cheer', 'comfort', 'sleepy']);
const CHAR_MAP = Object.fromEntries(CHARACTER_ART.map((c) => [c.id, c]));

const LINE = '#4A3C36';
const INK = '#2E2626';
const STROKE_MAIN = `stroke="${LINE}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"`;
const STROKE_HEAD = `stroke="${LINE}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"`;

/**
 * 공용 구름 날개 (D-012: 깃털 천사 날개가 아니라 솜뭉치 구름 덩어리 윤곽, 깃털 결 선 없음)
 * 몽실한 둥근 덩어리 4개가 겹친 윤곽 + 아래쪽 옅은 음영
 */
function renderCloudWings(yOffset, wingLTransform, wingRTransform) {
  const dy = yOffset;
  const L = `M98 ${160 + dy} C96 ${147 + dy} 82 ${139 + dy} 70 ${146 + dy} C58 ${139 + dy} 43 ${147 + dy} 46 ${160 + dy} C37 ${167 + dy} 41 ${181 + dy} 54 ${182 + dy} C58 ${192 + dy} 76 ${194 + dy} 84 ${186 + dy} C97 ${186 + dy} 101 ${171 + dy} 98 ${160 + dy} Z`;
  const R = `M162 ${160 + dy} C164 ${147 + dy} 178 ${139 + dy} 190 ${146 + dy} C202 ${139 + dy} 217 ${147 + dy} 214 ${160 + dy} C223 ${167 + dy} 219 ${181 + dy} 206 ${182 + dy} C202 ${192 + dy} 184 ${194 + dy} 176 ${186 + dy} C163 ${186 + dy} 159 ${171 + dy} 162 ${160 + dy} Z`;
  // 날개 전체 크기 0.7배: 몸에 붙는 안쪽 끝(어깨)을 기준점으로 축소, 선 굵기는 보이는 굵기 유지
  const scaleL = `translate(97 ${167 + dy}) scale(0.7) translate(-97 ${-(167 + dy)})`;
  const scaleR = `translate(163 ${167 + dy}) scale(0.7) translate(-163 ${-(167 + dy)})`;
  const shadeL = `M50 ${176 + dy} C56 ${181 + dy} 70 ${183 + dy} 80 ${179 + dy}`;
  const shadeR = `M210 ${176 + dy} C204 ${181 + dy} 190 ${183 + dy} 180 ${179 + dy}`;
  return `<g class="pup-wing-l" style="transform-box: fill-box; transform-origin: 96% 48%;"><g${wingLTransform ? ` transform="${wingLTransform}"` : ''}><g transform="${scaleL}"><path d="${L}" fill="#FFFFFF" stroke="#8599AB" stroke-width="3.7" stroke-linejoin="round"/><path d="${shadeL}" fill="none" stroke="#DCE7F1" stroke-width="4.3" stroke-linecap="round"/></g></g></g><g class="pup-wing-r" style="transform-box: fill-box; transform-origin: 4% 48%;"><g${wingRTransform ? ` transform="${wingRTransform}"` : ''}><g transform="${scaleR}"><path d="${R}" fill="#FFFFFF" stroke="#8599AB" stroke-width="3.7" stroke-linejoin="round"/><path d="${shadeR}" fill="none" stroke="#DCE7F1" stroke-width="4.3" stroke-linecap="round"/></g></g></g>`;
}

/**
 * 공용 눈썹 + 영롱한 봉제인형 눈망울
 * mode: 'open' | 'smile' | 'softClosed' | 'sleepy' | 'gentle'
 */
function renderFaceEyes(mode, lx, rx, y, browColor, irisColor = INK) {
  const brows = `<path d="M${lx - 6.5} ${y - 13.5} Q${lx} ${y - 15.8} ${lx + 6.5} ${y - 13.2}" fill="none" stroke="${browColor}" stroke-width="2.1" stroke-linecap="round"/><path d="M${rx + 6.5} ${y - 13.5} Q${rx} ${y - 15.8} ${rx - 6.5} ${y - 13.2}" fill="none" stroke="${browColor}" stroke-width="2.1" stroke-linecap="round"/>`;

  if (mode === 'smile') {
    return `${brows}<path d="M${lx - 7} ${y + 1.5} Q${lx} ${y - 7} ${lx + 7} ${y + 1.5}" fill="none" stroke="${LINE}" stroke-width="2.9" stroke-linecap="round"/><path d="M${rx - 7} ${y + 1.5} Q${rx} ${y - 7} ${rx + 7} ${y + 1.5}" fill="none" stroke="${LINE}" stroke-width="2.9" stroke-linecap="round"/>`;
  }
  if (mode === 'softClosed') {
    return `${brows}<path d="M${lx - 7} ${y - 0.5} Q${lx} ${y + 5.8} ${lx + 7} ${y - 0.5}" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/><path d="M${rx - 7} ${y - 0.5} Q${rx} ${y + 5.8} ${rx + 7} ${y - 0.5}" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/>`;
  }
  if (mode === 'sleepy') {
    return `${brows}<path d="M${lx - 7} ${y + 1.5} Q${lx} ${y + 6} ${lx + 7} ${y + 1.5}" fill="none" stroke="${LINE}" stroke-width="2.7" stroke-linecap="round"/><path d="M${rx - 7} ${y + 1.5} Q${rx} ${y + 6} ${rx + 7} ${y + 1.5}" fill="none" stroke="${LINE}" stroke-width="2.7" stroke-linecap="round"/>`;
  }
  const rxEye = mode === 'gentle' ? 6.4 : 7.0;
  const ryEye = mode === 'gentle' ? 7.3 : 8.2;
  return `${brows}<ellipse cx="${lx}" cy="${y}" rx="${rxEye}" ry="${ryEye}" fill="${irisColor}"/><circle cx="${lx - 2.1}" cy="${y - 2.8}" r="2.6" fill="#FFFFFF"/><circle cx="${lx + 2.2}" cy="${y + 2.4}" r="1.25" fill="#FFFFFF" opacity="0.9"/><ellipse cx="${rx}" cy="${y}" rx="${rxEye}" ry="${ryEye}" fill="${irisColor}"/><circle cx="${rx - 2.1}" cy="${y - 2.8}" r="2.6" fill="#FFFFFF"/><circle cx="${rx + 2.2}" cy="${y + 2.4}" r="1.25" fill="#FFFFFF" opacity="0.9"/>`;
}

/**
 * 공용 작은 코 + 오물오물/방긋 입
 */
function renderNoseMouth(y, openSmile, sleepyDot) {
  const nose = `<ellipse cx="130" cy="${y}" rx="4.2" ry="2.8" fill="${LINE}"/>`;
  if (sleepyDot) {
    return `${nose}<circle cx="130" cy="${y + 8.5}" r="2.9" fill="#FF94AA" stroke="${LINE}" stroke-width="2.1"/>`;
  }
  if (openSmile) {
    return `${nose}<path d="M121 ${y + 6.5} Q130 ${y + 9} 139 ${y + 6.5} Q137.5 ${y + 18.5} 130 ${y + 18.5} Q122.5 ${y + 18.5} 121 ${y + 6.5} Z" fill="#FF94AA" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>`;
  }
  return `${nose}<path d="M123 ${y + 7.5} Q126.5 ${y + 11.2} 130 ${y + 6.2} Q133.5 ${y + 11.2} 137 ${y + 7.5}" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/**
 * 1. 버몽 (구 포근이, 비숑·푸들 몽글 곱슬 실루엣, 앉은 자세, 연하늘 담요 + 버터색 머그컵)
 */
function buildPogeun(pose, smile, showProp) {
  const fur = '#FAF0DC';
  const ear = '#F0DAB9';

  const headTilt =
    pose === 'comfort'
      ? 'rotate(-3.5 130 144)'
      : pose === 'sleepy'
        ? 'translate(0 3) rotate(3.5 130 144)'
        : pose === 'cheer'
          ? 'translate(0 -3)'
          : '';

  const wingLTransform = pose === 'cheer' ? 'rotate(12 92 154)' : pose === 'sleepy' ? 'rotate(-10 92 154)' : '';
  const wingRTransform = pose === 'cheer' ? 'rotate(-12 168 154)' : pose === 'sleepy' ? 'rotate(10 168 154)' : '';

  const eyeMode = smile
    ? 'smile'
    : pose === 'cheer'
      ? 'smile'
      : pose === 'sleepy'
        ? 'sleepy'
        : pose === 'comfort'
          ? 'gentle'
          : 'softClosed';

  // 팔이 머그컵 바깥쪽에서 곡선으로 감싸 내려와 앞발로 쿠션 양옆을 꼬옥 받치는 구도
  const arms =
    pose === 'cheer'
      ? `<path d="M97 166 C83 157 77 145 84 138 C90 132 100 141 106 155" fill="${fur}" ${STROKE_MAIN}/><path d="M163 166 C177 157 183 145 176 138 C170 132 160 141 154 155" fill="${fur}" ${STROKE_MAIN}/>`
      : pose === 'sleepy'
        ? `<path d="M95 166 C85 179 90 196 108 197 C116 197 119 190 113 185 C106 181 102 175 103 166" fill="${fur}" ${STROKE_MAIN}/><path d="M165 166 C175 179 170 196 152 197 C144 197 141 190 147 185 C154 181 158 175 157 166" fill="${fur}" ${STROKE_MAIN}/>`
        : `<path d="M95 165 C84 178 89 195 107 196 C115 196 118 189 112 184 C105 180 102 174 103 165" fill="${fur}" ${STROKE_MAIN}/><path d="M165 165 C176 178 171 195 153 196 C145 196 142 189 148 184 C155 180 158 174 157 165" fill="${fur}" ${STROKE_MAIN}/>`;

  // 버터색 머그컵: 위쪽 양 모서리가 앞발 위쪽(y≈174)에 오고, 앞발(y≈184~196)이 쿠션 양옆 허리를 감싸 안음
  const mugTransform =
    pose === 'cheer'
      ? 'translate(106 211) scale(1.05) rotate(-4)'
      : pose === 'sleepy'
        ? 'translate(127 187) scale(1.15) rotate(-3)'
        : 'translate(127 186) scale(1.15)';

  const prop = showProp
    ? `<g class="pup-prop" style="transform-box: fill-box; transform-origin: 50% 65%;"><path d="M104 200 C86 201 74 209 68 220 C63 228 61 233 69 235 C80 238 100 234 116 233 C129 232 138 235 143 229 C147 223 140 213 134 206 C128 199 117 199 104 200 Z" fill="#E1EFF9" stroke="${LINE}" stroke-width="2.6" stroke-linejoin="round"/><path d="M78 228 Q96 222 118 225 M91 214 Q106 210 120 214" fill="none" stroke="#9BB6CC" stroke-width="2" stroke-linecap="round"/><g transform="${mugTransform}"><path d="M-3 -17 C-7 -21 -1 -24 -4 -28 M4 -17 C0 -21 6 -24 3 -28" fill="none" stroke="#B8C8D8" stroke-width="2.2" stroke-linecap="round"/><path d="M12 -7 C25 -9 25 7 11 7" fill="none" stroke="${LINE}" stroke-width="2.7" stroke-linecap="round"/><path d="M-14 -12 L14 -12 C15 3 12 13 0 13 C-12 13 -15 3 -14 -12 Z" fill="#FFE9A8" stroke="${LINE}" stroke-width="2.7" stroke-linejoin="round"/><ellipse cx="0" cy="-12" rx="14" ry="3.6" fill="#E8B77A" stroke="${LINE}" stroke-width="2.3"/><path d="M-9 -3 Q-8 3 -5 6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/></g></g>`
    : '';

  return `<ellipse cx="130" cy="235" rx="48" ry="6.5" fill="#DFD7CB" opacity="0.58"/>${renderCloudWings(3, wingLTransform, wingRTransform)}<g class="pup-tail" style="transform-box: fill-box; transform-origin: 92% 78%;"><path d="M87 206 C72 208 61 198 64 188 C67 180 77 181 82 189 C85 186 90 192 88 200 Z" fill="${fur}" ${STROKE_MAIN}/></g><g class="pup-body" style="transform-box: fill-box; transform-origin: 50% 95%;"><path d="M101 146 C87 164 83 193 89 216 C93 230 107 235 130 235 C153 235 167 230 171 216 C177 193 173 164 159 146 Z" fill="${fur}" ${STROKE_MAIN}/><g transform="rotate(-14 97 222)"><ellipse cx="97" cy="222" rx="17" ry="13.5" fill="${fur}" ${STROKE_MAIN}/><ellipse cx="97" cy="225" rx="5.5" ry="4.2" fill="#F2B5AE"/><circle cx="90" cy="217.5" r="2.2" fill="#F2B5AE"/><circle cx="97" cy="215.5" r="2.2" fill="#F2B5AE"/><circle cx="104" cy="217.5" r="2.2" fill="#F2B5AE"/></g><g transform="rotate(14 163 222)"><ellipse cx="163" cy="222" rx="17" ry="13.5" fill="${fur}" ${STROKE_MAIN}/><ellipse cx="163" cy="225" rx="5.5" ry="4.2" fill="#F2B5AE"/><circle cx="156" cy="217.5" r="2.2" fill="#F2B5AE"/><circle cx="163" cy="215.5" r="2.2" fill="#F2B5AE"/><circle cx="170" cy="217.5" r="2.2" fill="#F2B5AE"/></g></g><g class="pup-head" style="transform-box: fill-box; transform-origin: 50% 90%;"><g${headTilt ? ` transform="${headTilt}"` : ''}><g class="pup-ear-l" style="transform-box: fill-box; transform-origin: 86% 24%;"><path d="M88 78 C66 76 53 94 56 114 C58 130 71 138 83 130 C90 125 91 105 88 78 Z" fill="${ear}" ${STROKE_HEAD}/></g><g class="pup-ear-r" style="transform-box: fill-box; transform-origin: 14% 24%;"><path d="M172 78 C194 76 207 94 204 114 C202 130 189 138 177 130 C170 125 169 105 172 78 Z" fill="${ear}" ${STROKE_HEAD}/></g><path d="M106 64 C113 56 123 55 130 59 C137 55 147 56 154 64 C166 63 177 72 178 84 C186 92 187 106 182 117 C184 130 174 144 160 150 C150 154 142 155 130 155 C118 155 110 154 100 150 C86 144 76 130 78 117 C73 106 74 92 82 84 C83 72 94 63 106 64 Z" fill="${fur}" stroke="none"/><path d="M105 152 C103 151 101 151 100 150 C86 144 76 130 78 117 C73 106 74 92 82 84 C83 72 94 63 106 64 C113 56 123 55 130 59 C137 55 147 56 154 64 C166 63 177 72 178 84 C186 92 187 106 182 117 C184 130 174 144 160 150 C159 151 157 151 155 152" fill="none" ${STROKE_HEAD}/><ellipse cx="130" cy="154" rx="31" ry="12" fill="${fur}"/><ellipse cx="97" cy="127" rx="13" ry="7.8" fill="url(#blushPeach)"/><ellipse cx="163" cy="127" rx="13" ry="7.8" fill="url(#blushPeach)"/>${renderFaceEyes(eyeMode, 108, 152, 117, '#7A6252', '#5A3A28')}${renderNoseMouth(127, pose === 'cheer', false)}</g></g>${prop}${arms}`;
}

/**
 * 2. 잎콩 (구 토닥이, 웰시코기: 큰 둥근 삼각 귀, 낮고 통통한 체형, 짧은 다리, 크림+주황 투톤, 우편 가방 + 세잎클로버)
 */
function buildTodak(pose, smile, showProp) {
  const orange = '#EFA962';
  const cream = '#FFF8EC';

  const headTilt =
    pose === 'comfort'
      ? 'rotate(-3.5 130 148)'
      : pose === 'sleepy'
        ? 'translate(0 3) rotate(3 130 148)'
        : pose === 'cheer'
          ? 'translate(0 -3)'
          : '';

  const earLTransform = pose === 'sleepy' ? 'rotate(-14 96 86)' : pose === 'cheer' ? 'rotate(6 96 86)' : '';
  const earRTransform = pose === 'sleepy' ? 'rotate(14 164 86)' : pose === 'cheer' ? 'rotate(-6 164 86)' : '';
  const wingLTransform = pose === 'cheer' ? 'rotate(14 88 160)' : pose === 'sleepy' ? 'rotate(-10 88 160)' : '';
  const wingRTransform = pose === 'cheer' ? 'rotate(-14 172 160)' : pose === 'sleepy' ? 'rotate(10 172 160)' : '';

  const eyeMode = smile
    ? 'smile'
    : pose === 'cheer'
      ? 'smile'
      : pose === 'sleepy'
        ? 'sleepy'
        : pose === 'comfort'
          ? 'gentle'
          : 'open';

  // default/comfort: 양 앞발이 중앙(x=130)까지 모여 세잎클로버 줄기를 꽉 쥠
  const arms =
    pose === 'cheer'
      ? `<path d="M93 171 C78 163 72 151 78 143 C84 137 94 146 101 159" fill="${cream}" ${STROKE_MAIN}/><path d="M167 171 C182 163 188 151 182 143 C176 137 166 146 159 159" fill="${cream}" ${STROKE_MAIN}/>`
      : pose === 'sleepy'
        ? `<path d="M94 173 C86 185 90 197 101 195 C108 193 109 184 107 177" fill="${cream}" ${STROKE_MAIN}/><path d="M166 173 C174 185 170 197 159 195 C152 193 151 184 153 177" fill="${cream}" ${STROKE_MAIN}/>`
        : `<path d="M95 168 C89 184 104 198 124 195 C130 194 130 185 123 182 C113 178 106 172 105 163" fill="${cream}" ${STROKE_MAIN}/><path d="M165 168 C171 184 156 198 136 195 C130 194 130 185 137 182 C147 178 154 172 155 163" fill="${cream}" ${STROKE_MAIN}/>`;

  const isHoldingClover = pose === 'default' || pose === 'comfort';
  const cloverGraphic = `<path d="M0 3 Q-1.5 16 -3 29" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/><g fill="#9FC985" stroke="${LINE}" stroke-width="2.1" stroke-linejoin="round"><path d="M0 0 C-8 -6.5 -11 -16 -5 -19 C-1.5 -20.5 0 -16.5 0 -13.5 C0 -16.5 1.5 -20.5 5 -19 C11 -16 8 -6.5 0 0 Z"/><path d="M0 0 C-8 -6.5 -11 -16 -5 -19 C-1.5 -20.5 0 -16.5 0 -13.5 C0 -16.5 1.5 -20.5 5 -19 C11 -16 8 -6.5 0 0 Z" transform="rotate(-115)"/><path d="M0 0 C-8 -6.5 -11 -16 -5 -19 C-1.5 -20.5 0 -16.5 0 -13.5 C0 -16.5 1.5 -20.5 5 -19 C11 -16 8 -6.5 0 0 Z" transform="rotate(115)"/></g><circle cx="0" cy="0" r="2" fill="#7CA865"/>`;

  // 직접 들고 있지 않을 때(cheer, sleepy): 가방 안쪽에 깊숙이 꽂혀 덮개 뒤로 줄기가 들어가고 잎만 빼꼼 나옴
  const cloverInBag = !isHoldingClover
    ? `<g class="pup-prop" style="transform-box: fill-box; transform-origin: 50% 85%;"><g transform="translate(8, -14) rotate(22) scale(0.76)">${cloverGraphic}</g></g>`
    : '';

  const bagOnBody = showProp
    ? `<path d="M98 158 L172 205" fill="none" stroke="${LINE}" stroke-width="6.4" stroke-linecap="round"/><path d="M98 158 L172 205" fill="none" stroke="#D9BA9A" stroke-width="3" stroke-linecap="round"/><g transform="translate(178, 212) rotate(-12)">${cloverInBag}<path d="M-17 -12 L17 -12 C20 5 18 19 0 21 C-18 19 -20 5 -17 -12 Z" fill="#DEC19E" stroke="${LINE}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-19 -12 L19 -12 C19 2 10 7 0 7 C-10 7 -19 2 -19 -12 Z" fill="#EBD3B4" stroke="${LINE}" stroke-width="2.6" stroke-linejoin="round"/><path d="M0 -3.2 C-2.6 -5.8 -6 -2.4 -3.4 0.2 L0 3.6 L3.4 0.2 C6 -2.4 2.6 -5.8 0 -3.2 Z" fill="#B88464" stroke="${LINE}" stroke-width="1.3"/></g>`
    : '';

  const propClover =
    showProp && isHoldingClover
      ? `<g class="pup-prop" style="transform-box: fill-box; transform-origin: 50% 65%;"><g transform="translate(130, 184)">${cloverGraphic}</g></g>`
      : '';

  return `<ellipse cx="130" cy="235" rx="48" ry="6.5" fill="#DFD7CB" opacity="0.58"/>${renderCloudWings(9, wingLTransform, wingRTransform)}<g class="pup-tail" style="transform-box: fill-box; transform-origin: 90% 74%;"><path d="M84 206 C67 210 56 200 61 190 C65 182 76 184 85 193 Z" fill="${orange}" ${STROKE_MAIN}/><path d="M63 195 C65 190 70 189 74 192 C72 197 67 199 63 195 Z" fill="${cream}"/></g><g class="pup-body" style="transform-box: fill-box; transform-origin: 50% 95%;"><path d="M94 150 C79 166 75 193 84 214 C89 224 107 227 130 227 C153 227 171 224 176 214 C185 193 181 166 166 150 Z" fill="${orange}" ${STROKE_MAIN}/><path d="M102 153 C96 173 100 198 109 225 C120 227 140 227 151 225 C160 198 164 173 158 153 Q144 164 130 160 Q116 164 102 153 Z" fill="${cream}"/><path d="M90 212 C86 225 91 236 105 236 C116 236 120 227 118 218" fill="${cream}" ${STROKE_MAIN}/><path d="M100 234 L100 230 M108 234 L108 230" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/><path d="M170 212 C174 225 169 236 155 236 C144 236 140 227 142 218" fill="${cream}" ${STROKE_MAIN}/><path d="M152 234 L152 230 M160 234 L160 230" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>${bagOnBody}</g><g class="pup-head" style="transform-box: fill-box; transform-origin: 50% 90%;"><g${headTilt ? ` transform="${headTilt}"` : ''}><g class="pup-ear-l" style="transform-box: fill-box; transform-origin: 82% 84%;"><g${earLTransform ? ` transform="${earLTransform}"` : ''}><path d="M88 99 C72 89 55 67 61 53 C66 43 84 47 97 61 C105 69 111 77 114 83 Z" fill="${orange}" ${STROKE_HEAD}/><path d="M88 93 C77 84 67 68 69 60 C72 54 82 57 92 66 C98 72 102 77 106 82 Z" fill="#FFD8E4"/></g></g><g class="pup-ear-r" style="transform-box: fill-box; transform-origin: 18% 84%;"><g${earRTransform ? ` transform="${earRTransform}"` : ''}><path d="M172 99 C188 89 205 67 199 53 C194 43 176 47 163 61 C155 69 149 77 146 83 Z" fill="${orange}" ${STROKE_HEAD}/><path d="M172 93 C183 84 193 68 191 60 C188 54 178 57 168 66 C162 72 158 77 154 82 Z" fill="#FFD8E4"/></g></g><path d="M130 72 C151 71 166 79 174 91 C183 103 185 119 182 132 C183 146 172 157 157 161 C147 163 140 164 130 164 C120 164 113 163 103 161 C88 157 77 146 78 132 C75 119 77 103 86 91 C94 79 109 71 130 72 Z" fill="${orange}" stroke="none"/><path d="M123 78 C127 75 133 75 137 78 C139 92 139 104 145 111 C158 113 174 120 180 134 C177 150 159 163 130 163 C101 163 83 150 80 134 C86 120 102 113 115 111 C121 104 121 92 123 78 Z" fill="${cream}" stroke="none"/><path d="M105 161 C104 161 103 161 103 161 C88 157 77 146 78 132 C75 119 77 103 86 91 C94 79 109 71 130 72 C151 71 166 79 174 91 C183 103 185 119 182 132 C183 146 172 157 157 161 C157 161 156 161 155 161" fill="none" ${STROKE_HEAD}/><ellipse cx="130" cy="162" rx="30" ry="11" fill="${cream}"/><ellipse cx="97" cy="134" rx="13" ry="7.8" fill="url(#blushPeach)"/><ellipse cx="163" cy="134" rx="13" ry="7.8" fill="url(#blushPeach)"/>${renderFaceEyes(eyeMode, 108, 152, 123, '#FFF8EC', '#5A3A28')}${renderNoseMouth(133, pose === 'cheer', false)}</g></g>${propClover}${arms}`;
}

/**
 * 3. 별둥 (구 반짝이, 흰 털 스피츠: 짝짝이 귀, 서서 두 팔 든 활기찬 자세, 별 지팡이 + 작은 응원 깃발)
 */
function buildBanjjak(pose, smile, showProp) {
  const fur = '#FFFCF8';

  const headTilt =
    pose === 'comfort'
      ? 'rotate(-3.5 130 144)'
      : pose === 'sleepy'
        ? 'translate(0 3) rotate(3.5 130 144)'
        : pose === 'cheer'
          ? 'translate(0 -3)'
          : '';

  const earRTransform = pose === 'sleepy' ? 'rotate(14 164 78)' : pose === 'cheer' ? 'rotate(-6 164 78)' : '';
  const wingLTransform = pose === 'cheer' ? 'rotate(16 90 154)' : pose === 'sleepy' ? 'rotate(-12 90 154)' : '';
  const wingRTransform = pose === 'cheer' ? 'rotate(-16 170 154)' : pose === 'sleepy' ? 'rotate(12 170 154)' : '';

  const eyeMode = smile
    ? 'smile'
    : pose === 'cheer'
      ? 'smile'
      : pose === 'sleepy'
        ? 'sleepy'
        : pose === 'comfort'
          ? 'gentle'
          : 'open';

  const isRaised = pose === 'default' || pose === 'cheer';
  const raiseY = pose === 'cheer' ? -7 : 0;

  const arms = isRaised
    ? `<g transform="translate(0 ${raiseY})"><path d="M100 165 C83 159 67 147 63 137 C60 129 69 125 76 131 C84 137 92 145 103 151" fill="${fur}" ${STROKE_MAIN}/><path d="M160 165 C177 159 193 147 197 137 C200 129 191 125 184 131 C176 137 168 145 157 151" fill="${fur}" ${STROKE_MAIN}/></g>`
    : pose === 'comfort'
      ? `<path d="M100 165 C86 173 79 184 87 190 C94 195 103 186 107 177" fill="${fur}" ${STROKE_MAIN}/><path d="M160 165 C174 173 181 184 173 190 C166 195 157 186 153 177" fill="${fur}" ${STROKE_MAIN}/>`
      : `<path d="M100 167 C90 180 86 193 94 197 C101 200 107 189 108 180" fill="${fur}" ${STROKE_MAIN}/><path d="M160 167 C170 180 174 193 166 197 C159 200 153 189 152 180" fill="${fur}" ${STROKE_MAIN}/>`;

  const propTransformL = isRaised
    ? `translate(0 ${raiseY})`
    : pose === 'comfort'
      ? 'translate(16 46) rotate(-18 64 134)'
      : 'translate(22 54) rotate(-25 64 134)';
  const propTransformR = isRaised
    ? `translate(0 ${raiseY})`
    : pose === 'comfort'
      ? 'translate(-16 46) rotate(18 196 134)'
      : 'translate(-22 54) rotate(25 196 134)';

  const prop = showProp
    ? `<g class="pup-prop" style="transform-box: fill-box; transform-origin: 50% 55%;"><g transform="${propTransformL}"><line x1="68" y1="146" x2="54" y2="108" stroke="${LINE}" stroke-width="5.2" stroke-linecap="round"/><line x1="68" y1="146" x2="54" y2="108" stroke="#E2BF96" stroke-width="2.4" stroke-linecap="round"/><path d="M50 86 C52 83 55 83 56 87 L59 94 L66 95 C69 95 70 99 67 101 L61 106 L63 113 C64 116 61 118 58 116 L52 111 L46 115 C43 117 40 115 41 111 L44 104 L38 99 C35 97 37 94 40 94 L47 93 Z" fill="#FFF0A8" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/></g><g transform="${propTransformR}"><line x1="192" y1="146" x2="204" y2="96" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/><line x1="192" y1="146" x2="204" y2="96" stroke="#E2BF96" stroke-width="2.2" stroke-linecap="round"/><path d="M204 98 C214 94 222 102 232 100 L225 111 L231 120 C220 122 212 114 200 118 Z" fill="#E0F0F4" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="205" cy="95" r="3.1" fill="#E5C49E" stroke="${LINE}" stroke-width="2"/><path d="M214 104 L216 108 L220 108 L217 110.5 L218 114 L214 112 L210 114 L211 110.5 L208 108 L212 108 Z" fill="#FFF0A8" stroke="${LINE}" stroke-width="1.3" stroke-linejoin="round"/></g></g>`
    : '';

  return `<ellipse cx="130" cy="235" rx="44" ry="6.5" fill="#DFD7CB" opacity="0.58"/>${renderCloudWings(5, wingLTransform, wingRTransform)}<g class="pup-tail" style="transform-box: fill-box; transform-origin: 12% 84%;"><path d="M166 202 C185 198 198 183 195 172 C192 166 178 179 165 190" fill="${fur}" ${STROKE_MAIN}/></g><g class="pup-body" style="transform-box: fill-box; transform-origin: 50% 95%;"><path d="M101 146 C89 160 84 189 93 230 C95 236 115 236 119 229 L124 218 C130 218 138 217 145 215 L153 227 C159 235 176 230 177 220 C180 205 177 184 167 158 C164 152 159 148 154 146 Z" fill="${fur}" ${STROKE_MAIN}/></g><g class="pup-head" style="transform-box: fill-box; transform-origin: 50% 90%;"><g${headTilt ? ` transform="${headTilt}"` : ''}><g class="pup-ear-l" style="transform-box: fill-box; transform-origin: 86% 74%;"><path d="M88 88 C81 77 81 64 90 60 C99 56 105 66 103 76 Z" fill="#FFD8E4" ${STROKE_HEAD}/><path d="M101 72 C97 56 81 46 64 53 C52 58 52 72 63 77 C74 81 84 72 94 72 Z" fill="${fur}" ${STROKE_HEAD}/></g><g class="pup-ear-r" style="transform-box: fill-box; transform-origin: 18% 84%;"><g${earRTransform ? ` transform="${earRTransform}"` : ''}><path d="M156 72 C170 45 195 48 193 75 C191 96 175 115 164 120 Z" fill="${fur}" ${STROKE_HEAD}/><path d="M164 81 C172 66 183 67 182 80 C181 91 172 102 167 107 Z" fill="#FFD8E4"/></g></g><path d="M130 60 C148 59 163 67 171 79 C180 89 183 102 181 114 C186 127 179 143 166 151 C156 157 144 159 130 159 C116 159 104 157 94 151 C81 143 74 127 79 114 C77 102 80 89 89 79 C97 67 112 59 130 60 Z" fill="${fur}" stroke="none"/><path d="M105 156 C100 155 97 153 94 151 C81 143 74 127 79 114 C77 102 80 89 89 79 C97 67 112 59 130 60 C148 59 163 67 171 79 C180 89 183 102 181 114 C186 127 179 143 166 151 C163 153 160 155 155 156" fill="none" ${STROKE_HEAD}/><ellipse cx="130" cy="158" rx="30" ry="12" fill="${fur}"/><ellipse cx="97" cy="128" rx="13" ry="7.8" fill="url(#blushPink)"/><ellipse cx="163" cy="128" rx="13" ry="7.8" fill="url(#blushPink)"/>${renderFaceEyes(eyeMode, 109, 151, 118, '#6B5A52', INK)}${renderNoseMouth(128, pose !== 'comfort' && pose !== 'sleepy', pose === 'sleepy')}</g></g>${prop}${arms}`;
}

const BUILDERS = {
  pogeun: buildPogeun,
  todak: buildTodak,
  banjjak: buildBanjjak,
};

/**
 * 캐릭터 SVG 문자열 반환
 * @param {'pogeun'|'todak'|'banjjak'} id
 * @param {{ extraClass?: string, flip?: boolean, smile?: boolean, pose?: 'default'|'cheer'|'comfort'|'sleepy', showProp?: boolean }} [options]
 * @returns {string}
 */
export function getCharSVG(id, options = {}) {
  const safeId = CHAR_MAP[id] ? id : 'pogeun';
  const meta = CHAR_MAP[safeId];
  const {
    extraClass: rawExtraClass = 'char-idle',
    flip = false,
    smile = false,
    pose = 'default',
    showProp = true,
  } = options;

  const extraClass = sanitizeExtraClass(rawExtraClass);
  const safePose = VALID_POSES.has(pose) ? pose : 'default';
  const inner = BUILDERS[safeId](safePose, Boolean(smile), Boolean(showProp));
  const flipAttr = flip ? ' transform="translate(260, 0) scale(-1, 1)"' : '';

  return `<svg viewBox="0 0 260 260" class="w-full h-full svg-char ${extraClass}" role="img" aria-label="${meta.name}"><title>${meta.name}</title><g filter="url(#crayonBrush)"${flipAttr}>${inner}</g></svg>`;
}

/**
 * 이미지 변환(Blob → Image → Canvas)용 단독 SVG 문자열.
 * 페이지 DOM 없이도 그려지도록 xmlns·크기·공용 defs를 넣는다. getCharSVG(id, { extraClass: '' }) 결과를 받는다.
 * @param {string} svgString
 * @param {{ size?: number }} [options]
 * @returns {string}
 */
export function buildStandaloneCharacterSvg(svgString, options = {}) {
  const size = Number.isFinite(options.size) && options.size > 0 ? Math.round(options.size) : 520;
  const prefix = '<svg viewBox="0 0 260 260"';
  if (typeof svgString !== 'string' || !svgString.startsWith(prefix) || !svgString.includes('</title>')) {
    throw new Error('getCharSVG가 만든 SVG 문자열이 아닙니다.');
  }
  return svgString
    .replace(prefix, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="${size}" height="${size}"`)
    .replace('</title>', `</title><defs>${SHARED_SVG_DEFS}${CHARACTER_DEFS}</defs>`);
}
