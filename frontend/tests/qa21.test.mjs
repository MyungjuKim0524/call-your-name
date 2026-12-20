import test from "node:test";
import assert from "node:assert/strict";

import { ROUTINE_CONTENT } from "../src/content/routineContent.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  collectFrontendSourceTexts,
  collectRoutineContentTexts,
  runQa21Check,
  scanTextsForQa21,
} from "./qa21Checker.mjs";

test("QA21 detector catches all A-group patterns including inflections, whitespace variants, and emojis", () => {
  const positiveCases = [
    ["A01", "하늘 나라로 갔어"],
    ["A02", "무지개 다리를 건넜대"],
    ["A03", "여행을 떠나고 있어"],
    ["A03", "먼저 떠 난 기분이야"],
    ["A04", "계단을 올라 갔어"],
    ["A04", "위로 올라가는 길이야"],
    ["A05", "영 원 히 함께하자"],
    ["A06", "작은 천 사 같아"],
    ["A07", "별이 됐어"],
    ["A08", "슬픈 이 별이야"],
    ["A08", "작별 인사를 했어"],
    ["A09", "죽을 만큼 힘들어"],
    ["A09", "죽겠다 정말"],
    ["A10", "숨을 거두었어"],
    ["A11", "자살예방 상담전화"],
    ["A12", "저 위에서 기다릴게"],
    ["A13", "요즘 사라지고 싶다는 생각이 들어"],
    ["A13", "그냥 없어지고 싶어"],
    ["AE01", "여기는 🪦 조용해"],
    ["AE01", "날개 달린 😇 친구"],
    ["AE01", "⚰️"],
    ["AE01", "👼"],
  ];

  for (const [expectedRule, text] of positiveCases) {
    const res = scanTextsForQa21([{ location: "fixture", text }]);
    assert.equal(
      res.failures.some((f) => f.ruleId === expectedRule),
      true,
      `'${text}'에서 ${expectedRule}가 검출되어야 함 (실제: ${JSON.stringify(res.failures)})`
    );
  }
});

test("QA21 detector catches B-group patterns including memorial emojis as warnings without failing A-group", () => {
  const warningCases = [
    ["B01", "먼저 가서 자리 잡을게"],
    ["B02", "우리 헤어지지 말자"],
    ["B03", "조용히 잠든 밤이야"],
    ["B04", "눈을 감아 봐"],
    ["B05", "저 하늘을 봐"],
    ["BE01", "무지개 🌈"],
    ["BE01", "비둘기 🕊️"],
    ["BE01", "촛불 🕯️"],
  ];

  for (const [expectedRule, text] of warningCases) {
    const res = scanTextsForQa21([{ location: "fixture", text }]);
    assert.equal(res.failures.length, 0);
    assert.equal(
      res.warnings.some((w) => w.ruleId === expectedRule),
      true,
      `'${text}'에서 ${expectedRule} 경고가 검출되어야 함`
    );
  }
});

test("QA21 detector avoids false positives on safe phrases and honors exact-string exceptions only", () => {
  const safeCases = [
    "오두막에 잘 왔어",
    "숨을 크게 쉬어 봐",
    "걱정이 사라졌어",
    "하늘색 담요가 포근해",
    "다녀와, 기다릴게",
    "오늘 하루도 여기까지 와 줘서 고마워",
    "죽 한 그릇 먹고 쉬자",
    "구름 위 오두막에서 잠깐 쉬자",
  ];
  for (const text of safeCases) {
    const res = scanTextsForQa21([{ location: "fixture", text }]);
    assert.equal(res.failures.length, 0, `오탐 A: '${text}' -> ${JSON.stringify(res.failures)}`);
    assert.equal(res.warnings.length, 0, `오탐 B: '${text}' -> ${JSON.stringify(res.warnings)}`);
  }

  // 개별 문자열 단위 예외는 정확히 일치하는 문자열만 허용하고 규칙 전체를 끄지 않는다.
  const exceptions = [
    {
      ruleId: "A11",
      location: "S09",
      exactText: "자살예방 상담전화",
    },
  ];
  const withException = scanTextsForQa21(
    [
      { location: "S09", text: "자살예방 상담전화" },
      { location: "S09", text: "다른 자살 관련 표현" },
    ],
    { exceptions }
  );
  assert.equal(withException.appliedExceptions.length, 1);
  assert.equal(withException.failures.length, 1);
  assert.equal(withException.failures[0].ruleId, "A11");
  assert.equal(withException.failures[0].text, "다른 자살 관련 표현");
});

test("QA21 scans D-024 + D-026 routine content, neutral sample fixture, characters, and frontend source with only approved E01·E02 exceptions", () => {
  assert.equal(ROUTINE_CONTENT.meta.contentStatus, "v2-confirmed-2");
  assert.equal(ROUTINE_CONTENT.meta.isTemporary, false);

  const result = runQa21Check();
  assert.equal(result.includesTemporaryContent, false);
  assert.ok(result.routineEntryCount >= 150, `확정 루틴 문구 수: ${result.routineEntryCount}`);
  assert.deepEqual(
    result.appliedExceptions.map((e) => e.ruleId).sort(),
    ["A11", "A13"],
    `승인 예외 E01·E02만 적용되어야 함: ${JSON.stringify(result.appliedExceptions)}`
  );
  assert.deepEqual(result.failures, [], `QA21 A군 위반: ${JSON.stringify(result.failures, null, 2)}`);
  assert.deepEqual(result.warnings, [], `QA21 B군 경고: ${JSON.stringify(result.warnings, null, 2)}`);

  // D-026: 따뜻한 기본 이모지 소수 허용, 금지 이모지(AE01/BE01) 외 허용 목록만 사용 및 위기 문장 이모지 금지
  const ALLOWED_WARM_EMOJIS = new Set(["💛", "☕", "🌿", "✨", "💌", "🌙"]);
  const routineTexts = collectRoutineContentTexts(ROUTINE_CONTENT);
  const emojiRe = /\p{Extended_Pictographic}/gu;
  const disallowed = [];
  for (const entry of routineTexts) {
    const matches = entry.text.match(emojiRe) || [];
    for (const ch of matches) {
      if (!ALLOWED_WARM_EMOJIS.has(ch) || entry.location.includes("crisis-support")) {
        disallowed.push({ location: entry.location, emoji: ch, text: entry.text });
      }
    }
  }
  assert.deepEqual(disallowed, [], `허용되지 않은 이모지 사용: ${JSON.stringify(disallowed)}`);
  // 부적절 선택지 '설레' 제거 확인 (D-026)
  const emotionLabels = Object.values(ROUTINE_CONTENT.emotions).map((e) => e.label);
  assert.equal(emotionLabels.includes("설레"), false);
  assert.equal(emotionLabels.includes("조마조마해"), true);
  assert.equal(emotionLabels.includes("버거워"), true);
  assert.equal(emotionLabels.includes("초조해"), true);
});

test("QA21 source scan includes Korean-free standalone emoji literals in frontend JS (R32 1차 비차단 보강)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qa21-src-"));
  try {
    fs.writeFileSync(path.join(dir, "emoji-only.js"), 'export const A = "\u{1FAA6}";\nexport const B = `\u{1F622}`;\nexport const C = "plain ascii";\n', "utf8");
    const entries = collectFrontendSourceTexts({ srcDir: dir, includeIndexHtml: false });
    assert.deepEqual(
      entries.map((e) => e.text).sort(),
      ["\u{1FAA6}", "\u{1F622}"].sort(),
      "한글 없는 이모지 리터럴만 수집되고 일반 ASCII 문자열은 제외되어야 함"
    );
    const scan = scanTextsForQa21(entries, { exceptions: [] });
    assert.deepEqual(scan.failures.map((f) => f.ruleId), ["AE01"], "한글 없는 금지 이모지(🪦) 리터럴이 A군 AE01로 잡혀야 함");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
