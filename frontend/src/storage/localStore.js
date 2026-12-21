/**
 * 기기 내 저장소 최소 래퍼 (PRD §5.1, AGENTS R19).
 *
 * - 모든 키는 전용 접두사(`gureum_v2_`)로 격리해 v1 localStorage 키와 충돌하지 않는다.
 * - 브라우저 저장소가 차단된 환경(사파리 프라이빗 모드 등)에서는 메모리 저장소로 안전하게 폴백한다.
 * - V2-P0-15 확정(2026-12-21, D-025): 아래 6개 키만 `gureum_v2_` 접두사로 기기 내 localStorage에 저장하며
 *   서버로 전송하지 않는다.
 */
const STORAGE_PREFIX = "gureum_v2_";

export const STORAGE_KEYS = Object.freeze({
  USER_NAME: "userName",
  FIRST_VISIT_DONE: "firstVisitDone",
  LETTERS: "letters",
  REPLIES: "replies",
  ACTIVITY: "activity",
  PREFS: "prefs",
  // V2-P3-02: 알림 구독 핸들({ id, manageToken, remindTime, timeZone, active }).
  // 사용자가 S10에서 알림을 켤 때만 저장하며 루틴 이용 시 생성하지 않는다.
  NOTIFICATION: "notification",
});

export class LocalStore {
  constructor(storage = null) {
    this._memory = new Map();
    this._storage = storage ?? LocalStore._detectStorage();
  }

  static _detectStorage() {
    try {
      if (typeof globalThis.localStorage === "undefined") return null;
      const probeKey = `${STORAGE_PREFIX}__probe__`;
      globalThis.localStorage.setItem(probeKey, "1");
      globalThis.localStorage.removeItem(probeKey);
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }

  _key(name) {
    return `${STORAGE_PREFIX}${name}`;
  }

  get(name, fallback = null) {
    const fullKey = this._key(name);
    if (!this._storage) {
      return this._memory.has(fullKey) ? this._memory.get(fullKey) : fallback;
    }
    try {
      const raw = this._storage.getItem(fullKey);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  set(name, value) {
    const fullKey = this._key(name);
    if (!this._storage) {
      this._memory.set(fullKey, value);
      return true;
    }
    try {
      this._storage.setItem(fullKey, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  remove(name) {
    const fullKey = this._key(name);
    this._memory.delete(fullKey);
    if (!this._storage) return;
    try {
      this._storage.removeItem(fullKey);
    } catch {
      // 무시
    }
  }

  clearAll() {
    this._memory.clear();
    if (!this._storage) return;
    try {
      const keysToRemove = [];
      for (let i = 0; i < this._storage.length; i += 1) {
        const key = this._storage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        this._storage.removeItem(key);
      }
    } catch {
      // 무시
    }
  }
}
