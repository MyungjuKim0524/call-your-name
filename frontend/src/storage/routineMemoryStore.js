import {
  createInitialMemoryRecords,
  daysBetweenLocalDates,
  formatLocalDate,
} from "../core/routineDomain.js";
import { STORAGE_KEYS } from "./localStore.js";

/**
 * V2 루틴·편지·답장·활동 기록·설정 저장소 유틸 (V2-P2-02 · V2-P0-15 D-025 확정).
 *
 * - 기기 내 `LocalStore`(`gureum_v2_` 접두사, 서버 미전송)에 영속화한다.
 * - 보존 기간: 사용자 삭제 전까지 기기 보관, 단 `localStorage` 5MB 한도 보호를 위해
 *   편지·답장 쌍 최대 200통 상한을 둔다(미열람 답장은 자동 정리에서 보호, LTR-10).
 * - `soundEnabled`는 자동 재생 제한(COMMON-01) 준수를 위해 저장·자동 복원하지 않는다.
 */

export const MAX_LETTER_REPLY_PAIRS = 200;

export const STORAGE_POLICY_STATUS = Object.freeze({
  approvedKeys: Object.freeze([
    "gureum_v2_userName",
    "gureum_v2_firstVisitDone",
    "gureum_v2_letters",
    "gureum_v2_replies",
    "gureum_v2_activity",
    "gureum_v2_prefs",
  ]),
  maxLetterReplyPairs: MAX_LETTER_REPLY_PAIRS,
  persistenceMode: "local-storage",
  requiresDeleteConfirmation: true,
});

function isEmptyInitialRecords(records) {
  if (!records) return true;
  const letters = Array.isArray(records.letters) ? records.letters : [];
  const replies = Array.isArray(records.replies) ? records.replies : [];
  const act = records.activity || {};
  return (
    letters.length === 0 &&
    replies.length === 0 &&
    Number(act.visitCount ?? 0) === 0 &&
    Number(act.doneCount ?? 0) === 0 &&
    !act.lastVisitLocalDate &&
    Number(records.nextSeq ?? 1) === 1
  );
}

/**
 * 편지·답장 쌍이 상한(기본 200통)을 넘으면 열람 완료된 가장 오래된 쌍부터 정리한다.
 * 미열람 답장(`openedAtLocalDate === null`)이 연결된 쌍은 만료시키지 않는다(LTR-10).
 */
export function enforceLetterReplyCap(letters = [], replies = [], maxPairs = MAX_LETTER_REPLY_PAIRS) {
  const safeLetters = Array.isArray(letters) ? letters.filter((l) => l && typeof l === "object") : [];
  const safeReplies = Array.isArray(replies) ? replies.filter((r) => r && typeof r === "object") : [];
  const limit = Number.isFinite(Number(maxPairs)) && Number(maxPairs) > 0 ? Math.trunc(Number(maxPairs)) : MAX_LETTER_REPLY_PAIRS;

  if (safeLetters.length <= limit) {
    return { letters: safeLetters, replies: safeReplies };
  }

  const replyById = new Map(safeReplies.map((r) => [r.replyId, r]));
  const dropCount = safeLetters.length - limit;
  const droppedLetterIds = new Set();

  // 1순위: 연결 답장이 이미 열람 완료되었거나 답장이 없는 가장 오래된 편지부터 정리
  for (const letter of safeLetters) {
    if (droppedLetterIds.size >= dropCount) break;
    const reply = letter.replyId ? replyById.get(letter.replyId) : null;
    if (!reply || Boolean(reply.openedAtLocalDate)) {
      droppedLetterIds.add(letter.letterId);
    }
  }

  const keptLetters = safeLetters.filter((l) => !droppedLetterIds.has(l.letterId));
  const keptReplyIds = new Set(keptLetters.map((l) => l.replyId).filter(Boolean));
  const keptReplies = safeReplies.filter((r) => keptReplyIds.has(r.replyId));

  return { letters: keptLetters, replies: keptReplies };
}

/**
 * LocalStore에서 편지·답장·활동 요약을 안전하게 복원한다. 손상 값은 기본값으로 대체한다.
 */
export function loadRoutineRecords(store) {
  if (!store) return createInitialMemoryRecords();
  const base = createInitialMemoryRecords();

  const rawLetters = store.get(STORAGE_KEYS.LETTERS, []);
  const rawReplies = store.get(STORAGE_KEYS.REPLIES, []);
  const rawActivity = store.get(STORAGE_KEYS.ACTIVITY, null);

  const letters = Array.isArray(rawLetters)
    ? rawLetters.filter((item) => item && typeof item === "object" && typeof item.letterId === "string")
    : [];
  const replies = Array.isArray(rawReplies)
    ? rawReplies.filter((item) => item && typeof item === "object" && typeof item.replyId === "string")
    : [];

  const act = rawActivity && typeof rawActivity === "object" && !Array.isArray(rawActivity) ? rawActivity : {};
  const visitCount = Number.isFinite(Number(act.visitCount)) && Number(act.visitCount) >= 0 ? Math.trunc(Number(act.visitCount)) : 0;
  const doneCount = Number.isFinite(Number(act.doneCount)) && Number(act.doneCount) >= 0 ? Math.trunc(Number(act.doneCount)) : 0;
  const lastVisitLocalDate = typeof act.lastVisitLocalDate === "string" ? act.lastVisitLocalDate : null;
  const savedNextSeq = Number.isFinite(Number(act.nextSeq)) && Number(act.nextSeq) >= 1 ? Math.trunc(Number(act.nextSeq)) : 1;
  const nextSeq = Math.max(savedNextSeq, letters.length + 1, base.nextSeq);

  return {
    letters,
    replies,
    activity: {
      visitCount,
      doneCount,
      lastVisitLocalDate,
    },
    nextSeq,
  };
}

/**
 * LocalStore에 편지·답장·활동 요약을 저장한다.
 * 초기 빈 상태면 불필요한 빈 배열 키를 남기지 않고 제거한다(S10 전체 삭제 깔끔화).
 */
export function saveRoutineRecords(store, records, { maxPairs = MAX_LETTER_REPLY_PAIRS } = {}) {
  if (!store) return false;
  if (isEmptyInitialRecords(records)) {
    store.remove(STORAGE_KEYS.LETTERS);
    store.remove(STORAGE_KEYS.REPLIES);
    store.remove(STORAGE_KEYS.ACTIVITY);
    return true;
  }

  const capped = enforceLetterReplyCap(records.letters, records.replies, maxPairs);
  const act = records.activity || {};
  const okLetters = store.set(STORAGE_KEYS.LETTERS, capped.letters);
  const okReplies = store.set(STORAGE_KEYS.REPLIES, capped.replies);
  const okActivity = store.set(STORAGE_KEYS.ACTIVITY, {
    visitCount: Number(act.visitCount ?? 0),
    doneCount: Number(act.doneCount ?? 0),
    lastVisitLocalDate: act.lastVisitLocalDate ?? null,
    nextSeq: Number(records.nextSeq ?? 1),
  });
  return okLetters && okReplies && okActivity;
}

export function loadPrefs(store) {
  if (!store) return {};
  const raw = store.get(STORAGE_KEYS.PREFS, null);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return {
    reducedMotion: typeof raw.reducedMotion === "boolean" ? raw.reducedMotion : undefined,
  };
}

export function savePrefs(store, prefs = {}) {
  if (!store) return false;
  if (typeof prefs.reducedMotion !== "boolean") return false;
  return store.set(STORAGE_KEYS.PREFS, { reducedMotion: prefs.reducedMotion });
}

/**
 * 다음 날 답장 해금·미열람 건수 계산 (PRD LTR-10, QA14).
 *
 * - 기기 날짜가 `unlockLocalDate` 이상이면 해금된다.
 * - 열지 않아도 만료·삭제되지 않는다(며칠/한 달 뒤에도 유지).
 * - 기기 시각이 과거로 되돌아가거나 날짜 형식이 잘못되어도 오류 없이 대기 상태로 처리한다.
 */
export function evaluateReplies({
  replies = [],
  todayLocalDate = formatLocalDate(),
} = {}) {
  const items = [];
  const unlockedReplies = [];
  const lockedReplies = [];
  let unreadCount = 0;

  for (const reply of Array.isArray(replies) ? replies : []) {
    if (!reply || typeof reply !== "object") continue;
    const diffDays = daysBetweenLocalDates(reply.unlockLocalDate, todayLocalDate);
    const isUnlocked = diffDays !== null && diffDays >= 0;
    const isOpened = Boolean(reply.openedAtLocalDate);
    const status = isOpened ? "opened" : isUnlocked ? "arrived" : "pending";

    const enriched = {
      ...reply,
      status,
      isUnlocked,
      isOpened,
    };
    items.push(enriched);
    if (isUnlocked) {
      unlockedReplies.push(enriched);
      if (!isOpened) unreadCount += 1;
    } else {
      lockedReplies.push(enriched);
    }
  }

  return {
    todayLocalDate,
    items,
    unlockedReplies,
    lockedReplies,
    unreadCount,
  };
}

/**
 * 우편함(S08) 표시용 편지+답장 결합 목록 (최신순, 완료율 미산출 LTR-07).
 */
export function listLettersWithReplies({
  letters = [],
  replies = [],
  todayLocalDate = formatLocalDate(),
} = {}) {
  const replyEval = evaluateReplies({ replies, todayLocalDate });
  const replyById = new Map(replyEval.items.map((r) => [r.replyId, r]));

  const entries = (Array.isArray(letters) ? letters : [])
    .filter((letter) => letter && typeof letter === "object")
    .map((letter) => ({
      letter,
      reply: letter.replyId ? (replyById.get(letter.replyId) ?? null) : null,
    }))
    .reverse();

  return {
    entries,
    unreadCount: replyEval.unreadCount,
    todayLocalDate,
  };
}

/**
 * 해금된 답장을 열람 처리한다(멱등: 이미 열람했으면 원 기록 유지).
 * 미해금 답장은 오류 없이 그대로 돌려준다.
 */
export function markReplyOpened(records, { replyId, openedAtLocalDate = formatLocalDate() } = {}) {
  const base = records || createInitialMemoryRecords();
  const nextReplies = (base.replies || []).map((reply) => {
    if (!reply || reply.replyId !== replyId) return reply;
    if (reply.openedAtLocalDate) return reply;
    const diffDays = daysBetweenLocalDates(reply.unlockLocalDate, openedAtLocalDate);
    if (diffDays === null || diffDays < 0) return reply;
    return Object.freeze({
      ...reply,
      openedAtLocalDate,
    });
  });

  return {
    ...base,
    replies: nextReplies,
  };
}

/**
 * 사용자가 [해냈어]를 직접 눌렀을 때만 기록한다(LTR-07, 멱등: 중복 클릭해도 doneCount는 1회만 증가).
 */
export function markStepDone(records, { letterId, doneAtLocalDate = formatLocalDate() } = {}) {
  const base = records || createInitialMemoryRecords();
  let newlyMarked = false;

  const nextLetters = (base.letters || []).map((letter) => {
    if (!letter || letter.letterId !== letterId) return letter;
    if (!letter.stepLabel || letter.doneAtLocalDate) return letter;
    newlyMarked = true;
    return Object.freeze({
      ...letter,
      doneAtLocalDate,
    });
  });

  const prevActivity = base.activity || { visitCount: 0, doneCount: 0, lastVisitLocalDate: null };
  return {
    changed: newlyMarked,
    records: {
      ...base,
      letters: nextLetters,
      activity: newlyMarked
        ? {
            ...prevActivity,
            doneCount: Number(prevActivity.doneCount ?? 0) + 1,
          }
        : prevActivity,
    },
  };
}

/**
 * 독립 테스트 및 LocalStore 영속 어댑터를 지원하는 루틴 저장소 팩토리.
 * `store`를 전달하면 `gureum_v2_` 키로 자동 동기화하고, 생략하면 메모리 전용으로 동작한다.
 */
export function createRoutineMemoryStore({
  store = null,
  initialRecords = null,
  getTodayLocalDate = () => formatLocalDate(),
  maxPairs = MAX_LETTER_REPLY_PAIRS,
} = {}) {
  let records = initialRecords
    ? {
        letters: [...(initialRecords.letters || [])],
        replies: [...(initialRecords.replies || [])],
        activity: {
          visitCount: Number(initialRecords.activity?.visitCount ?? 0),
          doneCount: Number(initialRecords.activity?.doneCount ?? 0),
          lastVisitLocalDate: initialRecords.activity?.lastVisitLocalDate ?? null,
        },
        nextSeq: Number(initialRecords.nextSeq ?? 1),
      }
    : store
      ? loadRoutineRecords(store)
      : createInitialMemoryRecords();

  const sync = () => {
    if (store) {
      saveRoutineRecords(store, records, { maxPairs });
    }
  };

  return {
    getPolicyStatus: () => STORAGE_POLICY_STATUS,
    getRecords: () => ({
      letters: [...records.letters],
      replies: [...records.replies],
      activity: { ...records.activity },
      nextSeq: records.nextSeq,
    }),
    getUnreadReplyCount: () =>
      evaluateReplies({ replies: records.replies, todayLocalDate: getTodayLocalDate() }).unreadCount,
    evaluateReplies: (overrideToday) =>
      evaluateReplies({
        replies: records.replies,
        todayLocalDate: overrideToday ?? getTodayLocalDate(),
      }),
    listLetters: (overrideToday) =>
      listLettersWithReplies({
        letters: records.letters,
        replies: records.replies,
        todayLocalDate: overrideToday ?? getTodayLocalDate(),
      }),
    appendLetterAndReply: (letterRecord, pendingReplyRecord) => {
      const capped = enforceLetterReplyCap(
        [...records.letters, letterRecord],
        [...records.replies, pendingReplyRecord],
        maxPairs
      );
      records = {
        ...records,
        letters: capped.letters,
        replies: capped.replies,
        nextSeq: records.nextSeq + 1,
      };
      sync();
      return records;
    },
    markReplyOpened: (replyId, overrideToday) => {
      records = markReplyOpened(records, {
        replyId,
        openedAtLocalDate: overrideToday ?? getTodayLocalDate(),
      });
      sync();
      return records;
    },
    markStepDone: (letterId, overrideToday) => {
      const result = markStepDone(records, {
        letterId,
        doneAtLocalDate: overrideToday ?? getTodayLocalDate(),
      });
      records = result.records;
      if (result.changed) {
        sync();
      }
      return result;
    },
    clearAll: () => {
      records = createInitialMemoryRecords();
      if (store) {
        store.remove(STORAGE_KEYS.LETTERS);
        store.remove(STORAGE_KEYS.REPLIES);
        store.remove(STORAGE_KEYS.ACTIVITY);
      }
    },
  };
}
