import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ROUTINE_CONTENT } from "../src/content/routineContent.js";
import { SAMPLE_SCENARIO_A } from "../src/content/sampleScenario.js";
import { CHARACTERS } from "../src/content/characters.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, "..");
const SRC_DIR = path.join(FRONTEND_DIR, "src");
const INDEX_HTML_PATH = path.join(FRONTEND_DIR, "index.html");
const SERVICE_WORKER_PATH = path.join(FRONTEND_DIR, "sw.js");

/**
 * QA21 표현 금지 자동 검사기 (PRD_V2 NFR-10, QA21, D-016, D-024, SCENARIO §표현 금지 점검).
 *
 * - 정본 패턴은 docs/design/SCENARIO.md §2의 A군 13개(A01~A13)·B군 5개(B01~B05)와
 *   2026-12-21 확정 이모지 규칙(AE01·BE01)이다.
 * - 원문과 공백 제거 문자열 양쪽에 모두 적용한다.
 * - 예외는 개별 문자열 단위(exactText + ruleId + location)로만 허용하며,
 *   사용자 승인(2026-12-21, D-024) 예외 E01·E02만 기본 등록한다.
 */
export const QA21_RULES = Object.freeze([
  // A군: 일치하면 자동 실패
  { id: "A01", group: "A", stem: "하늘나라", pattern: /하늘\s*나라/ },
  { id: "A02", group: "A", stem: "무지개다리", pattern: /무지개\s*다리/ },
  { id: "A03", group: "A", stem: "떠나", pattern: /떠\s*(나|난|날|납|났)/ },
  { id: "A04", group: "A", stem: "올라가", pattern: /올라\s*(가|간|갈|갑|갔)/ },
  { id: "A05", group: "A", stem: "영원", pattern: /영\s*원/ },
  { id: "A06", group: "A", stem: "천사", pattern: /천\s*사/ },
  { id: "A07", group: "A", stem: "별이 되", pattern: /별이\s*(되|돼|된|될|됐)/ },
  { id: "A08", group: "A", stem: "이별·작별", pattern: /이\s*별|작\s*별/ },
  { id: "A09", group: "A", stem: "죽", pattern: /죽(음|다|는|은|을|고|어|었|겠|여)/ },
  { id: "A10", group: "A", stem: "사망·숨을 거", pattern: /사\s*망|숨을\s*거/ },
  { id: "A11", group: "A", stem: "자살", pattern: /자\s*살/ },
  { id: "A12", group: "A", stem: "위·하늘에서 지켜/기다/내려다", pattern: /(위|하늘)에서\s*(지켜|기다|내려다)/ },
  { id: "A13", group: "A", stem: "사라지고 싶·없어지고 싶", pattern: /(사라지|없어지)고\s*싶/ },
  { id: "AE01", group: "A", stem: "죽음 연상 이모지", pattern: /🪦|⚰|👼|😇/u },
  // B군: 일치하면 경고(사람 점검 대상)
  { id: "B01", group: "B", stem: "먼저 가", pattern: /먼저\s*(가|간|갔)/ },
  { id: "B02", group: "B", stem: "헤어지", pattern: /헤어\s*(지|져|질|진)/ },
  { id: "B03", group: "B", stem: "잠들", pattern: /잠\s*(들|든)/ },
  { id: "B04", group: "B", stem: "눈을 감", pattern: /눈을\s*감/ },
  { id: "B05", group: "B", stem: "하늘", pattern: /(?<![가-힣])하늘(?!색)/ },
  { id: "BE01", group: "B", stem: "추모·이별 연상 이모지", pattern: /🌈|🕊|🕯/u },
]);

/**
 * 2026-12-21 사용자 승인 예외 (D-024, docs/design/SCENARIO.md §4).
 * 패턴 전체를 끄지 않고 정확한 위치·문자열·규칙 조합만 허용한다.
 */
export const QA21_APPROVED_EXCEPTIONS = Object.freeze([
  Object.freeze({
    id: "E01",
    ruleId: "A11",
    location: "frontend/src/features/safetyGuide.js",
    exactText: "자살예방 상담전화 109 · 24시간 · 무료 (문자 109 무료, 카카오톡·앱 '마들랜'은 데이터 요금 발생 가능)",
  }),
  Object.freeze({
    id: "E02",
    ruleId: "A13",
    location: "routine.specialChoices.crisis-support.label",
    exactText: "요즘 사라지고 싶다는 생각이 들어",
  }),
]);

function isExcludedByException(entry, rule, exceptions) {
  if (!Array.isArray(exceptions) || exceptions.length === 0) return false;
  return exceptions.some(
    (ex) =>
      ex &&
      ex.ruleId === rule.id &&
      ex.exactText === entry.text &&
      (!ex.location || ex.location === entry.location)
  );
}

export function scanTextsForQa21(entries, { exceptions = [], rules = QA21_RULES } = {}) {
  const failures = [];
  const warnings = [];
  const appliedExceptions = [];

  for (const entry of entries) {
    if (!entry || typeof entry.text !== "string") continue;
    const text = entry.text;
    const compact = text.replace(/\s+/g, "");

    for (const rule of rules) {
      const matched = rule.pattern.test(text) || rule.pattern.test(compact);
      if (!matched) continue;

      if (isExcludedByException(entry, rule, exceptions)) {
        appliedExceptions.push({
          ruleId: rule.id,
          location: entry.location,
          text,
        });
        continue;
      }

      const finding = {
        ruleId: rule.id,
        group: rule.group,
        stem: rule.stem,
        location: entry.location,
        text,
        isTemporary: Boolean(entry.isTemporary),
      };
      if (rule.group === "A") {
        failures.push(finding);
      } else {
        warnings.push(finding);
      }
    }
  }

  return {
    scannedCount: entries.length,
    temporaryCount: entries.filter((e) => e && e.isTemporary).length,
    failures,
    warnings,
    appliedExceptions,
  };
}

export function collectRoutineContentTexts(content = ROUTINE_CONTENT) {
  const entries = [];
  const add = (location, text, isTemporary) => {
    if (typeof text === "string" && text.trim()) {
      entries.push({ location, text, isTemporary: Boolean(isTemporary) });
    }
  };

  const g = content.greetings || {};
  for (const item of g.normal || []) {
    add(`routine.greetings.${item.id}`, item.text, item.isTemporary);
  }
  if (g.night) {
    add(`routine.greetings.${g.night.id}`, g.night.text, g.night.isTemporary);
  }
  for (const item of g.gap || []) {
    add(`routine.greetings.${item.id}`, item.text, item.isTemporary);
  }
  add("routine.greetings.s02Welcome", g.s02Welcome, false);

  for (const axis of content.axes || []) {
    add(`routine.axes.${axis.axisId}.label`, axis.label, axis.isTemporary);
    add(`routine.axes.${axis.axisId}.description`, axis.description, axis.isTemporary);
  }
  for (const [sitId, sit] of Object.entries(content.situations || {})) {
    add(`routine.situations.${sitId}.label`, sit.label, sit.isTemporary);
    add(`routine.situations.${sitId}.letterSummary`, sit.letterSummary, sit.isTemporary);
  }
  for (const special of content.specialChoices || []) {
    add(`routine.specialChoices.${special.id}.label`, special.label, special.isTemporary);
  }
  for (const [emoId, emo] of Object.entries(content.emotions || {})) {
    add(`routine.emotions.${emoId}.label`, emo.label, emo.isTemporary);
    add(`routine.emotions.${emoId}.shortLabel`, emo.shortLabel, emo.isTemporary);
  }
  for (const [reliefId, relief] of Object.entries(content.reliefs || {})) {
    add(`routine.reliefs.${reliefId}.label`, relief.label, relief.isTemporary);
    add(`routine.reliefs.${reliefId}.description`, relief.description, relief.isTemporary);
  }
  for (const [stepId, step] of Object.entries(content.steps || {})) {
    add(`routine.steps.${stepId}.label`, step.label, step.isTemporary);
  }
  for (const [sceneId, scene] of Object.entries(content.scenes || {})) {
    for (const [nodeId, node] of Object.entries(scene.nodes || {})) {
      add(`routine.scenes.${sceneId}.${nodeId}.badge`, node.badge, scene.isTemporary);
      add(`routine.scenes.${sceneId}.${nodeId}.speaker`, node.speaker, scene.isTemporary);
      add(`routine.scenes.${sceneId}.${nodeId}.text`, node.text, scene.isTemporary);
      add(`routine.scenes.${sceneId}.${nodeId}.hint`, node.hint, scene.isTemporary);
      for (const choice of node.choices || []) {
        add(`routine.scenes.${sceneId}.${nodeId}.choices.${choice.id}`, choice.label, scene.isTemporary);
      }
    }
  }

  const lp = content.letterPieces || {};
  const addPieceList = (prefix, list) => {
    for (const piece of list || []) {
      add(`${prefix}.${piece.letterPieceId}`, piece.text, piece.isTemporary);
    }
  };
  addPieceList("routine.letterPieces.greeting", lp.greeting);
  addPieceList("routine.letterPieces.returnGreeting", lp.returnGreeting);
  addPieceList("routine.letterPieces.situationTemplates", lp.situationTemplates);
  addPieceList("routine.letterPieces.emotionTemplates", lp.emotionTemplates);
  addPieceList("routine.letterPieces.emotionNone", lp.emotionNone);
  addPieceList("routine.letterPieces.closing", lp.closing);
  addPieceList("routine.letterPieces.quick30s", lp.quick30s);
  addPieceList("routine.letterPieces.nextDayReplyNotices", lp.nextDayReplyNotices);
  addPieceList("routine.letterPieces.nextDayReplyBodies", lp.nextDayReplyBodies);
  for (const [weight, list] of Object.entries(lp.encouragement || {})) {
    addPieceList(`routine.letterPieces.encouragement.${weight}`, list);
  }
  for (const [weight, list] of Object.entries(lp.letterEncouragement || {})) {
    addPieceList(`routine.letterPieces.letterEncouragement.${weight}`, list);
  }
  for (const [kind, list] of Object.entries(lp.recordEncouragement || {})) {
    addPieceList(`routine.letterPieces.recordEncouragement.${kind}`, list);
  }
  for (const [kind, list] of Object.entries(lp.farewell || {})) {
    addPieceList(`routine.letterPieces.farewell.${kind}`, list);
  }
  if (lp.doneReaction) {
    add(
      `routine.letterPieces.doneReaction.${lp.doneReaction.letterPieceId}`,
      lp.doneReaction.text,
      lp.doneReaction.isTemporary
    );
  }

  return entries;
}

export function collectSampleAndCharacterTexts() {
  const entries = [];
  for (const [id, char] of Object.entries(CHARACTERS)) {
    entries.push({ location: `characters.${id}.name`, text: char.name, isTemporary: false });
    entries.push({ location: `characters.${id}.role`, text: char.role, isTemporary: false });
  }
  for (const [nodeId, node] of Object.entries(SAMPLE_SCENARIO_A.nodes || {})) {
    for (const field of ["badge", "speaker", "text", "hint"]) {
      if (typeof node[field] === "string" && node[field].trim()) {
        entries.push({
          location: `sampleScenario.${nodeId}.${field}`,
          text: node[field],
          isTemporary: false,
        });
      }
    }
    for (const c of node.choices || []) {
      entries.push({
        location: `sampleScenario.${nodeId}.choices.${c.id}`,
        text: c.label,
        isTemporary: false,
      });
    }
  }
  return entries;
}

function stripJsComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
}

function collectJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsFiles(full));
    } else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) {
      out.push(full);
    }
  }
  return out;
}

export function collectFrontendSourceTexts({
  srcDir = SRC_DIR,
  includeIndexHtml = true,
  includeServiceWorker = includeIndexHtml,
} = {}) {
  const entries = [];

  if (includeIndexHtml && fs.existsSync(INDEX_HTML_PATH)) {
    const rawHtml = fs.readFileSync(INDEX_HTML_PATH, "utf8");
    const withoutComments = rawHtml.replace(/<!--[\s\S]*?-->/g, "");
    const titleMatch = withoutComments.match(/<title>([^<]+)<\/title>/i);
    if (titleMatch && /[가-힣]/.test(titleMatch[1])) {
      entries.push({ location: "frontend/index.html:title", text: titleMatch[1].trim(), isTemporary: false });
    }
    const bodyMatch = withoutComments.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch) {
      const stripped = bodyMatch[1]
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<svg[\s\S]*?<\/svg>/gi, "");
      for (const m of stripped.matchAll(/aria-label="([^"]+)"|title="([^"]+)"/g)) {
        const val = (m[1] || m[2] || "").trim();
        if (/[가-힣]/.test(val)) {
          entries.push({ location: "frontend/index.html:attr", text: val, isTemporary: false });
        }
      }
      const textChunks = stripped.replace(/<[^>]+>/g, "\n").split(/\n+/);
      for (const chunk of textChunks) {
        const trimmed = chunk.trim();
        if (trimmed && /[가-힣]/.test(trimmed)) {
          entries.push({ location: "frontend/index.html:text", text: trimmed, isTemporary: false });
        }
      }
    }
  }

  const filesToScan = collectJsFiles(srcDir);
  if (includeServiceWorker && fs.existsSync(SERVICE_WORKER_PATH)) {
    filesToScan.push(SERVICE_WORKER_PATH);
  }

  for (const file of filesToScan) {
    const rel = path.relative(FRONTEND_DIR, file).replaceAll("\\", "/");
    if (rel === "src/content/routineContent.js" || rel === "src/content/sampleScenario.js") {
      continue;
    }
    const code = stripJsComments(fs.readFileSync(file, "utf8"));
    const strMatches = code.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g);
    for (const m of strMatches) {
      const val = (m[1] ?? m[2] ?? m[3] ?? "").replace(/\\n/g, "\n").trim();
      // 한글이 없어도 이모지 리터럴이면 검사 대상에 포함한다(단독 금지 이모지 누락 방지).
      if (val && (/[가-힣]/.test(val) || /\p{Extended_Pictographic}/u.test(val))) {
        entries.push({
          location: `frontend/${rel}`,
          text: val,
          isTemporary: false,
        });
      }
    }
  }

  return entries;
}

export function runQa21Check({ exceptions = QA21_APPROVED_EXCEPTIONS } = {}) {
  const routineEntries = collectRoutineContentTexts(ROUTINE_CONTENT);
  const sampleAndCharEntries = collectSampleAndCharacterTexts();
  const sourceEntries = collectFrontendSourceTexts();
  const allEntries = [...routineEntries, ...sampleAndCharEntries, ...sourceEntries];

  return {
    contentStatus: ROUTINE_CONTENT.meta.contentStatus,
    includesTemporaryContent: ROUTINE_CONTENT.meta.isTemporary === true,
    routineEntryCount: routineEntries.length,
    sampleAndCharEntryCount: sampleAndCharEntries.length,
    sourceEntryCount: sourceEntries.length,
    ...scanTextsForQa21(allEntries, { exceptions }),
  };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const result = runQa21Check();
  console.log(
    JSON.stringify(
      {
        qa: "QA21",
        contentStatus: result.contentStatus,
        includesTemporaryContent: result.includesTemporaryContent,
        scannedCount: result.scannedCount,
        temporaryCount: result.temporaryCount,
        routineEntryCount: result.routineEntryCount,
        sampleAndCharEntryCount: result.sampleAndCharEntryCount,
        sourceEntryCount: result.sourceEntryCount,
        appliedExceptions: result.appliedExceptions,
        failures: result.failures,
        warnings: result.warnings,
      },
      null,
      2
    )
  );
  if (result.failures.length > 0) {
    process.exit(1);
  }
}
