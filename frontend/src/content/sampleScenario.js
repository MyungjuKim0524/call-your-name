/**
 * 장면 엔진 단위 테스트용 중립 픽스처 (V2-P1-03 · V2-P0-09 정리, D-024).
 *
 * - V2는 v1 A/B/C 대사를 사용하지 않으므로(SCN-02 개정), 기존 v1 A 대사를 제거하고
 *   V2 확정 캐릭터 이름(별둥·버몽·잎콩)과 중립 문구로 장면 그래프 동작만 검증한다.
 * - 실제 서비스 루틴 데이터는 frontend/src/content/routineContent.js를 사용한다.
 */
export const SAMPLE_SCENARIO_A = Object.freeze({
  scenarioId: "sample-career-a",
  axisId: "career",
  entryNodeId: "welcome",
  nodes: Object.freeze({
    welcome: Object.freeze({
      id: "welcome",
      type: "dialogue",
      badge: "오두막 이야기 · 맞이",
      speaker: "별둥",
      characterId: "banjjak",
      cast: Object.freeze([{ characterId: "banjjak", pose: "greet" }]),
      text: "{name}, 오늘도 오두막에 들러 줘서 반가워.",
      hint: "다음을 눌러 이야기를 이어가거나 건너뛸 수 있어.",
      next: "ask",
      onSkip: "outro",
    }),
    ask: Object.freeze({
      id: "ask",
      type: "dialogue",
      badge: "오두막 이야기 · 질문",
      speaker: "버몽",
      characterId: "pogeun",
      cast: Object.freeze([{ characterId: "pogeun", pose: "listen" }]),
      text: "{name}, 오늘 하루는 어땠어?",
      hint: "다음을 눌러 오늘 마음에 걸리는 이야기를 골라 볼래?",
      next: "worry-choice",
      onSkip: "outro",
    }),
    "worry-choice": Object.freeze({
      id: "worry-choice",
      type: "choice",
      badge: "오두막 이야기 · 고민 고르기",
      speaker: "버몽",
      characterId: "pogeun",
      cast: Object.freeze([{ characterId: "pogeun", pose: "listen" }]),
      text: "지금 마음에 가까운 이야기를 골라 줘.",
      hint: "선택지를 고르거나 건너뛰기로 오두막으로 돌아갈 수 있어.",
      choices: Object.freeze([
        Object.freeze({
          id: "A",
          axisId: "career",
          label: "요즘 내가 고른 방향이 맞는지 자꾸 흔들려",
          next: "a-encourage-1",
        }),
        Object.freeze({
          id: "hard-to-say",
          axisId: "none",
          label: "오늘은 말하기 어려워 (짧은 마무리로)",
          next: "outro",
        }),
        Object.freeze({
          id: "relief",
          axisId: "none",
          label: "그냥 쉬러 왔어 (잠시 숨 고르기)",
          next: "S05",
        }),
      ]),
      onSkip: "S02",
    }),
    "a-encourage-1": Object.freeze({
      id: "a-encourage-1",
      type: "dialogue",
      badge: "오두막 이야기 · 격려",
      speaker: "잎콩",
      characterId: "todak",
      cast: Object.freeze([{ characterId: "todak", pose: "cheer" }]),
      text: "{name}, 지금 당장 답을 다 정하지 않아도 괜찮아.",
      hint: "다음으로 넘어가거나 건너뛰기를 누를 수 있어.",
      next: "a-encourage-2",
      onSkip: "outro",
    }),
    "a-encourage-2": Object.freeze({
      id: "a-encourage-2",
      type: "dialogue",
      badge: "오두막 이야기 · 응원",
      speaker: "별둥",
      characterId: "banjjak",
      cast: Object.freeze([{ characterId: "banjjak", pose: "fist" }]),
      text: "조금씩 해 보는 사이에 네 속도도 보일 거야. 내가 옆에서 응원할게.",
      hint: "다음을 누르면 마무리 인사로 이어져.",
      next: "outro",
      onSkip: "S02",
    }),
    outro: Object.freeze({
      id: "outro",
      type: "ending",
      badge: "오두막 이야기 · 마무리",
      speaker: "별둥 · 버몽 · 잎콩",
      characterId: null,
      cast: Object.freeze([
        { characterId: "banjjak", pose: "wave" },
        { characterId: "pogeun", pose: "smile" },
        { characterId: "todak", pose: "wave" },
      ]),
      text: "{name}, 오늘 이야기 들려줘서 고마워.\n잠깐 숨 돌렸다가 언제든 다시 오두막으로 와.",
      hint: "오두막으로 돌아가기를 누르면 오두막으로 돌아가.",
      next: "S02",
      onSkip: "S02",
    }),
  }),
});
