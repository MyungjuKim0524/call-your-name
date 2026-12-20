import test from "node:test";
import assert from "node:assert/strict";
import { SceneEngine, interpolateText, resolveJosa } from "../src/core/sceneEngine.js";
import { SAMPLE_SCENARIO_A } from "../src/content/sampleScenario.js";

test("walks through SAMPLE_SCENARIO_A path A and returns to S02", () => {
  const exits = [];
  const engine = new SceneEngine(SAMPLE_SCENARIO_A, {
    userName: "지민",
    onExit: (info) => exits.push(info),
  });

  let snap = engine.start();
  assert.equal(snap.status, "running");
  assert.equal(snap.nodeId, "welcome");
  assert.equal(snap.node.renderedText.includes("지민"), true);

  snap = engine.next();
  assert.equal(snap.nodeId, "ask");
  assert.equal(snap.node.renderedText, "지민, 오늘 하루는 어땠어?");

  snap = engine.next();
  assert.equal(snap.nodeId, "worry-choice");
  assert.equal(snap.node.type, "choice");

  // choice 노드에서는 next()가 전이하지 않음 (v1 L1327 가드 계승)
  snap = engine.next();
  assert.equal(snap.nodeId, "worry-choice");

  snap = engine.selectChoice("A");
  assert.equal(snap.nodeId, "a-encourage-1");
  assert.equal(snap.node.renderedText, "지민, 지금 당장 답을 다 정하지 않아도 괜찮아.");

  snap = engine.next();
  assert.equal(snap.nodeId, "a-encourage-2");
  assert.equal(snap.node.renderedText, "조금씩 해 보는 사이에 네 속도도 보일 거야. 내가 옆에서 응원할게.");

  snap = engine.next();
  assert.equal(snap.nodeId, "outro");
  assert.equal(snap.node.type, "ending");

  snap = engine.next();
  assert.equal(snap.status, "completed");
  assert.equal(snap.nodeId, null);
  assert.equal(exits.length, 1);
  assert.equal(exits[0].reason, "complete");
  assert.equal(exits[0].target, "S02");
  assert.deepEqual(exits[0].history, [
    "welcome",
    "ask",
    "worry-choice",
    "a-encourage-1",
    "a-encourage-2",
    "outro",
  ]);
});

test("supports onSkip to intermediate node and terminal S02", () => {
  const exits = [];
  const engine = new SceneEngine(SAMPLE_SCENARIO_A, {
    userName: "",
    onExit: (info) => exits.push(info),
  });

  // 빈 이름은 기본 호칭 '친구'로 치환
  let snap = engine.start();
  assert.equal(snap.userName, "친구");
  assert.equal(snap.node.renderedText.startsWith("친구,"), true);

  // welcome의 onSkip은 outro
  snap = engine.skip();
  assert.equal(snap.nodeId, "outro");
  assert.equal(exits.length, 0);

  // outro의 onSkip은 S02
  snap = engine.skip();
  assert.equal(snap.status, "skipped");
  assert.equal(exits.length, 1);
  assert.equal(exits[0].reason, "skip");
  assert.equal(exits[0].target, "S02");
});

test("supports abort at any point and returns immediately to S02", () => {
  const exits = [];
  const engine = new SceneEngine(SAMPLE_SCENARIO_A, {
    userName: "하늘",
    onExit: (info) => exits.push(info),
  });

  engine.start();
  engine.next(); // ask
  const snap = engine.abort();

  assert.equal(snap.status, "aborted");
  assert.equal(exits.length, 1);
  assert.equal(exits[0].reason, "abort");
  assert.equal(exits[0].target, "S02");
});

test("throws when constructing SceneEngine with an invalid graph", () => {
  assert.throws(
    () =>
      new SceneEngine({
        entryNodeId: "start",
        nodes: {
          start: { id: "start", type: "dialogue", text: "안녕", next: "broken" },
        },
      }),
    /유효하지 않은 시나리오 그래프/
  );
});

test("interpolateText preserves raw string without HTML conversion, enforces length limit, and resolveJosa handles batchim", () => {
  const payload = "<svg onload=x>";
  assert.equal(interpolateText("{name} 안녕", payload), "<svg onload=x> 안녕");
  assert.equal(interpolateText("{name}", "가".repeat(30)).length, 20);
  assert.equal(resolveJosa("지민", "은", "는"), "은");
  assert.equal(resolveJosa("지수", "은", "는"), "는");
});
