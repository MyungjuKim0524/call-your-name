import { CHARACTERS } from "../content/characters.js";
import { validateScenarioGraph } from "./validator.js";

const VALID_WEIGHTS = new Set(["heavy", "normal", "light"]);
const REQUIRED_SPECIAL_TARGETS = Object.freeze([
  ["quick-30s", "S07"],
  ["relief", "S05"],
  ["crisis", "S09"],
]);

/**
 * V2 루틴 콘텐츠 데이터 참조 무결성 및 임시 콘텐츠 표기 검증기 (V2-P2-01 · D-024 갱신).
 */
export function validateRoutineContent(content, { characters = CHARACTERS } = {}) {
  const errors = [];
  const warnings = [];
  let temporaryItemCount = 0;

  const pushError = (code, message, ref = null) => {
    errors.push({ code, message, ref });
  };
  const pushWarning = (code, message, ref = null) => {
    warnings.push({ code, message, ref });
  };

  if (!content || typeof content !== "object") {
    return {
      valid: false,
      errors: [{ code: "INVALID_CONTENT", message: "루틴 콘텐츠 객체가 필요합니다.", ref: null }],
      warnings,
      hasTemporaryContent: false,
      temporaryItemCount: 0,
    };
  }

  const meta = content.meta || {};
  const isMetaTemporary = meta.contentStatus === "temporary" || meta.isTemporary === true;
  if (meta.isTemporary === true) temporaryItemCount += 1;
  const checkTempFlag = (item, ref) => {
    if (item && item.isTemporary === true) {
      temporaryItemCount += 1;
    } else if (isMetaTemporary) {
      pushError("MISSING_TEMP_FLAG", `임시 콘텐츠 항목 '${ref}'에 isTemporary: true가 필요합니다.`, ref);
    }
  };

  const axes = Array.isArray(content.axes) ? content.axes : [];
  const situations = content.situations && typeof content.situations === "object" ? content.situations : {};
  const specialChoices = Array.isArray(content.specialChoices) ? content.specialChoices : [];
  const emotions = content.emotions && typeof content.emotions === "object" ? content.emotions : {};
  const reliefs = content.reliefs && typeof content.reliefs === "object" ? content.reliefs : {};
  const scenes = content.scenes && typeof content.scenes === "object" ? content.scenes : {};
  const steps = content.steps && typeof content.steps === "object" ? content.steps : {};
  const letterPieces = content.letterPieces && typeof content.letterPieces === "object" ? content.letterPieces : {};

  if (axes.length === 0) {
    pushError("EMPTY_AXES", "최소 1개의 고민 축이 필요합니다.");
  }

  const checkCharacter = (charId, ref) => {
    if (charId === null || charId === undefined) return;
    if (!Object.hasOwn(characters, charId)) {
      pushError("INVALID_CHARACTER_REF", `'${ref}'가 알 수 없는 캐릭터 '${String(charId)}'를 참조합니다.`, ref);
    }
  };

  // 축 ↔ 상황 양방향 참조 검증
  const axisMap = new Map();
  for (const axis of axes) {
    if (!axis || typeof axis.axisId !== "string" || !axis.axisId.trim()) {
      pushError("INVALID_AXIS", "축 항목에 axisId가 필요합니다.");
      continue;
    }
    if (axisMap.has(axis.axisId)) {
      pushError("DUPLICATE_AXIS_ID", `중복 axisId: '${axis.axisId}'`, axis.axisId);
      continue;
    }
    axisMap.set(axis.axisId, axis);
    checkTempFlag(axis, `axis:${axis.axisId}`);

    if (!Array.isArray(axis.situationIds) || axis.situationIds.length === 0) {
      pushError("EMPTY_AXIS_SITUATIONS", `축 '${axis.axisId}'에 situationIds가 필요합니다.`, axis.axisId);
      continue;
    }
    for (const sitId of axis.situationIds) {
      const sit = situations[sitId];
      if (!sit) {
        pushError("BROKEN_AXIS_SITUATION_REF", `축 '${axis.axisId}'가 없는 상황 '${String(sitId)}'을 참조합니다.`, sitId);
      } else if (sit.axisId !== axis.axisId) {
        pushError(
          "AXIS_SITUATION_MISMATCH",
          `상황 '${sitId}'의 axisId '${String(sit.axisId)}'가 축 '${axis.axisId}'와 일치하지 않습니다.`,
          sitId
        );
      }
    }
  }

  for (const [sitKey, sit] of Object.entries(situations)) {
    if (!sit || typeof sit !== "object") {
      pushError("INVALID_SITUATION", `상황 '${sitKey}'가 객체가 아닙니다.`, sitKey);
      continue;
    }
    if (sit.situationId !== sitKey) {
      pushError("SITUATION_ID_MISMATCH", `상황 키 '${sitKey}'와 situationId가 일치하지 않습니다.`, sitKey);
    }
    checkTempFlag(sit, `situation:${sitKey}`);

    const axis = axisMap.get(sit.axisId);
    if (!axis) {
      pushError("BROKEN_SITUATION_AXIS_REF", `상황 '${sitKey}'가 없는 축 '${String(sit.axisId)}'을 참조합니다.`, sitKey);
    } else if (!Array.isArray(axis.situationIds) || !axis.situationIds.includes(sitKey)) {
      pushError("SITUATION_NOT_LISTED_IN_AXIS", `축 '${sit.axisId}'의 situationIds에 '${sitKey}'가 없습니다.`, sitKey);
    }

    if (!scenes[sit.sceneId]) {
      pushError("BROKEN_SITUATION_SCENE_REF", `상황 '${sitKey}'가 없는 장면 '${String(sit.sceneId)}'을 참조합니다.`, sitKey);
    }

    if (!Array.isArray(sit.stepIds) || sit.stepIds.length === 0) {
      pushError("EMPTY_SITUATION_STEPS", `상황 '${sitKey}'에 stepIds가 필요합니다.`, sitKey);
    } else {
      for (const stepId of sit.stepIds) {
        const step = steps[stepId];
        if (!step) {
          pushError("BROKEN_SITUATION_STEP_REF", `상황 '${sitKey}'가 없는 한 걸음 '${String(stepId)}'을 참조합니다.`, stepId);
        } else if (step.situationId && step.situationId !== sitKey) {
          pushError("STEP_SITUATION_MISMATCH", `한 걸음 '${stepId}'의 situationId가 '${sitKey}'와 일치하지 않습니다.`, stepId);
        }
      }
    }
  }

  // 특수 선택지 검증
  for (const special of specialChoices) {
    if (!special || typeof special.id !== "string") {
      pushError("INVALID_SPECIAL_CHOICE", "특수 선택지에 id가 필요합니다.");
      continue;
    }
    checkTempFlag(special, `special:${special.id}`);
  }
  for (const [kind, target] of REQUIRED_SPECIAL_TARGETS) {
    const matched = specialChoices.find((s) => s && s.kind === kind && s.target === target);
    if (!matched) {
      pushError("MISSING_SPECIAL_CHOICE", `필수 특수 선택지(kind='${kind}', target='${target}')가 없습니다.`, kind);
    }
  }

  // 덜어내기 검증 (동행 캐릭터 참조 포함)
  for (const [reliefKey, relief] of Object.entries(reliefs)) {
    if (!relief || typeof relief !== "object" || relief.reliefId !== reliefKey) {
      pushError("INVALID_RELIEF", `덜어내기 '${reliefKey}' 정의가 올바르지 않습니다.`, reliefKey);
      continue;
    }
    checkCharacter(relief.companionCharacterId, `relief:${reliefKey}`);
    checkTempFlag(relief, `relief:${reliefKey}`);
  }

  // 감정 단어 검증
  for (const [emoKey, emo] of Object.entries(emotions)) {
    if (!emo || typeof emo !== "object" || emo.emotionId !== emoKey) {
      pushError("INVALID_EMOTION", `감정 '${emoKey}' 정의가 올바르지 않습니다.`, emoKey);
      continue;
    }
    checkTempFlag(emo, `emotion:${emoKey}`);
    if (!VALID_WEIGHTS.has(emo.weight)) {
      pushError("INVALID_EMOTION_WEIGHT", `감정 '${emoKey}'의 weight '${String(emo.weight)}'가 허용되지 않습니다.`, emoKey);
    }
    if (!reliefs[emo.recommendedReliefId]) {
      pushError(
        "BROKEN_EMOTION_RELIEF_REF",
        `감정 '${emoKey}'가 없는 덜어내기 '${String(emo.recommendedReliefId)}'를 참조합니다.`,
        emoKey
      );
    }
  }

  // 한 걸음 검증
  for (const [stepKey, step] of Object.entries(steps)) {
    if (!step || typeof step !== "object" || step.stepId !== stepKey) {
      pushError("INVALID_STEP", `한 걸음 '${stepKey}' 정의가 올바르지 않습니다.`, stepKey);
      continue;
    }
    checkTempFlag(step, `step:${stepKey}`);
  }

  // 장면 그래프·감정 선택지·캐릭터 검증
  for (const [sceneKey, scene] of Object.entries(scenes)) {
    if (!scene || typeof scene !== "object" || scene.sceneId !== sceneKey) {
      pushError("INVALID_SCENE", `장면 '${sceneKey}' 정의가 올바르지 않습니다.`, sceneKey);
      continue;
    }
    checkTempFlag(scene, `scene:${sceneKey}`);

    const graphResult = validateScenarioGraph(scene, { terminalTargets: ["S02", "S05"] });
    for (const err of graphResult.errors) {
      pushError(`SCENE_${err.code}`, `장면 '${sceneKey}': ${err.message}`, `${sceneKey}:${err.nodeId || ""}`);
    }
    for (const warn of graphResult.warnings) {
      pushWarning(`SCENE_${warn.code}`, `장면 '${sceneKey}': ${warn.message}`, `${sceneKey}:${warn.nodeId || ""}`);
    }

    if (!Array.isArray(scene.emotionIds) || scene.emotionIds.length < 3) {
      pushError("INSUFFICIENT_SCENE_EMOTIONS", `장면 '${sceneKey}'에는 최소 3개의 감정 단어가 필요합니다.`, sceneKey);
    } else {
      for (const emoId of scene.emotionIds) {
        if (!emotions[emoId]) {
          pushError("BROKEN_SCENE_EMOTION_REF", `장면 '${sceneKey}'가 없는 감정 '${String(emoId)}'을 참조합니다.`, emoId);
        }
      }
    }

    let foundEmotionChoiceNode = false;
    for (const node of Object.values(scene.nodes || {})) {
      if (!node || typeof node !== "object") continue;
      checkCharacter(node.characterId, `scene:${sceneKey}:${node.id}`);
      if (Array.isArray(node.cast)) {
        for (const member of node.cast) {
          checkCharacter(member?.characterId, `scene:${sceneKey}:${node.id}:cast`);
        }
      }
      if (node.type === "choice" && node.choiceRole === "emotion") {
        foundEmotionChoiceNode = true;
        const choiceEmoIds = new Set((node.choices || []).map((c) => c.emotionId).filter(Boolean));
        if (Array.isArray(scene.emotionIds)) {
          for (const emoId of scene.emotionIds) {
            if (!choiceEmoIds.has(emoId)) {
              pushError(
                "MISSING_EMOTION_CHOICE",
                `장면 '${sceneKey}'의 감정 선택 노드에 '${emoId}' 선택지가 없습니다.`,
                `${sceneKey}:${node.id}`
              );
            }
          }
        }
        for (const emoId of choiceEmoIds) {
          if (!emotions[emoId]) {
            pushError(
              "BROKEN_CHOICE_EMOTION_REF",
              `장면 '${sceneKey}'의 선택지가 없는 감정 '${emoId}'을 참조합니다.`,
              `${sceneKey}:${node.id}`
            );
          }
        }
      }
    }
    if (!foundEmotionChoiceNode) {
      pushError("MISSING_EMOTION_NODE", `장면 '${sceneKey}'에 choiceRole='emotion' 노드가 필요합니다.`, sceneKey);
    }
  }

  // 편지 조각 검증 (전역 ID 중복 금지)
  const seenPieceIds = new Set();
  const checkPieceArray = (arr, ref, minCount = 1) => {
    if (!Array.isArray(arr) || arr.length < minCount) {
      pushError("INSUFFICIENT_LETTER_PIECES", `편지 조각 '${ref}'은 최소 ${minCount}개 필요합니다.`, ref);
      return;
    }
    for (const piece of arr) {
      if (!piece || typeof piece.letterPieceId !== "string" || !piece.letterPieceId.trim()) {
        pushError("INVALID_LETTER_PIECE_ID", `편지 조각 '${ref}'에 letterPieceId가 필요합니다.`, ref);
      } else if (seenPieceIds.has(piece.letterPieceId)) {
        pushError("DUPLICATE_LETTER_PIECE_ID", `중복 letterPieceId: '${piece.letterPieceId}'`, piece.letterPieceId);
      } else {
        seenPieceIds.add(piece.letterPieceId);
      }
      if (typeof piece?.text !== "string" || !piece.text.trim()) {
        pushError("INVALID_LETTER_PIECE_TEXT", `편지 조각 '${ref}'에 비어 있지 않은 text가 필요합니다.`, ref);
      }
      checkCharacter(piece?.characterId, `letterPiece:${piece?.letterPieceId || ref}`);
      checkTempFlag(piece, `letterPiece:${piece?.letterPieceId || ref}`);
    }
  };

  checkPieceArray(letterPieces.greeting, "greeting", 2);
  checkPieceArray(letterPieces.returnGreeting, "returnGreeting", 1);
  checkPieceArray(letterPieces.situationTemplates, "situationTemplates", 2);
  checkPieceArray(letterPieces.emotionTemplates, "emotionTemplates", 2);
  checkPieceArray(letterPieces.emotionNone, "emotionNone", 1);
  checkPieceArray(letterPieces.closing, "closing", 2);
  checkPieceArray(letterPieces.quick30s, "quick30s", 2);

  for (const weight of VALID_WEIGHTS) {
    checkPieceArray(letterPieces.encouragement?.[weight], `encouragement.${weight}`, 2);
    checkPieceArray(letterPieces.letterEncouragement?.[weight], `letterEncouragement.${weight}`, 1);
  }
  checkPieceArray(letterPieces.recordEncouragement?.visit, "recordEncouragement.visit", 1);
  checkPieceArray(letterPieces.recordEncouragement?.done, "recordEncouragement.done", 1);
  checkPieceArray(letterPieces.farewell?.withStep, "farewell.withStep", 2);
  checkPieceArray(letterPieces.farewell?.withoutStep, "farewell.withoutStep", 1);
  checkPieceArray(letterPieces.farewell?.quick30s, "farewell.quick30s", 1);

  checkPieceArray(letterPieces.nextDayReplyNotices, "nextDayReplyNotices", 1);
  checkPieceArray(letterPieces.nextDayReplyBodies, "nextDayReplyBodies", 2);

  const doneReaction = letterPieces.doneReaction;
  if (!doneReaction || typeof doneReaction.letterPieceId !== "string" || typeof doneReaction.text !== "string" || !doneReaction.text.trim()) {
    pushError("INVALID_DONE_REACTION", "letterPieces.doneReaction이 올바르지 않습니다.", "doneReaction");
  } else {
    if (seenPieceIds.has(doneReaction.letterPieceId)) {
      pushError("DUPLICATE_LETTER_PIECE_ID", `중복 letterPieceId: '${doneReaction.letterPieceId}'`, doneReaction.letterPieceId);
    } else {
      seenPieceIds.add(doneReaction.letterPieceId);
    }
    checkCharacter(doneReaction.characterId, `letterPiece:${doneReaction.letterPieceId}`);
    checkTempFlag(doneReaction, `letterPiece:${doneReaction.letterPieceId}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    hasTemporaryContent: isMetaTemporary || temporaryItemCount > 0,
    temporaryItemCount,
  };
}
