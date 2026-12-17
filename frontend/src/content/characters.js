/**
 * V2 캐릭터 메타데이터 및 임시 자리표시자 렌더 계약 (D-012, docs/design/CHARACTERS.md).
 * 최종 SVG 자산(characters.js / characters.css)은 V2-P0-08·11 확정 후 V2-P1-04에서 통합한다.
 */
export const CHARACTERS = Object.freeze({
  banjjak: Object.freeze({
    characterId: "banjjak",
    name: "반짝이",
    role: "이름 · 응원",
    accentColor: "#F6D98B",
    badgeText: "반짝",
  }),
  pogeun: Object.freeze({
    characterId: "pogeun",
    name: "포근이",
    role: "위로",
    accentColor: "#CFE4F7",
    badgeText: "포근",
  }),
  todak: Object.freeze({
    characterId: "todak",
    name: "토닥이",
    role: "격려 · 편지",
    accentColor: "#F4C29F",
    badgeText: "토닥",
  }),
});

/**
 * V2-P1-04에서 실제 SVG 렌더러로 교체할 수 있는 단일 DOM 생성 계약.
 * innerHTML을 쓰지 않고 DOM 노드로만 생성한다.
 */
export function createCharacterElement(doc, characterId, options = {}) {
  const meta = CHARACTERS[characterId] || {
    characterId: "cabin-friends",
    name: "오두막 친구들",
    role: "함께 있음",
    accentColor: "#EADBC8",
    badgeText: "친구",
  };

  const card = doc.createElement("div");
  card.className = "character-card";
  card.setAttribute("role", "img");
  card.setAttribute("aria-label", `${meta.name} (${meta.role})`);
  card.dataset.characterId = meta.characterId;
  if (options.pose) {
    card.dataset.pose = options.pose;
  }

  const avatar = doc.createElement("div");
  avatar.className = "character-avatar";
  avatar.style.backgroundColor = meta.accentColor;

  const badge = doc.createElement("span");
  badge.className = "character-avatar-label";
  badge.textContent = meta.badgeText;
  avatar.appendChild(badge);

  const nameEl = doc.createElement("span");
  nameEl.className = "character-name";
  nameEl.textContent = meta.name;

  const roleEl = doc.createElement("span");
  roleEl.className = "character-role";
  roleEl.textContent = meta.role;

  card.appendChild(avatar);
  card.appendChild(nameEl);
  card.appendChild(roleEl);

  return card;
}
