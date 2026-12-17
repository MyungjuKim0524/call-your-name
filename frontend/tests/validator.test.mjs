import test from "node:test";
import assert from "node:assert/strict";
import { validateScenarioGraph } from "../src/core/validator.js";
import { SAMPLE_SCENARIO_A } from "../src/content/sampleScenario.js";

test("SAMPLE_SCENARIO_A passes graph validation with zero errors and warnings", () => {
  const result = validateScenarioGraph(SAMPLE_SCENARIO_A);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test("rejects invalid node type, broken next, broken onSkip, and broken choice.next", () => {
  const broken = {
    entryNodeId: "start",
    nodes: {
      start: {
        id: "start",
        type: "unknown_type",
        text: "안녕",
        next: "missing-next",
        onSkip: "missing-skip",
      },
      branch: {
        id: "branch",
        type: "choice",
        text: "골라 봐",
        choices: [
          { id: "c1", label: "선택 1", next: "missing-choice-target" },
        ],
      },
    },
  };

  const result = validateScenarioGraph(broken);
  assert.equal(result.valid, false);

  const codes = new Set(result.errors.map((e) => e.code));
  assert.equal(codes.has("INVALID_TYPE"), true);
  assert.equal(codes.has("INVALID_NEXT_REF"), true);
  assert.equal(codes.has("INVALID_ONSKIP_REF"), true);
  assert.equal(codes.has("INVALID_CHOICE_NEXT_REF"), true);
});

test("rejects self-looping next/onSkip and missing entryNodeId", () => {
  const selfLoop = {
    entryNodeId: "non-existent",
    nodes: {
      loop: {
        id: "loop",
        type: "dialogue",
        text: "반복",
        next: "loop",
        onSkip: "loop",
      },
    },
  };

  const result = validateScenarioGraph(selfLoop);
  assert.equal(result.valid, false);
  const codes = new Set(result.errors.map((e) => e.code));
  assert.equal(codes.has("INVALID_ENTRY"), true);
  assert.equal(codes.has("SELF_LOOP_NEXT"), true);
  assert.equal(codes.has("SELF_LOOP_ONSKIP"), true);
});

test("warns on unreachable nodes", () => {
  const graph = {
    entryNodeId: "a",
    nodes: {
      a: { id: "a", type: "ending", text: "끝", next: "S02" },
      orphan: { id: "orphan", type: "ending", text: "고립", next: "S02" },
    },
  };

  const result = validateScenarioGraph(graph);
  assert.equal(result.valid, true);
  assert.equal(result.warnings.length, 1);
  assert.equal(result.warnings[0].code, "UNREACHABLE_NODE");
  assert.equal(result.warnings[0].nodeId, "orphan");
});

test("SAMPLE_SCENARIO_A contains none of the initial forbidden phrases (NFR-10)", () => {
  const forbidden = ["하늘나라", "무지개다리", "떠나다", "올라가다", "영원히", "저 위에서 기다릴게"];
  for (const node of Object.values(SAMPLE_SCENARIO_A.nodes)) {
    const texts = [node.badge, node.speaker, node.text, node.hint].filter(Boolean);
    if (Array.isArray(node.choices)) {
      for (const c of node.choices) {
        texts.push(c.label);
      }
    }
    const joined = texts.join("\n");
    for (const word of forbidden) {
      assert.equal(
        joined.includes(word),
        false,
        `노드 '${node.id}'에 금지 표현 '${word}'가 포함되어 있습니다.`
      );
    }
  }
});
