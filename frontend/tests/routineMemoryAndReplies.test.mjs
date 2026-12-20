import test from "node:test";
import assert from "node:assert/strict";

import { ROUTINE_CONTENT } from "../src/content/routineContent.js";
import {
  composeRoutineLetter,
  createRoutineDraft,
} from "../src/core/routineDomain.js";
import {
  createRoutineMemoryStore,
  enforceLetterReplyCap,
  evaluateReplies,
  listLettersWithReplies,
  loadPrefs,
  loadRoutineRecords,
  markReplyOpened,
  markStepDone,
  savePrefs,
  saveRoutineRecords,
  STORAGE_POLICY_STATUS,
} from "../src/storage/routineMemoryStore.js";
import { LocalStore } from "../src/storage/localStore.js";
import { collectRoutineContentTexts } from "./qa21Checker.mjs";

// QA06: PLANNING_V2 §4.4 응원 원칙 금지 패턴(압박·지시·이행 확인·근거 없는 낙관·완료율·효과 주장)
const QA06_FORBIDDEN_PATTERNS = [
  { id: "CHK-DONE", label: "이행 확인", re: /(해\s*봤어|했어\?|지켰어|실천했어|완수했어)/ },
  { id: "CMD", label: "지시형", re: /(해야\s*해|하세요|반드시|꼭\s*해)/ },
  { id: "OPT", label: "근거 없는 낙관", re: /(다\s*잘\s*될\s*거야|무조건\s*잘\s*될|금방\s*나아질)/ },
  { id: "RATE", label: "완료율·미완료·공백 언급", re: /(완료율|미완료|달성률|연속\s*기록|못\s*했|며칠\s*째\s*안|안\s*왔)/ },
  { id: "MED", label: "치료·효과 주장", re: /(치료가?\s*됩|완치|우울증\s*해결|효과를?\s*보장|진단합니다)/ },
];

test("QA06 (D-024 1차 확정본): 응원·편지·답장 문구가 PLANNING_V2 §4.4 압박·지시·근거 없는 낙관·효과 주장 패턴을 포함하지 않는다", () => {
  const entries = collectRoutineContentTexts(ROUTINE_CONTENT);
  assert.ok(entries.length >= 150);

  const violations = [];
  for (const entry of entries) {
    for (const rule of QA06_FORBIDDEN_PATTERNS) {
      if (rule.re.test(entry.text)) {
        violations.push({ rule: rule.id, label: rule.label, location: entry.location, text: entry.text });
      }
    }
  }
  assert.deepEqual(violations, [], `QA06 위반 발견: ${JSON.stringify(violations, null, 2)}`);

  // 무게별 응원 세기 및 동일 입력 조각 변형 확인 (LTR-01·LTR-03)
  const heavy = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: {
      ...createRoutineDraft({ sessionId: 1, todayLocalDate: "2026-12-21", variationSeed: 0 }),
      axisId: "career",
      situationId: "scene.career.myPath",
      emotionId: "emo.noConf",
      emotionWeight: "heavy",
    },
    userName: "지민",
  });
  const light = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: {
      ...createRoutineDraft({ sessionId: 2, todayLocalDate: "2026-12-21", variationSeed: 0 }),
      axisId: "ahead",
      situationId: "scene.ahead.interview",
      emotionId: "emo.tteolryeo",
      emotionWeight: "light",
    },
    userName: "지민",
  });
  assert.equal(heavy.letterRecord.intensity, "permit");
  assert.equal(light.letterRecord.intensity, "nudge");
  assert.equal(heavy.letterRecord.paragraphs.join(" ").includes("당장 뭔가 해내려 애쓰지 않아도 괜찮아"), true);
  assert.equal(light.letterRecord.paragraphs.join(" ").includes("편하게 꺼내 와도 괜찮아"), true);
});

test("QA14 (memory/fixture): 다음 날 답장 해금·월말/연말/윤년·무만료·시계 역행·중복 열람 방지", () => {
  const createdDates = [
    ["2026-12-21", "2026-12-22"],
    ["2026-04-30", "2026-05-01"],
    ["2026-12-31", "2027-01-01"],
    ["2024-02-28", "2024-02-29"],
    ["2024-02-29", "2024-03-01"],
  ];

  for (const [created, expectedUnlock] of createdDates) {
    const composed = composeRoutineLetter({
      content: ROUTINE_CONTENT,
      draft: {
        ...createRoutineDraft({ sessionId: 1, todayLocalDate: created }),
        axisId: "career",
        situationId: "scene.career.myPath",
        emotionId: "emo.makmak",
      },
      userName: "민지",
      todayLocalDate: created,
    });
    assert.equal(composed.pendingReplyRecord.unlockLocalDate, expectedUnlock);

    const store = createRoutineMemoryStore({ getTodayLocalDate: () => created });
    store.appendLetterAndReply(composed.letterRecord, composed.pendingReplyRecord);

    // 당일: 대기 상태, 미열람 0
    const sameDay = store.evaluateReplies(created);
    assert.equal(sameDay.unreadCount, 0);
    assert.equal(sameDay.items[0].status, "pending");

    // 기기 시계를 과거로 돌려도 오류 없이 대기 유지
    const rolledBack = store.evaluateReplies("2020-01-01");
    assert.equal(rolledBack.unreadCount, 0);
    assert.equal(rolledBack.items[0].status, "pending");

    // 당일/과거 시계에서는 열람 처리되지 않음
    store.markReplyOpened(composed.pendingReplyRecord.replyId, created);
    assert.equal(store.getRecords().replies[0].openedAtLocalDate, null);

    // 다음 날: 해금, 미열람 1
    const nextDay = store.evaluateReplies(expectedUnlock);
    assert.equal(nextDay.unreadCount, 1);
    assert.equal(nextDay.items[0].status, "arrived");

    // 1년 뒤에도 열지 않았으면 사라지지 않음(무만료)
    const farFuture = store.evaluateReplies("2028-01-01");
    assert.equal(farFuture.unreadCount, 1);
    assert.equal(farFuture.items[0].status, "arrived");

    // 해금 후 열람 처리 (멱등: 재호출해도 첫 열람일 유지)
    store.markReplyOpened(composed.pendingReplyRecord.replyId, expectedUnlock);
    assert.equal(store.evaluateReplies(expectedUnlock).unreadCount, 0);
    assert.equal(store.evaluateReplies(expectedUnlock).items[0].status, "opened");
    store.markReplyOpened(composed.pendingReplyRecord.replyId, "2028-02-02");
    assert.equal(store.getRecords().replies[0].openedAtLocalDate, expectedUnlock);
  }

  // 잘못된 날짜 형식 입력에도 예외 없이 대기 처리
  const malformed = evaluateReplies({
    replies: [{ replyId: "bad-1", unlockLocalDate: "invalid-date", openedAtLocalDate: null }],
    todayLocalDate: "2026-12-22",
  });
  assert.equal(malformed.unreadCount, 0);
  assert.equal(malformed.items[0].status, "pending");
});

test("QA07 (V2-P0-15 D-025): [해냈어] 멱등·최신순·완료율 미노출·6종 저장 정책·200통 상한(미열람 보호)·손상 복구", () => {
  assert.equal(STORAGE_POLICY_STATUS.persistenceMode, "local-storage");
  assert.equal(STORAGE_POLICY_STATUS.maxLetterReplyPairs, 200);
  assert.equal(STORAGE_POLICY_STATUS.requiresDeleteConfirmation, true);
  assert.deepEqual(STORAGE_POLICY_STATUS.approvedKeys, [
    "gureum_v2_userName",
    "gureum_v2_firstVisitDone",
    "gureum_v2_letters",
    "gureum_v2_replies",
    "gureum_v2_activity",
    "gureum_v2_prefs",
  ]);

  const first = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: {
      ...createRoutineDraft({ sessionId: 1, todayLocalDate: "2026-12-20" }),
      axisId: "career",
      situationId: "scene.career.myPath",
      emotionId: "emo.noConf",
      selectedStepId: "step.water",
      stepMode: "now",
    },
    userName: "하늘",
    todayLocalDate: "2026-12-20",
    letterId: "ltr-1",
    replyId: "rpl-1",
  });
  const second = composeRoutineLetter({
    content: ROUTINE_CONTENT,
    draft: {
      ...createRoutineDraft({ sessionId: 2, todayLocalDate: "2026-12-21" }),
      mode: "quick-30s",
    },
    userName: "하늘",
    todayLocalDate: "2026-12-21",
    letterId: "ltr-2",
    replyId: "rpl-2",
  });

  const store = createRoutineMemoryStore({ getTodayLocalDate: () => "2026-12-21" });
  store.appendLetterAndReply(first.letterRecord, first.pendingReplyRecord);
  store.appendLetterAndReply(second.letterRecord, second.pendingReplyRecord);

  // 최신순 목록, 완료율 필드 없음
  const listed = listLettersWithReplies({
    letters: store.getRecords().letters,
    replies: store.getRecords().replies,
    todayLocalDate: "2026-12-21",
  });
  assert.equal(listed.entries.length, 2);
  assert.equal(listed.entries[0].letter.letterId, "ltr-2");
  assert.equal(listed.entries[1].letter.letterId, "ltr-1");
  assert.equal(listed.unreadCount, 1); // ltr-1의 rpl-1은 2026-12-21 해금
  assert.equal("completionRate" in listed, false);

  // [해냈어]는 1회만 증가(멱등)
  const r1 = store.markStepDone("ltr-1", "2026-12-21");
  assert.equal(r1.changed, true);
  assert.equal(store.getRecords().activity.doneCount, 1);
  const r2 = store.markStepDone("ltr-1", "2026-12-22");
  assert.equal(r2.changed, false);
  assert.equal(store.getRecords().activity.doneCount, 1);
  assert.equal(store.getRecords().letters[0].doneAtLocalDate, "2026-12-21");

  // 한 걸음 없는 30초 편지에는 기록되지 않음
  const r3 = store.markStepDone("ltr-2", "2026-12-21");
  assert.equal(r3.changed, false);
  assert.equal(store.getRecords().activity.doneCount, 1);

  // clearAll은 메모리 기록 전체를 초기화한다
  store.clearAll();
  assert.equal(store.getRecords().letters.length, 0);
  assert.equal(store.getRecords().replies.length, 0);
  assert.equal(store.getRecords().activity.doneCount, 0);

  // 순수 함수형 markReplyOpened도 원본을 변경하지 않는다
  const untouched = markReplyOpened(
    { letters: [], replies: [first.pendingReplyRecord], activity: { visitCount: 0, doneCount: 0, lastVisitLocalDate: null }, nextSeq: 1 },
    { replyId: "rpl-1", openedAtLocalDate: "2026-12-21" }
  );
  assert.equal(first.pendingReplyRecord.openedAtLocalDate, null);
  assert.equal(untouched.replies[0].openedAtLocalDate, "2026-12-21");
  assert.equal(markStepDone(null, { letterId: "none" }).changed, false);

  // V2-P0-15 영속 어댑터: LocalStore 저장·재로드·빈 초기화 시 키 제거·손상 JSON 복구
  const map = new Map();
  const fakeStorage = {
    get length() { return map.size; },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  const localStore = new LocalStore(fakeStorage);
  const persisted = createRoutineMemoryStore({ store: localStore, getTodayLocalDate: () => "2026-12-21" });
  persisted.appendLetterAndReply(first.letterRecord, first.pendingReplyRecord);
  persisted.markStepDone("ltr-1", "2026-12-21");
  assert.equal(fakeStorage.getItem("gureum_v2_letters") !== null, true);
  assert.equal(fakeStorage.getItem("gureum_v2_replies") !== null, true);
  assert.equal(fakeStorage.getItem("gureum_v2_activity") !== null, true);

  const reloaded = loadRoutineRecords(localStore);
  assert.equal(reloaded.letters.length, 1);
  assert.equal(reloaded.letters[0].doneAtLocalDate, "2026-12-21");
  assert.equal(reloaded.activity.doneCount, 1);

  // prefs는 reducedMotion만 저장·복원(COMMON-01)
  savePrefs(localStore, { reducedMotion: true, soundEnabled: true });
  assert.deepEqual(JSON.parse(fakeStorage.getItem("gureum_v2_prefs")), { reducedMotion: true });
  assert.deepEqual(loadPrefs(localStore), { reducedMotion: true });

  // 상한(200통 대신 maxPairs=2로 검증): 미열람 답장은 보호하고 열람 완료된 가장 오래된 쌍부터 정리
  const openedOld = { letter: { letterId: "l-old", replyId: "r-old" }, reply: { replyId: "r-old", openedAtLocalDate: "2026-12-01" } };
  const unreadMid = { letter: { letterId: "l-unread", replyId: "r-unread" }, reply: { replyId: "r-unread", openedAtLocalDate: null } };
  const newest = { letter: { letterId: "l-new", replyId: "r-new" }, reply: { replyId: "r-new", openedAtLocalDate: null } };
  const capped = enforceLetterReplyCap(
    [openedOld.letter, unreadMid.letter, newest.letter],
    [openedOld.reply, unreadMid.reply, newest.reply],
    2
  );
  assert.deepEqual(capped.letters.map((l) => l.letterId), ["l-unread", "l-new"]);
  assert.deepEqual(capped.replies.map((r) => r.replyId), ["r-unread", "r-new"]);

  // 손상된 JSON 복구 및 빈 상태 저장 시 키 제거
  fakeStorage.setItem("gureum_v2_letters", "{not-json");
  fakeStorage.setItem("gureum_v2_activity", "[1,2,3]");
  const recovered = loadRoutineRecords(localStore);
  assert.deepEqual(recovered.letters, []);
  assert.equal(recovered.activity.doneCount, 0);

  saveRoutineRecords(localStore, { letters: [], replies: [], activity: { visitCount: 0, doneCount: 0, lastVisitLocalDate: null }, nextSeq: 1 });
  assert.equal(fakeStorage.getItem("gureum_v2_letters"), null);
  assert.equal(fakeStorage.getItem("gureum_v2_replies"), null);
  assert.equal(fakeStorage.getItem("gureum_v2_activity"), null);
});
