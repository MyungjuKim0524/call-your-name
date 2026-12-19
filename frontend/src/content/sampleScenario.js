/**
 * Phase 1 장면 엔진 검증용 샘플 경로 (V2-P1-03).
 *
 * - v1 A 경로 대사(진로 고민, index.html L690~715)를 재사용해
 *   장면 전환·선택 분기·스킵(onSkip)·중단·오두막(S02) 복귀를 검증한다.
 * - 화자는 V2 확정 캐릭터 콘셉트(반짝이·포근이·토닥이, D-012)를 임시 연결한다.
 * - 최종 대사 점검과 화자 재배정은 V2-P0-09·V2-P0-10 확정 후 Phase 2에서 교체한다.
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
      speaker: "반짝이",
      characterId: "banjjak",
      cast: Object.freeze([{ characterId: "banjjak", pose: "greet" }]),
      text: "{name}, 어서 와!\n오늘 하루도 여기까지 오느라 수고 많았어.",
      hint: "다음을 눌러 이야기를 이어가거나 건너뛸 수 있어.",
      next: "ask",
      onSkip: "outro",
    }),
    ask: Object.freeze({
      id: "ask",
      type: "dialogue",
      badge: "오두막 이야기 · 질문",
      speaker: "포근이",
      characterId: "pogeun",
      cast: Object.freeze([{ characterId: "pogeun", pose: "listen" }]),
      text: "\"{name}, 무슨 고민있어?\"",
      hint: "다음을 눌러 오늘 마음에 걸리는 이야기를 골라 볼래?",
      next: "worry-choice",
      onSkip: "outro",
    }),
    "worry-choice": Object.freeze({
      id: "worry-choice",
      type: "choice",
      badge: "오두막 이야기 · 고민 고르기",
      speaker: "포근이",
      characterId: "pogeun",
      cast: Object.freeze([{ characterId: "pogeun", pose: "listen" }]),
      text: "지금 마음에 가까운 이야기를 골라 줘.",
      hint: "선택지를 고르거나 건너뛰기로 오두막으로 돌아갈 수 있어.",
      choices: Object.freeze([
        Object.freeze({
          id: "A",
          axisId: "career",
          label: "지금 하는 게 내 길이 맞는지 모르겠어, 소질 없는 거 같아... 잘할 수 있을까?",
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
      speaker: "토닥이",
      characterId: "todak",
      cast: Object.freeze([{ characterId: "todak", pose: "cheer" }]),
      text: "\"{name}! 기 죽지마!\n연습하면 다 돼 진짜아\"",
      hint: "다음으로 넘어가거나 건너뛰기를 누를 수 있어.",
      next: "a-encourage-2",
      onSkip: "outro",
    }),
    "a-encourage-2": Object.freeze({
      id: "a-encourage-2",
      type: "dialogue",
      badge: "오두막 이야기 · 응원",
      speaker: "반짝이",
      characterId: "banjjak",
      cast: Object.freeze([{ characterId: "banjjak", pose: "fist" }]),
      text: "\"조금만 더 해보자!\n내가 응원할게\"",
      hint: "다음을 누르면 마무리 인사로 이어져.",
      next: "outro",
      onSkip: "S02",
    }),
    outro: Object.freeze({
      id: "outro",
      type: "ending",
      badge: "오두막 이야기 · 마무리",
      speaker: "반짝이 · 포근이 · 토닥이",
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
