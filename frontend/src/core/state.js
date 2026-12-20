import { createInitialMemoryRecords } from "./routineDomain.js";

/**
 * 클라이언트 메모리 상태 관리 (AGENTS R19: 이름·선택 정보는 기기 밖으로 보내지 않는다).
 */
export const DEFAULT_USER_NAME = "친구";

export function normalizeUserName(rawName) {
  if (typeof rawName !== "string") return DEFAULT_USER_NAME;
  const trimmed = rawName.trim();
  if (trimmed.length === 0) return DEFAULT_USER_NAME;
  // UTF-16 코드 단위가 아닌 코드 포인트 단위로 20자 제한해 이모지 깨짐을 방지한다.
  return Array.from(trimmed).slice(0, 20).join("").trim() || DEFAULT_USER_NAME;
}

export class AppState {
  constructor(initial = {}) {
    this._state = {
      userName: normalizeUserName(initial.userName),
      rememberName: Boolean(initial.rememberName ?? false),
      firstVisitDone: Boolean(initial.firstVisitDone ?? false),
      soundEnabled: Boolean(initial.soundEnabled ?? false),
      reducedMotion: Boolean(initial.reducedMotion ?? false),
      lastExitReason: null,
      lastChoiceId: null,
      memoryRecords: initial.memoryRecords ?? createInitialMemoryRecords(),
      routineVariationSeed: Number(initial.routineVariationSeed ?? 0),
      routineSessionSeq: Number(initial.routineSessionSeq ?? 0),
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
