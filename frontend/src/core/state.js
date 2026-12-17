/**
 * 클라이언트 메모리 상태 관리 (AGENTS R19: 이름·선택 정보는 기기 밖으로 보내지 않는다).
 */
export const DEFAULT_USER_NAME = "친구";

export function normalizeUserName(rawName) {
  if (typeof rawName !== "string") return DEFAULT_USER_NAME;
  const trimmed = rawName.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 20) : DEFAULT_USER_NAME;
}

export class AppState {
  constructor(initial = {}) {
    this._state = {
      userName: normalizeUserName(initial.userName),
      soundEnabled: Boolean(initial.soundEnabled ?? false),
      reducedMotion: Boolean(initial.reducedMotion ?? false),
      lastExitReason: null,
      lastChoiceId: null,
    };
    this._listeners = new Set();
  }

  get(key) {
    return this._state[key];
  }

  getAll() {
    return { ...this._state };
  }

  set(patch) {
    const nextState = { ...this._state, ...patch };
    if ("userName" in patch) {
      nextState.userName = normalizeUserName(patch.userName);
    }
    this._state = nextState;
    for (const listener of this._listeners) {
      listener(this.getAll());
    }
  }

  subscribe(listener) {
    if (typeof listener !== "function") return () => {};
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }
}
