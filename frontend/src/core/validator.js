/**
 * 시나리오 그래프 유효성 검증기 (V2-P1-03, PRD SCN-04).
 * 노드 type, next, onSkip, choice.next 참조 무결성을 검증한다.
 */
export const VALID_NODE_TYPES = Object.freeze(["dialogue", "choice", "ending"]);
export const DEFAULT_TERMINAL_TARGETS = Object.freeze(["S02", "S05"]);

export function validateScenarioGraph(scenario, options = {}) {
  const errors = [];
  const warnings = [];
  const terminalTargets = new Set(options.terminalTargets || DEFAULT_TERMINAL_TARGETS);

  if (!scenario || typeof scenario !== "object") {
    return {
      valid: false,
      errors: [{ code: "INVALID_SCENARIO", message: "시나리오 객체가 필요합니다." }],
      warnings,
    };
  }

  const { entryNodeId, nodes } = scenario;

  if (!nodes || typeof nodes !== "object" || Array.isArray(nodes)) {
    return {
      valid: false,
      errors: [{ code: "INVALID_NODES", message: "nodes 맵 객체가 필요합니다." }],
      warnings,
    };
  }

  const nodeIds = new Set(Object.keys(nodes));
  if (nodeIds.size === 0) {
    errors.push({ code: "EMPTY_GRAPH", message: "시나리오에 최소 1개의 노드가 필요합니다." });
  }

  if (typeof entryNodeId !== "string" || !nodeIds.has(entryNodeId)) {
    errors.push({
      code: "INVALID_ENTRY",
      nodeId: entryNodeId ?? null,
      message: `유효하지 않은 entryNodeId입니다: ${String(entryNodeId)}`,
    });
  }

  const isValidTarget = (target) =>
    typeof target === "string" && (nodeIds.has(target) || terminalTargets.has(target));

  for (const [key, node] of Object.entries(nodes)) {
    if (!node || typeof node !== "object") {
      errors.push({ code: "INVALID_NODE", nodeId: key, message: `노드 '${key}'가 객체가 아닙니다.` });
      continue;
    }

    if (node.id !== undefined && node.id !== key) {
      errors.push({
        code: "ID_MISMATCH",
        nodeId: key,
        message: `노드 키 '${key}'와 node.id '${String(node.id)}'가 일치하지 않습니다.`,
      });
    }

    if (!VALID_NODE_TYPES.includes(node.type)) {
      errors.push({
        code: "INVALID_TYPE",
        nodeId: key,
        message: `노드 '${key}'의 type '${String(node.type)}'이 허용되지 않습니다. 허용값: ${VALID_NODE_TYPES.join(", ")}`,
      });
    }

    const hasValidText =
      (typeof node.text === "string" && node.text.trim().length > 0) ||
      typeof node.getText === "function";
    if (!hasValidText) {
      errors.push({
        code: "MISSING_TEXT",
        nodeId: key,
        message: `노드 '${key}'에 비어 있지 않은 text(또는 getText)가 필요합니다.`,
      });
    }

    if (node.next !== undefined && node.next !== null) {
      if (!isValidTarget(node.next)) {
        errors.push({
          code: "INVALID_NEXT_REF",
          nodeId: key,
          message: `노드 '${key}'의 next '${String(node.next)}' 대상이 존재하지 않습니다.`,
        });
      } else if (node.next === key) {
        errors.push({
          code: "SELF_LOOP_NEXT",
          nodeId: key,
          message: `노드 '${key}'의 next가 자기 자신을 참조합니다.`,
        });
      }
    } else if (node.type === "dialogue") {
      errors.push({
        code: "MISSING_NEXT",
        nodeId: key,
        message: `dialogue 노드 '${key}'에는 next가 필요합니다.`,
      });
    }

    if (node.onSkip !== undefined && node.onSkip !== null) {
      if (!isValidTarget(node.onSkip)) {
        errors.push({
          code: "INVALID_ONSKIP_REF",
          nodeId: key,
          message: `노드 '${key}'의 onSkip '${String(node.onSkip)}' 대상이 존재하지 않습니다.`,
        });
      } else if (node.onSkip === key) {
        errors.push({
          code: "SELF_LOOP_ONSKIP",
          nodeId: key,
          message: `노드 '${key}'의 onSkip이 자기 자신을 참조합니다.`,
        });
      }
    }

    if (node.type === "choice") {
      if (!Array.isArray(node.choices) || node.choices.length === 0) {
        errors.push({
          code: "MISSING_CHOICES",
          nodeId: key,
          message: `choice 노드 '${key}'에는 1개 이상의 choices 항목이 필요합니다.`,
        });
      } else {
        const seenChoiceIds = new Set();
        for (const [idx, choice] of node.choices.entries()) {
          if (!choice || typeof choice !== "object") {
            errors.push({
              code: "INVALID_CHOICE",
              nodeId: key,
              message: `노드 '${key}'의 choices[${idx}]가 객체가 아닙니다.`,
            });
            continue;
          }
          if (typeof choice.id !== "string" || choice.id.trim().length === 0) {
            errors.push({
              code: "INVALID_CHOICE_ID",
              nodeId: key,
              message: `노드 '${key}'의 choices[${idx}]에 id가 필요합니다.`,
            });
          } else if (seenChoiceIds.has(choice.id)) {
            errors.push({
              code: "DUPLICATE_CHOICE_ID",
              nodeId: key,
              message: `노드 '${key}'에 중복 choice id '${choice.id}'가 있습니다.`,
            });
          } else {
            seenChoiceIds.add(choice.id);
          }

          if (typeof choice.label !== "string" || choice.label.trim().length === 0) {
            errors.push({
              code: "INVALID_CHOICE_LABEL",
              nodeId: key,
              message: `노드 '${key}'의 choice '${String(choice.id)}'에 label이 필요합니다.`,
            });
          }

          if (!isValidTarget(choice.next)) {
            errors.push({
              code: "INVALID_CHOICE_NEXT_REF",
              nodeId: key,
              message: `노드 '${key}'의 choice '${String(choice.id)}' next '${String(choice.next)}' 대상이 존재하지 않습니다.`,
            });
          } else if (choice.next === key) {
            errors.push({
              code: "SELF_LOOP_CHOICE",
              nodeId: key,
              message: `노드 '${key}'의 choice '${String(choice.id)}' next가 자기 자신을 참조합니다.`,
            });
          }
        }
      }
    }
  }

  // 도달 불가능한 노드 경고 (entryNodeId가 유효할 때만 BFS)
  if (typeof entryNodeId === "string" && nodeIds.has(entryNodeId)) {
    const visited = new Set([entryNodeId]);
    const queue = [entryNodeId];

    while (queue.length > 0) {
      const currentId = queue.shift();
      const node = nodes[currentId];
      if (!node || typeof node !== "object") continue;

      const targets = [];
      if (typeof node.next === "string") targets.push(node.next);
      if (typeof node.onSkip === "string") targets.push(node.onSkip);
      if (Array.isArray(node.choices)) {
        for (const choice of node.choices) {
          if (choice && typeof choice.next === "string") {
            targets.push(choice.next);
          }
        }
      }

      for (const target of targets) {
        if (nodeIds.has(target) && !visited.has(target)) {
          visited.add(target);
          queue.push(target);
        }
      }
    }

    for (const id of nodeIds) {
      if (!visited.has(id)) {
        warnings.push({
          code: "UNREACHABLE_NODE",
          nodeId: id,
          message: `노드 '${id}'는 entryNodeId '${entryNodeId}'에서 도달할 수 없습니다.`,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
