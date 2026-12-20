import { DEFAULT_TERMINAL_TARGETS, validateScenarioGraph } from "./validator.js";
import { normalizeUserName } from "./state.js";

/**
 * 한국어 받침 유무에 따른 조사 선택 (v1 josa() 계승).
 */
export function resolveJosa(word, withBatchim, withoutBatchim) {
  if (!word || typeof word !== "string") return withoutBatchim;
  const lastChar = word.trim().at(-1);
  if (!lastChar) return withoutBatchim;
  const code = lastChar.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return withoutBatchim;
  return (code - 0xac00) % 28 !== 0 ? withBatchim : withoutBatchim;
}

/**
 * 순수 텍스트 템플릿 치환.
 * HTML을 생성하지 않고 순수 문자열만 반환하며, DOM에는 반드시 textContent로 반영한다.
 */
export function interpolateText(template, userName) {
  const safeName = normalizeUserName(userName);
  if (typeof template === "function") {
    return String(template(safeName));
  }
  if (typeof template !== "string") return "";
  return template
    .replace(/\{name:([^/{}]+)\/([^/{}]+)\}/g, (_match, withBatchim, withoutBatchim) => {
      return `${safeName}${resolveJosa(safeName, withBatchim, withoutBatchim)}`;
    })
    .replaceAll("{name}", safeName);
}

/**
 * 데이터 주도 FSM 장면 엔진 (v1 SCENARIO_GRAPH · renderFSMNode 계승).
 * 전이, 분기 선택, 스킵(onSkip), 중단(abort), 오두막(S02) 복귀를 관리한다.
 */
export class SceneEngine {
  constructor(scenario, options = {}) {
    const terminalTargets = options.terminalTargets || DEFAULT_TERMINAL_TARGETS;
    const validation = validateScenarioGraph(scenario, { terminalTargets });
    if (!validation.valid) {
      const detail = validation.errors.map((e) => `${e.code}: ${e.message}`).join("; ");
      throw new Error(`유효하지 않은 시나리오 그래프: ${detail}`);
    }

    this._scenario = scenario;
    this._terminalTargets = new Set(terminalTargets);
    this._defaultReturnTarget = options.defaultReturnTarget || "S02";
    this._onExit = typeof options.onExit === "function" ? options.onExit : null;

    this._status = "idle"; // idle | running | completed | skipped | aborted | disposed
    this._currentNodeId = null;
    this._userName = normalizeUserName(options.userName);
    this._history = [];
    this._selectedChoices = [];
    this._listeners = new Set();
  }

  get status() {
    return this._status;
  }

  start(options = {}) {
    if (this._status === "disposed") {
      throw new Error("해제된 SceneEngine은 다시 시작할 수 없습니다.");
    }
    const startNodeId = options.startNodeId || this._scenario.entryNodeId;
    if (!this._scenario.nodes[startNodeId]) {
      throw new Error(`시작 노드를 찾을 수 없습니다: ${String(startNodeId)}`);
    }

    if (options.userName !== undefined) {
      this._userName = normalizeUserName(options.userName);
    }

    this._status = "running";
    this._history = [];
    this._selectedChoices = [];
    this._enterNode(startNodeId);
    return this.getSnapshot();
  }

  next() {
    if (this._status !== "running") return this.getSnapshot();
    const node = this._getCurrentNode();
    if (!node) return this.getSnapshot();

    // choice 노드는 선택지 클릭으로만 전이한다 (v1 currentStep === "5" 가드 계승)
    if (node.type === "choice") {
      return this.getSnapshot();
    }

    const target = node.next ?? this._defaultReturnTarget;
    this._transitionTo(target, "complete");
    return this.getSnapshot();
  }

  selectChoice(choiceId) {
    if (this._status !== "running") return this.getSnapshot();
    const node = this._getCurrentNode();
    if (!node || node.type !== "choice") return this.getSnapshot();

    const choice = (node.choices || []).find((c) => c.id === choiceId);
    if (!choice) {
      throw new Error(`알 수 없는 선택지입니다: ${String(choiceId)}`);
    }

    this._selectedChoices.push({
      nodeId: node.id,
      choiceId: choice.id,
      axisId: choice.axisId ?? null,
      emotionId: choice.emotionId ?? null,
    });
    this._transitionTo(choice.next, "complete");
    return this.getSnapshot();
  }

  skip() {
    if (this._status !== "running") return this.getSnapshot();
    const node = this._getCurrentNode();
    if (!node) return this.getSnapshot();

    const target = node.onSkip ?? this._defaultReturnTarget;
    this._transitionTo(target, "skip");
    return this.getSnapshot();
  }

  abort(target = this._defaultReturnTarget) {
    if (this._status !== "running") return this.getSnapshot();
    this._finish("aborted", "abort", target);
    return this.getSnapshot();
  }

  getSnapshot() {
    const rawNode = this._getCurrentNode();
    const node = rawNode
      ? {
          ...rawNode,
          renderedText: interpolateText(rawNode.text ?? rawNode.getText, this._userName),
          choices: Array.isArray(rawNode.choices)
            ? rawNode.choices.map((c) => ({
                ...c,
                renderedLabel: interpolateText(c.label, this._userName),
              }))
            : undefined,
        }
      : null;

    return {
      status: this._status,
      nodeId: this._currentNodeId,
      node,
      userName: this._userName,
      history: [...this._history],
      selectedChoices: [...this._selectedChoices],
    };
  }

  subscribe(listener) {
    if (typeof listener !== "function") return () => {};
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  dispose() {
    if (this._status === "disposed") return;
    this._status = "disposed";
    this._currentNodeId = null;
    this._listeners.clear();
  }

  _getCurrentNode() {
    if (!this._currentNodeId) return null;
    return this._scenario.nodes[this._currentNodeId] || null;
  }

  _enterNode(nodeId) {
    this._currentNodeId = nodeId;
    this._history.push(nodeId);
    this._emit();
  }

  _transitionTo(target, reason) {
    if (this._terminalTargets.has(target)) {
      const nextStatus = reason === "skip" ? "skipped" : "completed";
      this._finish(nextStatus, reason, target);
      return;
    }

    if (!this._scenario.nodes[target]) {
      throw new Error(`존재하지 않는 대상 노드입니다: ${String(target)}`);
    }

    this._enterNode(target);
  }

  _finish(status, reason, target) {
    this._status = status;
    this._currentNodeId = null;
    const snapshot = this.getSnapshot();
    this._emit(snapshot);

    if (this._onExit) {
      this._onExit({
        reason,
        target,
        history: snapshot.history,
        selectedChoices: snapshot.selectedChoices,
      });
    }
  }

  _emit(snapshot = this.getSnapshot()) {
    for (const listener of this._listeners) {
      listener(snapshot);
    }
  }
}
