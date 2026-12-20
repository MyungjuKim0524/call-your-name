import { interpolateText } from "./sceneEngine.js";
import { normalizeUserName } from "./state.js";

/**
 * V2 루틴 도메인 순수 로직 (V2-P2-01 · D-024 갱신).
 *
 * - DOM·localStorage에 의존하지 않으며 날짜·시드를 인자로 주입받을 수 있어 단위 테스트가 쉽다.
 * - 편지·답장·활동 기록은 메모리 레코드 형태로 다루며 영속화는 routineMemoryStore·main.js가 맡는다(D-025).
 */

export const LETTER_RECORD_SCHEMA_VERSION = "v2-letter-record.1";
export const REPLY_RECORD_SCHEMA_VERSION = "v2-reply-record.1";

export const WEIGHT_TO_INTENSITY = Object.freeze({
  heavy: "permit",
  normal: "suggest",
  light: "nudge",
});

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad2(num) {
  return String(num).padStart(2, "0");
}

function parseLocalDateUtcMs(localDate) {
  if (typeof localDate !== "string") return null;
  const match = LOCAL_DATE_RE.exec(localDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

export function formatLocalDate(date = new Date()) {
  const target = date instanceof Date ? date : new Date(date);
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`;
}

export function addDaysToLocalDate(localDate, days = 1) {
  const baseMs = parseLocalDateUtcMs(localDate);
  if (baseMs === null) {
    throw new Error(`유효하지 않은 로컬 날짜입니다: ${String(localDate)}`);
  }
  const next = new Date(baseMs + Number(days) * MS_PER_DAY);
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

export function daysBetweenLocalDates(earlierDate, laterDate) {
  const startMs = parseLocalDateUtcMs(earlierDate);
  const endMs = parseLocalDateUtcMs(laterDate);
  if (startMs === null || endMs === null) return null;
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

/**
 * S02 오두막 맞이 인사 (RTN-01, D-024 greet.*).
 * 7일 이상 공백 후에는 공백 일수나 지난 한 걸음을 묻지 않고 환영 문구만 전한다.
 */
export function buildCabinGreeting({
  userName,
  lastVisitLocalDate = null,
  todayLocalDate = formatLocalDate(),
} = {}) {
  const safeName = normalizeUserName(userName);
  const gapDays = lastVisitLocalDate ? daysBetweenLocalDates(lastVisitLocalDate, todayLocalDate) : null;
  if (gapDays !== null && gapDays >= 7) {
    return `${safeName}, 다시 와 줘서 정말 반가워. 오두막 문은 늘 열려 있어.`;
  }
  return `${safeName}, 오늘도 오두막에 들러 줘서 반가워.`;
}

export function createInitialMemoryRecords() {
  return {
    letters: [],
    replies: [],
    activity: {
      visitCount: 0,
      doneCount: 0,
      lastVisitLocalDate: null,
    },
    nextSeq: 1,
  };
}

export function createRoutineDraft({
  sessionId = 1,
  entrySource = "S02",
  todayLocalDate = formatLocalDate(),
  variationSeed = 0,
} = {}) {
  return {
    sessionId,
    entrySource,
    createdLocalDate: todayLocalDate,
    variationSeed: Number.isFinite(Number(variationSeed)) ? Math.abs(Math.trunc(Number(variationSeed))) : 0,
    mode: "full", // "full" | "quick-30s" | "crisis"
    axisId: null,
    situationId: null,
    sceneId: null,
    emotionId: null,
    emotionWeight: null,
    recommendedReliefId: null,
    selectedReliefId: null,
    reliefSkipped: false,
    selectedStepId: null,
    stepMode: "none", // "now" | "think" | "skipped" | "none"
  };
}

function pickPiece(candidates, seed = 0, offset = 0) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error("선택할 편지 조각 후보가 비어 있습니다.");
  }
  const idx = Math.abs(Math.trunc(Number(seed)) + offset) % candidates.length;
  return candidates[idx];
}

function interpolateRecordCount(template, activity) {
  const visitCount = Number(activity?.visitCount ?? 0);
  const doneCount = Number(activity?.doneCount ?? 0);
  return String(template || "")
    .replaceAll("{visitCount}", String(visitCount))
    .replaceAll("{doneCount}", String(doneCount));
}

function interpolateTemplateVars(template, { userName, situation = "", emotion = "" }) {
  return interpolateText(String(template || ""), userName)
    .replaceAll("{situation}", situation)
    .replaceAll("{emotion}", emotion);
}

function selectRecordPiece(letterPieces, activity, seed) {
  const visitCount = Number(activity?.visitCount ?? 0);
  const doneCount = Number(activity?.doneCount ?? 0);
  if (doneCount > 0 && Array.isArray(letterPieces.recordEncouragement?.done)) {
    const piece = pickPiece(letterPieces.recordEncouragement.done, seed, 0);
    return { piece, text: interpolateRecordCount(piece.text, activity) };
  }
  if (visitCount > 1 && Array.isArray(letterPieces.recordEncouragement?.visit)) {
    const piece = pickPiece(letterPieces.recordEncouragement.visit, seed, 0);
    return { piece, text: interpolateRecordCount(piece.text, activity) };
  }
  return null;
}

/**
 * S06 한 걸음 단계의 무게별 응원 + 조건부 기록 근거 응원 선택 (LTR-03·LTR-04).
 */
export function selectStepEncouragement({
  content,
  emotionWeight = "normal",
  activity = null,
  variationSeed = 0,
} = {}) {
  const safeWeight = Object.hasOwn(WEIGHT_TO_INTENSITY, emotionWeight) ? emotionWeight : "normal";
  const intensity = WEIGHT_TO_INTENSITY[safeWeight];
  const encouragementPiece = pickPiece(content.letterPieces.encouragement[safeWeight], variationSeed, 0);
  const recordEntry = selectRecordPiece(content.letterPieces, activity, variationSeed);

  return {
    weight: safeWeight,
    intensity,
    encouragementPiece,
    recordPiece: recordEntry ? recordEntry.piece : null,
    text: recordEntry ? `${encouragementPiece.text} ${recordEntry.text}` : encouragementPiece.text,
  };
}

/**
 * S07 편지·배웅 조합 및 저장·답장 인계 레코드 생성 (LTR-01~04·06·10, D-024).
 * 안전 경로(mode === "crisis")에서는 편지·응원·답장을 절대 생성하지 않는다.
 */
export function composeRoutineLetter({
  content,
  draft,
  userName,
  activity = null,
  todayLocalDate = formatLocalDate(),
  letterId,
  replyId,
} = {}) {
  if (!draft || draft.mode === "crisis") {
    throw new Error("안전 경로에서는 편지와 응원을 만들지 않습니다.");
  }

  const safeName = normalizeUserName(userName);
  const seed = Number.isFinite(Number(draft.variationSeed)) ? Math.abs(Math.trunc(Number(draft.variationSeed))) : 0;
  const createdLocalDate = draft.createdLocalDate || todayLocalDate;
  const pieces = content.letterPieces;
  const isQuick = draft.mode === "quick-30s";

  const gapDays = activity?.lastVisitLocalDate
    ? daysBetweenLocalDates(activity.lastVisitLocalDate, createdLocalDate)
    : null;
  const isLongReturn = gapDays !== null && gapDays >= 7;

  const selectedPieces = [];
  const paragraphs = [];

  let emotionWeight = null;
  let intensity = "quick";
  let stepLabel = null;
  let farewellPiece = null;

  if (isQuick) {
    const quickPiece = pickPiece(pieces.quick30s, seed, 0);
    const closingPiece = pickPiece(pieces.closing, seed, 1);
    farewellPiece = pickPiece(pieces.farewell.quick30s || pieces.farewell.withoutStep, seed, 0);
    selectedPieces.push(quickPiece, closingPiece, farewellPiece);
    paragraphs.push(
      interpolateText(quickPiece.text, safeName),
      interpolateText(closingPiece.text, safeName)
    );
  } else {
    const greetingPool = isLongReturn ? pieces.returnGreeting : pieces.greeting;
    const greetPiece = pickPiece(greetingPool, seed, 0);

    const sitMeta = draft.situationId ? content.situations[draft.situationId] : null;
    const sitLabel = sitMeta?.label || Object.values(content.situations)[0]?.label || "";
    const sitPiece = pickPiece(pieces.situationTemplates, seed, 0);

    const emotionId = draft.emotionId && Object.hasOwn(content.emotions, draft.emotionId) ? draft.emotionId : null;
    const emoMeta = emotionId ? content.emotions[emotionId] : null;
    emotionWeight = emoMeta
      ? emoMeta.weight
      : (draft.emotionWeight && Object.hasOwn(WEIGHT_TO_INTENSITY, draft.emotionWeight) ? draft.emotionWeight : "normal");
    intensity = WEIGHT_TO_INTENSITY[emotionWeight];

    const emoPiece = emoMeta
      ? pickPiece(pieces.emotionTemplates, seed, 0)
      : pickPiece(pieces.emotionNone, seed, 0);
    const letterEncPool = pieces.letterEncouragement?.[emotionWeight] || pieces.encouragement[emotionWeight];
    const encPiece = pickPiece(letterEncPool, seed, 0);
    const recordEntry = selectRecordPiece(pieces, activity, seed);
    const closingPiece = pickPiece(pieces.closing, seed, 0);

    const stepMeta = draft.selectedStepId ? content.steps[draft.selectedStepId] : null;
    const hasStep = Boolean(stepMeta && (draft.stepMode === "now" || draft.stepMode === "think"));
    stepLabel = hasStep ? stepMeta.label : null;
    farewellPiece = pickPiece(hasStep ? pieces.farewell.withStep : pieces.farewell.withoutStep, seed, 0);

    selectedPieces.push(greetPiece, sitPiece, emoPiece, encPiece);
    paragraphs.push(
      interpolateText(greetPiece.text, safeName),
      interpolateTemplateVars(sitPiece.text, { userName: safeName, situation: sitLabel }),
      interpolateTemplateVars(emoPiece.text, { userName: safeName, emotion: emoMeta?.label || "" }),
      interpolateText(encPiece.text, safeName)
    );

    if (recordEntry) {
      selectedPieces.push(recordEntry.piece);
      paragraphs.push(interpolateText(recordEntry.text, safeName));
    }

    selectedPieces.push(closingPiece, farewellPiece);
    paragraphs.push(interpolateText(closingPiece.text, safeName));
  }

  const noticePiece = pickPiece(pieces.nextDayReplyNotices, seed, 0);
  const bodyPiece = pickPiece(pieces.nextDayReplyBodies, seed, 0);
  const resolvedLetterId = letterId || `ltr-${createdLocalDate}-${draft.sessionId || 1}`;
  const resolvedReplyId = replyId || `rpl-${createdLocalDate}-${draft.sessionId || 1}`;
  const farewellText = interpolateText(farewellPiece.text, safeName);
  const bodyText = interpolateText(bodyPiece.text, safeName);

  const letterRecord = Object.freeze({
    schemaVersion: LETTER_RECORD_SCHEMA_VERSION,
    letterId: resolvedLetterId,
    createdLocalDate,
    mode: isQuick ? "quick-30s" : "full",
    axisId: isQuick ? null : (draft.axisId ?? null),
    situationId: isQuick ? null : (draft.situationId ?? null),
    emotionId: isQuick ? null : (draft.emotionId ?? null),
    emotionWeight: isQuick ? null : emotionWeight,
    intensity,
    reliefId: isQuick ? null : (draft.selectedReliefId ?? null),
    reliefSkipped: isQuick ? true : Boolean(draft.reliefSkipped),
    stepId: isQuick ? null : (stepLabel ? draft.selectedStepId : null),
    stepMode: isQuick ? "none" : (stepLabel ? draft.stepMode : "skipped"),
    stepLabel,
    doneAtLocalDate: null,
    pieceIds: Object.freeze(selectedPieces.map((p) => p.letterPieceId)),
    paragraphs: Object.freeze(paragraphs),
    farewellText,
    replyId: resolvedReplyId,
    isTemporaryContent: Boolean(content.meta?.isTemporary),
  });

  const pendingReplyRecord = Object.freeze({
    schemaVersion: REPLY_RECORD_SCHEMA_VERSION,
    replyId: resolvedReplyId,
    letterId: resolvedLetterId,
    createdLocalDate,
    unlockLocalDate: addDaysToLocalDate(createdLocalDate, 1),
    openedAtLocalDate: null,
    mode: isQuick ? "quick-30s" : "full",
    situationId: isQuick ? null : (draft.situationId ?? null),
    emotionId: isQuick ? null : (draft.emotionId ?? null),
    previewText: noticePiece.text,
    bodyText,
    noticePieceId: noticePiece.letterPieceId,
    bodyPieceId: bodyPiece.letterPieceId,
    characterId: noticePiece.characterId || "todak",
    isTemporaryContent: Boolean(content.meta?.isTemporary),
  });

  return {
    letterRecord,
    pendingReplyRecord,
    noticeText: noticePiece.text,
    farewellText,
    selectedPieceIds: letterRecord.pieceIds,
  };
}
