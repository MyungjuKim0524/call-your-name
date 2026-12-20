/**
 * V2 루틴 콘텐츠 데이터 — D-024 1차 확정 + D-026 화면 검토 반영본 (2026-12-21).
 *
 * - 기준 문서: docs/design/SCENARIO.md, docs/design/CHARACTERS.md §3·§3.1, docs/DECISIONS.md D-026
 * - 캐릭터 이름: 별둥(banjjak) · 버몽(pogeun) · 잎콩(todak)
 * - 말투: 조언/교훈보다 공감을 먼저 두는 자연스러운 친구 반말(중간 톤).
 *   따뜻한 기본 이모지 소수(💛, ☕, 🌿, ✨, 💌, 🐾, 🌙)만 꼭 필요한 자리에 사용한다.
 * - 위기 문장(E02)과 S09 연락처 목록에는 이모지를 사용하지 않는다.
 */

const META = Object.freeze({
  schemaVersion: "v2-routine-content.1",
  contentStatus: "v2-confirmed-2",
  isTemporary: false,
  note: "2026-12-21 D-024 + D-026 반영본 (중간 톤·따뜻한 소수 이모지·부적절 선택지 교체·잎콩 배웅)",
});

const SPEAKER_BY_ID = Object.freeze({
  banjjak: "별둥",
  pogeun: "버몽",
  todak: "잎콩",
});

function makeScene({ sceneId, axisId, title, emotionIds, lines, emotionNode }) {
  const nodes = {};
  lines.forEach((line, index) => {
    const id = `line-${index + 1}`;
    const next = index < lines.length - 1 ? `line-${index + 2}` : "emotion-choice";
    nodes[id] = Object.freeze({
      id,
      type: "dialogue",
      badge: `이야기 · ${title}`,
      speaker: SPEAKER_BY_ID[line.characterId],
      characterId: line.characterId,
      cast: Object.freeze([{ characterId: line.characterId, pose: line.pose }]),
      text: line.text,
      hint: "다음을 눌러 이야기를 이어 가거나 건너뛸 수 있어.",
      next,
      onSkip: "emotion-choice",
    });
  });

  nodes["emotion-choice"] = Object.freeze({
    id: "emotion-choice",
    type: "choice",
    choiceRole: "emotion",
    badge: `이야기 · ${title}`,
    speaker: SPEAKER_BY_ID[emotionNode.characterId],
    characterId: emotionNode.characterId,
    cast: Object.freeze([{ characterId: emotionNode.characterId, pose: emotionNode.pose }]),
    text: emotionNode.prompt,
    hint: "가까운 마음을 하나 고르거나 건너뛰기로 다음 단계에 갈 수 있어.",
    choices: Object.freeze(
      emotionNode.choices.map((c) =>
        Object.freeze({
          id: `pick-${c.emotionId}`,
          emotionId: c.emotionId,
          label: c.label,
          next: "S05",
        })
      )
    ),
    onSkip: "S05",
  });

  return Object.freeze({
    sceneId,
    scenarioId: sceneId,
    axisId,
    emotionIds: Object.freeze(emotionIds),
    entryNodeId: "line-1",
    nodes: Object.freeze(nodes),
  });
}

export const ROUTINE_CONTENT = Object.freeze({
  meta: META,

  greetings: Object.freeze({
    normal: Object.freeze([
      Object.freeze({ id: "greet.normal.1", characterId: "banjjak", pose: "greet", text: "{name}, 오늘도 오두막에 들러 줘서 반가워." }),
      Object.freeze({ id: "greet.normal.2", characterId: "banjjak", pose: "greet", text: "왔구나, {name}! 오늘 하루 어땠어?" }),
    ]),
    night: Object.freeze({
      id: "greet.night",
      characterId: "pogeun",
      pose: "comfort",
      text: "{name}, 늦은 밤까지 애썼어... 잠깐 기대고 쉬어 🌙",
    }),
    gap: Object.freeze([
      Object.freeze({ id: "greet.gap.1", characterId: "banjjak", pose: "greet", text: "{name}, 다시 와 줘서 정말 반가워. 오두막 문은 늘 열려 있어." }),
      Object.freeze({ id: "greet.gap.2", characterId: "banjjak", pose: "smile", text: "오랜만이야, {name}! 그냥 잠깐 들른 것도 좋아." }),
    ]),
    s02Welcome: "오늘 하루 어땠어? 편하게 들러 줘.",
  }),

  axes: Object.freeze([
    Object.freeze({
      axisId: "career",
      label: "진로",
      situationIds: Object.freeze(["scene.career.myPath", "scene.career.leftBehind"]),
    }),
    Object.freeze({
      axisId: "work-money",
      label: "일·돈",
      situationIds: Object.freeze(["scene.work.uncertain", "scene.work.rejection"]),
    }),
    Object.freeze({
      axisId: "talk",
      label: "털어놓을 곳",
      situationIds: Object.freeze(["scene.talk.alone", "scene.talk.quietHome"]),
    }),
    Object.freeze({
      axisId: "self",
      label: "나 자신",
      situationIds: Object.freeze(["scene.self.mistake", "scene.self.outOfPlace"]),
    }),
    Object.freeze({
      axisId: "exhausted",
      label: "지침",
      situationIds: Object.freeze(["scene.exhausted.tears", "scene.exhausted.noRest"]),
    }),
    Object.freeze({
      axisId: "ahead",
      label: "앞두고 있어",
      situationIds: Object.freeze(["scene.ahead.interview", "scene.ahead.firstTime"]),
    }),
  ]),

  situations: Object.freeze({
    "scene.career.myPath": Object.freeze({
      situationId: "scene.career.myPath",
      axisId: "career",
      label: "요즘 내가 고른 방향이 맞는지 자꾸 흔들려",
      sceneId: "scene.career.myPath",
      stepIds: Object.freeze(["step.writeOne", "step.water"]),
    }),
    "scene.career.leftBehind": Object.freeze({
      situationId: "scene.career.leftBehind",
      axisId: "career",
      label: "다들 자리 잡는데 나만 멈춘 것 같아",
      sceneId: "scene.career.leftBehind",
      stepIds: Object.freeze(["step.mutePhone", "step.stretch"]),
    }),
    "scene.work.uncertain": Object.freeze({
      situationId: "scene.work.uncertain",
      axisId: "work-money",
      label: "결과가 보이지 않는 준비가 길어져서 막막해",
      sceneId: "scene.work.uncertain",
      stepIds: Object.freeze(["step.notePrompt", "step.deepBreath3"]),
    }),
    "scene.work.rejection": Object.freeze({
      situationId: "scene.work.rejection",
      axisId: "work-money",
      label: "오늘 또 불합격 연락을 받았어",
      sceneId: "scene.work.rejection",
      stepIds: Object.freeze(["step.justRest", "step.washFace"]),
    }),
    "scene.talk.alone": Object.freeze({
      situationId: "scene.talk.alone",
      axisId: "talk",
      label: "힘든 걸 편하게 말할 사람이 없어",
      sceneId: "scene.talk.alone",
      stepIds: Object.freeze(["step.warmDrink", "step.water"]),
    }),
    "scene.talk.quietHome": Object.freeze({
      situationId: "scene.talk.quietHome",
      axisId: "talk",
      label: "집에 오면 너무 조용해서 공허해",
      sceneId: "scene.talk.quietHome",
      stepIds: Object.freeze(["step.window", "step.oneLineMsg"]),
    }),
    "scene.self.mistake": Object.freeze({
      situationId: "scene.self.mistake",
      axisId: "self",
      label: "오늘 또 실수했어, 내가 너무 싫다",
      sceneId: "scene.self.mistake",
      stepIds: Object.freeze(["step.writeOne", "step.washFace"]),
    }),
    "scene.self.outOfPlace": Object.freeze({
      situationId: "scene.self.outOfPlace",
      axisId: "self",
      label: "새로운 사람들 사이에서 내가 이상해 보여",
      sceneId: "scene.self.outOfPlace",
      stepIds: Object.freeze(["step.window", "step.stretch"]),
    }),
    "scene.exhausted.tears": Object.freeze({
      situationId: "scene.exhausted.tears",
      axisId: "exhausted",
      label: "별일 없는데도 갑자기 마음이 왈칵 무너져",
      sceneId: "scene.exhausted.tears",
      stepIds: Object.freeze(["step.justRest", "step.water"]),
    }),
    "scene.exhausted.noRest": Object.freeze({
      situationId: "scene.exhausted.noRest",
      axisId: "exhausted",
      label: "쉬어도 쉰 것 같지 않아",
      sceneId: "scene.exhausted.noRest",
      stepIds: Object.freeze(["step.mutePhone", "step.deepBreath3"]),
    }),
    "scene.ahead.interview": Object.freeze({
      situationId: "scene.ahead.interview",
      axisId: "ahead",
      label: "내일 면접이나 중요한 일이 있어 떨려",
      sceneId: "scene.ahead.interview",
      stepIds: Object.freeze(["step.bagReady", "step.deepBreath3"]),
    }),
    "scene.ahead.firstTime": Object.freeze({
      situationId: "scene.ahead.firstTime",
      axisId: "ahead",
      label: "처음 해 보는 일을 앞두고 걱정돼",
      sceneId: "scene.ahead.firstTime",
      stepIds: Object.freeze(["step.bagReady", "step.writeOne"]),
    }),
  }),

  specialChoices: Object.freeze([
    Object.freeze({
      id: "hard-to-say",
      kind: "quick-30s",
      label: "오늘은 말하기 어려워",
      target: "S07",
    }),
    Object.freeze({
      id: "relief-only",
      kind: "relief",
      label: "그냥 쉬러 왔어",
      target: "S05",
    }),
    Object.freeze({
      id: "crisis-support",
      kind: "crisis",
      // QA21 승인 예외 E02 (S03 1단계 문장, A13, 사용자 승인 2026-12-21, D-024)
      label: "요즘 사라지고 싶다는 생각이 들어",
      target: "S09",
    }),
  ]),

  reliefs: Object.freeze({
    breathe: Object.freeze({
      reliefId: "breathe",
      label: "같이 숨 쉬기",
      companionCharacterId: "banjjak",
      companionPose: "cheer",
      description: "별둥이랑 천천히 들숨·날숨을 맞춰 보면서 잠깐 속도를 늦춰 볼까? 🌿",
    }),
    pet: Object.freeze({
      reliefId: "pet",
      label: "쓰다듬기·따뜻한 차",
      companionCharacterId: "pogeun",
      companionPose: "comfort",
      description: "버몽이가 담요랑 따뜻한 차를 곁에 둘게... 잠시 기대어 쉬어 가 ☕",
    }),
    burn: Object.freeze({
      reliefId: "burn",
      label: "벽난로에 걱정 태우기",
      companionCharacterId: "todak",
      companionPose: "smile",
      description: "잎콩이랑 작은 걱정을 쪽지에 적어 벽난로에 내려놓는 기분으로 비워 보자.",
    }),
  }),

  emotions: Object.freeze({
    "emo.makmak": Object.freeze({ emotionId: "emo.makmak", label: "막막해", shortLabel: "막막한 마음", weight: "normal", recommendedReliefId: "breathe" }),
    "emo.jogup": Object.freeze({ emotionId: "emo.jogup", label: "조급해", shortLabel: "조급한 마음", weight: "normal", recommendedReliefId: "breathe" }),
    "emo.noConf": Object.freeze({ emotionId: "emo.noConf", label: "자신 없어", shortLabel: "자신 없는 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.wichuk": Object.freeze({ emotionId: "emo.wichuk", label: "위축돼", shortLabel: "위축된 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.chojo": Object.freeze({ emotionId: "emo.chojo", label: "초조해", shortLabel: "초조한 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.duryeo": Object.freeze({ emotionId: "emo.duryeo", label: "두려워", shortLabel: "두려운 마음", weight: "heavy", recommendedReliefId: "breathe" }),
    "emo.dabdab": Object.freeze({ emotionId: "emo.dabdab", label: "답답해", shortLabel: "답답한 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.dabdab.breathe": Object.freeze({ emotionId: "emo.dabdab.breathe", label: "답답해", shortLabel: "답답한 마음", weight: "normal", recommendedReliefId: "breathe" }),
    "emo.heotal": Object.freeze({ emotionId: "emo.heotal", label: "허탈해", shortLabel: "허탈한 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.bukkeu": Object.freeze({ emotionId: "emo.bukkeu", label: "부끄러워", shortLabel: "부끄러운 마음", weight: "heavy", recommendedReliefId: "burn" }),
    "emo.hwana": Object.freeze({ emotionId: "emo.hwana", label: "화나", shortLabel: "화난 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.eogul": Object.freeze({ emotionId: "emo.eogul", label: "억울해", shortLabel: "억울한 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.oero": Object.freeze({ emotionId: "emo.oero", label: "외로워", shortLabel: "외로운 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.gongheo": Object.freeze({ emotionId: "emo.gongheo", label: "공허해", shortLabel: "공허한 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.seoreo": Object.freeze({ emotionId: "emo.seoreo", label: "서러워", shortLabel: "서러운 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.mugiryeok": Object.freeze({ emotionId: "emo.mugiryeok", label: "무기력해", shortLabel: "무기력한 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.jachaek": Object.freeze({ emotionId: "emo.jachaek", label: "자책돼", shortLabel: "자책되는 마음", weight: "heavy", recommendedReliefId: "burn" }),
    "emo.changpi": Object.freeze({ emotionId: "emo.changpi", label: "창피해", shortLabel: "창피한 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.minmang": Object.freeze({ emotionId: "emo.minmang", label: "민망해", shortLabel: "민망한 마음", weight: "normal", recommendedReliefId: "burn" }),
    "emo.bulan": Object.freeze({ emotionId: "emo.bulan", label: "불안해", shortLabel: "불안한 마음", weight: "normal", recommendedReliefId: "breathe" }),
    "emo.jichyeo": Object.freeze({ emotionId: "emo.jichyeo", label: "지쳐", shortLabel: "지친 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.beogeowo": Object.freeze({ emotionId: "emo.beogeowo", label: "버거워", shortLabel: "버거운 마음", weight: "heavy", recommendedReliefId: "pet" }),
    "emo.tteolryeo": Object.freeze({ emotionId: "emo.tteolryeo", label: "떨려", shortLabel: "떨리는 마음", weight: "light", recommendedReliefId: "breathe" }),
    "emo.ginjang": Object.freeze({ emotionId: "emo.ginjang", label: "긴장돼", shortLabel: "긴장된 마음", weight: "normal", recommendedReliefId: "breathe" }),
    "emo.jomajoma": Object.freeze({ emotionId: "emo.jomajoma", label: "조마조마해", shortLabel: "조마조마한 마음", weight: "normal", recommendedReliefId: "breathe" }),
  }),

  steps: Object.freeze({
    "step.water": Object.freeze({ stepId: "step.water", label: "물 한 컵 천천히 마셔 보기" }),
    "step.stretch": Object.freeze({ stepId: "step.stretch", label: "어깨만 두 번 으쓱했다 내려놓기" }),
    "step.window": Object.freeze({ stepId: "step.window", label: "창문 조금 열고 바깥 공기 한 번 맡기" }),
    "step.writeOne": Object.freeze({ stepId: "step.writeOne", label: "오늘 마음에 남은 한 문장만 메모에 적고 닫기" }),
    "step.washFace": Object.freeze({ stepId: "step.washFace", label: "따뜻한 물로 손이나 얼굴 가볍게 씻기" }),
    "step.mutePhone": Object.freeze({ stepId: "step.mutePhone", label: "10분만 알림을 내려두고 눈을 쉬게 두기" }),
    "step.warmDrink": Object.freeze({ stepId: "step.warmDrink", label: "따뜻한 음료 한 잔 천천히 챙겨 두기" }),
    "step.oneLineMsg": Object.freeze({ stepId: "step.oneLineMsg", label: "편한 사람 한 명에게 안부 한 줄만 생각해 두기" }),
    "step.bagReady": Object.freeze({ stepId: "step.bagReady", label: "내일 들고 갈 것 한 가지만 챙겨 두기" }),
    "step.deepBreath3": Object.freeze({ stepId: "step.deepBreath3", label: "들숨보다 날숨을 조금 길게 세 번만 쉬어 보기" }),
    "step.justRest": Object.freeze({ stepId: "step.justRest", label: "오늘은 아무것도 더 안 하고 그대로 쉬기" }),
    "step.notePrompt": Object.freeze({ stepId: "step.notePrompt", label: "오늘 하루 중 버텼던 작은 일 하나만 떠올려 보기" }),
  }),

  scenes: Object.freeze({
    "scene.career.myPath": makeScene({
      sceneId: "scene.career.myPath",
      axisId: "career",
      title: "진로",
      emotionIds: ["emo.makmak", "emo.jogup", "emo.noConf"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 요즘 마음이 많이 흔들리고 있었구나..." },
        { characterId: "pogeun", pose: "comfort", text: "잘 가고 있는 건지 모르겠을 땐 정말 답답하지. 지금 당장 답 안 찾아도 돼." },
        { characterId: "banjjak", pose: "cheer", text: "그만큼 진심으로 고민하면서 여기까지 왔다는 거, 우리가 잘 알고 있어!" },
        { characterId: "banjjak", pose: "wave", text: "서두르지 않아도 괜찮아. 난 언제든 네 편에서 같이 응원할게." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.makmak", label: "막막해" },
          { emotionId: "emo.jogup", label: "조급해" },
          { emotionId: "emo.noConf", label: "자신 없어" },
        ],
      },
    }),

    "scene.career.leftBehind": makeScene({
      sceneId: "scene.career.leftBehind",
      axisId: "career",
      title: "진로",
      emotionIds: ["emo.jogup", "emo.wichuk", "emo.chojo"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 주변 소식이 자꾸 눈에 들어오면 마음이 확 초조해지지..." },
        { characterId: "pogeun", pose: "comfort", text: "나만 멈춘 기분이 드는 날엔 숨 쉬는 것도 괜히 조급해지잖아." },
        { characterId: "todak", pose: "smile", text: "오늘은 남들 속도 잠깐 꺼 두고, 네 마음이 어떤지 먼저 들어 주자." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.jogup", label: "조급해" },
          { emotionId: "emo.wichuk", label: "위축돼" },
          { emotionId: "emo.chojo", label: "초조해" },
        ],
      },
    }),

    "scene.work.uncertain": makeScene({
      sceneId: "scene.work.uncertain",
      axisId: "work-money",
      title: "일·돈",
      emotionIds: ["emo.duryeo", "emo.wichuk", "emo.dabdab"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 열심히 준비했는데도 앞이 안 보이면 정말 지치지..." },
        { characterId: "pogeun", pose: "comfort", text: "언제 끝날지 모르는 기다림이 제일 힘든 거잖아. 많이 애썼어." },
        { characterId: "todak", pose: "smile", text: "흔들리면서도 오늘 여기 문 열어 준 것만으로도 충분해!" },
        { characterId: "todak", pose: "cheer", text: "불안한 시간 혼자 다 안고 있지 말고, 여기서 잠깐 기대고 가." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.duryeo", label: "두려워" },
          { emotionId: "emo.wichuk", label: "위축돼" },
          { emotionId: "emo.dabdab", label: "답답해" },
        ],
      },
    }),

    "scene.work.rejection": makeScene({
      sceneId: "scene.work.rejection",
      axisId: "work-money",
      title: "일·돈",
      emotionIds: ["emo.heotal", "emo.bukkeu", "emo.hwana", "emo.eogul"],
      lines: [
        { characterId: "pogeun", pose: "comfort", text: "{name}, 그 연락 보는 순간 진짜 기운이 쑥 빠졌겠다..." },
        { characterId: "pogeun", pose: "comfort", text: "마음 졸이며 기다린 시간까지 다 지워지는 건 아니야." },
        { characterId: "todak", pose: "listen", text: "오늘은 속상한 마음 억지로 추스르지 말고, 그냥 우리 옆에 기대 있어 ☕" },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그 연락을 봤을 때 어떤 마음이 제일 컸어?",
        choices: [
          { emotionId: "emo.heotal", label: "허탈해" },
          { emotionId: "emo.bukkeu", label: "부끄러워" },
          { emotionId: "emo.hwana", label: "화나" },
          { emotionId: "emo.eogul", label: "억울해" },
        ],
      },
    }),

    "scene.talk.alone": makeScene({
      sceneId: "scene.talk.alone",
      axisId: "talk",
      title: "털어놓을 곳",
      emotionIds: ["emo.oero", "emo.gongheo", "emo.seoreo"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 혼자 삼킨 말이 꽤 많았구나..." },
        { characterId: "pogeun", pose: "comfort", text: "꺼내려다 말고 다시 집어넣은 날도 분명 있었겠지. 많이 외로웠겠다." },
        { characterId: "pogeun", pose: "smile", text: "잘 말하지 못해도 돼. 네가 고른 한 줄, 난 진심으로 들어 줄게." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.oero", label: "외로워" },
          { emotionId: "emo.gongheo", label: "공허해" },
          { emotionId: "emo.seoreo", label: "서러워" },
        ],
      },
    }),

    "scene.talk.quietHome": makeScene({
      sceneId: "scene.talk.quietHome",
      axisId: "talk",
      title: "털어놓을 곳",
      emotionIds: ["emo.gongheo", "emo.oero", "emo.mugiryeok"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 문 닫고 나면 그 조용함이 확 크게 들릴 때가 있지..." },
        { characterId: "pogeun", pose: "comfort", text: "조용한 방에 혼자 앉아 있으면 마음이 더 가라앉잖아." },
        { characterId: "pogeun", pose: "smile", text: "그럴 땐 불 켜진 오두막에 잠깐 들러! 우리 여기 있을게." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.gongheo", label: "공허해" },
          { emotionId: "emo.oero", label: "외로워" },
          { emotionId: "emo.mugiryeok", label: "무기력해" },
        ],
      },
    }),

    "scene.self.mistake": makeScene({
      sceneId: "scene.self.mistake",
      axisId: "self",
      title: "나 자신",
      emotionIds: ["emo.jachaek", "emo.changpi", "emo.dabdab"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 아까 그 장면이 머릿속에서 자꾸 맴돌지..." },
        { characterId: "pogeun", pose: "comfort", text: "내 마음이 제일 나를 크게 혼낼 때가 참 아프잖아. 그만큼 잘하고 싶었던 건데." },
        { characterId: "todak", pose: "smile", text: "오늘 실수 하나 했다고 네가 싫어할 사람이 되는 건 아니야. 오늘은 조금만 덜 혼내 주자." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.jachaek", label: "자책돼" },
          { emotionId: "emo.changpi", label: "창피해" },
          { emotionId: "emo.dabdab", label: "답답해" },
        ],
      },
    }),

    "scene.self.outOfPlace": makeScene({
      sceneId: "scene.self.outOfPlace",
      axisId: "self",
      title: "나 자신",
      emotionIds: ["emo.minmang", "emo.bulan", "emo.wichuk"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 낯선 자리에서 표정 하나, 말투 하나까지 신경 쓰였겠다..." },
        { characterId: "pogeun", pose: "comfort", text: "돌아와서도 아까 그 말 괜찮았나 곱씹게 되면 진짜 기가 빨리지." },
        { characterId: "todak", pose: "smile", text: "어색한 자리에서 버틴 것만으로도 많이 애썼어. 여기선 편하게 있어도 돼!" },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.minmang", label: "민망해" },
          { emotionId: "emo.bulan", label: "불안해" },
          { emotionId: "emo.wichuk", label: "위축돼" },
        ],
      },
    }),

    "scene.exhausted.tears": makeScene({
      sceneId: "scene.exhausted.tears",
      axisId: "exhausted",
      title: "지침",
      emotionIds: ["emo.seoreo", "emo.jichyeo", "emo.beogeowo"],
      lines: [
        { characterId: "pogeun", pose: "comfort", text: "{name}, 오늘은 억지로 기운 안 내도, 웃지 않아도 괜찮아..." },
        { characterId: "pogeun", pose: "comfort", text: "딱 집어 말할 이유가 없어도 그만큼 오래 버텨 왔다는 거니까." },
        { characterId: "pogeun", pose: "listen", text: "여기 앉아서 따뜻한 차 한 모금 마시는 기분으로 잠깐 쉬어 가 ☕" },
        { characterId: "pogeun", pose: "smile", text: "괜찮아질 거라고 서둘러 말 안 할게. 그냥 오늘 밤은 네 곁에 조용히 있을게." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.seoreo", label: "서러워" },
          { emotionId: "emo.jichyeo", label: "지쳐" },
          { emotionId: "emo.beogeowo", label: "버거워" },
        ],
      },
    }),

    "scene.exhausted.noRest": makeScene({
      sceneId: "scene.exhausted.noRest",
      axisId: "exhausted",
      title: "지침",
      emotionIds: ["emo.jichyeo", "emo.mugiryeok", "emo.dabdab.breathe"],
      lines: [
        { characterId: "pogeun", pose: "listen", text: "{name}, 누워 있어도 머릿속이 계속 돌아가는 날이구나..." },
        { characterId: "pogeun", pose: "comfort", text: "쉬면서도 마음이 편치 않으면 진짜 몸이 풀릴 틈이 없지." },
        { characterId: "pogeun", pose: "sleepy", text: "지금 잠깐만큼은 아무것도 안 해도 돼. 그냥 구름에 기대 있어." },
      ],
      emotionNode: {
        characterId: "pogeun",
        pose: "listen",
        prompt: "그때 네 마음은 어떤 쪽에 더 가까웠어?",
        choices: [
          { emotionId: "emo.jichyeo", label: "지쳐" },
          { emotionId: "emo.mugiryeok", label: "무기력해" },
          { emotionId: "emo.dabdab.breathe", label: "답답해" },
        ],
      },
    }),

    "scene.ahead.interview": makeScene({
      sceneId: "scene.ahead.interview",
      axisId: "ahead",
      title: "앞두고 있어",
      emotionIds: ["emo.tteolryeo", "emo.ginjang", "emo.jomajoma"],
      lines: [
        { characterId: "banjjak", pose: "listen", text: "{name}, 잘 해내고 싶으니까 마음이 더 떨리는 거지!" },
        { characterId: "banjjak", pose: "smile", text: "완벽하지 않아도 괜찮아. 오늘까지 준비한 네가 그대로 전해지면 충분해." },
        { characterId: "banjjak", pose: "cheer", text: "끝나고 오면 우리가 여기에서 이야기 신나게 들어 줄게, 잘 다녀와 ✨" },
      ],
      emotionNode: {
        characterId: "banjjak",
        pose: "listen",
        prompt: "지금 네 마음을 가장 닮은 말은 뭐야?",
        choices: [
          { emotionId: "emo.tteolryeo", label: "떨려" },
          { emotionId: "emo.ginjang", label: "긴장돼" },
          { emotionId: "emo.jomajoma", label: "조마조마해" },
        ],
      },
    }),

    "scene.ahead.firstTime": makeScene({
      sceneId: "scene.ahead.firstTime",
      axisId: "ahead",
      title: "앞두고 있어",
      emotionIds: ["emo.bulan", "emo.tteolryeo", "emo.makmak"],
      lines: [
        { characterId: "banjjak", pose: "listen", text: "{name}, 처음 가 보는 길 앞에서는 누구나 마음이 먼저 바빠지잖아..." },
        { characterId: "banjjak", pose: "smile", text: "처음부터 매끄럽지 않아도 괜찮아! 하나씩 해 보면서 익히면 되는 거니까." },
        { characterId: "banjjak", pose: "cheer", text: "어설퍼도 괜찮고, 막히면 언제든 여기 다시 들러 줘. 우리가 응원할게!" },
      ],
      emotionNode: {
        characterId: "banjjak",
        pose: "listen",
        prompt: "지금 네 마음을 가장 닮은 말은 뭐야?",
        choices: [
          { emotionId: "emo.bulan", label: "불안해" },
          { emotionId: "emo.tteolryeo", label: "떨려" },
          { emotionId: "emo.makmak", label: "막막해" },
        ],
      },
    }),
  }),

  letterPieces: Object.freeze({
    greeting: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.open.1", characterId: "pogeun", text: "{name}, 오늘 하루를 지나 여기까지 와 줘서 정말 고마워." }),
      Object.freeze({ letterPieceId: "ltr.open.2", characterId: "pogeun", text: "{name}, 아까 네가 들려준 마음, 우리 셋이 같이 꼭꼭 담아서 편지로 적어 봤어." }),
      Object.freeze({ letterPieceId: "ltr.open.3", characterId: "pogeun", text: "{name}, 하루가 저물어 가는 이 시간에 오두막에 기대 줘서 고마워 🌙" }),
      Object.freeze({ letterPieceId: "ltr.open.4", characterId: "pogeun", text: "{name}, 바쁜 하루 중에 잠깐이라도 틈 내서 찾아와 줬구나!" }),
    ]),
    returnGreeting: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.open.gap", characterId: "pogeun", text: "{name}, 오랜만에 다시 문을 열어 줘서 정말 반가웠어! 반가운 마음 가득 담아 편지 적을게." }),
    ]),
    situationTemplates: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.sit.1", characterId: "pogeun", text: '오늘은 "{situation}"... 그 마음을 안고 하루를 버텼구나.' }),
      Object.freeze({ letterPieceId: "ltr.sit.2", characterId: "pogeun", text: '"{situation}" 때문에 마음이 꽤 많이 쓰였던 하루였지. 혼자 참느라 애썼어.' }),
      Object.freeze({ letterPieceId: "ltr.sit.3", characterId: "pogeun", text: '오늘 내내 "{situation}"라는 생각이 맴돌았을 것 같아. 그 무게, 우리가 가볍게 넘기지 않을게.' }),
    ]),
    emotionTemplates: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.emo.1", characterId: "pogeun", text: '그 순간 느낀 "{emotion}"라는 마음, 숨기지 않고 들려줘서 고마워. 그 감정 그대로여도 괜찮아.' }),
      Object.freeze({ letterPieceId: "ltr.emo.2", characterId: "pogeun", text: '"{emotion}"이라고 솔직하게 골라 준 게 참 와 닿았어. 억지로 괜찮은 척하지 않아도 돼.' }),
      Object.freeze({ letterPieceId: "ltr.emo.3", characterId: "pogeun", text: '"{emotion}" 마음... 혼자 품고 있느라 정말 고생 많았어.' }),
    ]),
    emotionNone: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.emo.none", characterId: "pogeun", text: "딱 이름으로 부르기 어려운 마음도 그대로 괜찮아. 말로 다 못해도 우리는 다 이해해." }),
    ]),
    // S06 한 걸음 단계 무게별 응원 (enc.*)
    encouragement: Object.freeze({
      heavy: Object.freeze([
        Object.freeze({ letterPieceId: "enc.heavy.1", characterId: "todak", text: "오늘은 쉬는 것도 충분히 큰 한 걸음이야. 여기까지 온 것만으로도 정말 잘했어." }),
        Object.freeze({ letterPieceId: "enc.heavy.2", characterId: "todak", text: "기운이 안 남는 날엔 아무것도 더 보태지 않아도 괜찮아..." }),
        Object.freeze({ letterPieceId: "enc.heavy.3", characterId: "todak", text: "무거운 마음 안고도 오늘 여기 들러 줬잖아. 그걸로 충분해." }),
      ]),
      normal: Object.freeze([
        Object.freeze({ letterPieceId: "enc.normal.1", characterId: "todak", text: "작은 거 하나만, 마음이 가면 해 볼까? 안 해도 전혀 괜찮아!" }),
        Object.freeze({ letterPieceId: "enc.normal.2", characterId: "todak", text: "살짝 움직여 보고 싶을 때만 골라 줘. 선택은 늘 네 몫이야." }),
        Object.freeze({ letterPieceId: "enc.normal.3", characterId: "todak", text: "거창하지 않아도 돼. 오늘 나한테 맞는 크기 하나면 충분해." }),
      ]),
      light: Object.freeze([
        Object.freeze({ letterPieceId: "enc.light.1", characterId: "todak", text: "조금 여유가 있다면, 네가 골라 두고 싶던 작은 한 걸음 가볍게 챙겨 볼래?" }),
        Object.freeze({ letterPieceId: "enc.light.2", characterId: "todak", text: "마음의 결이 조금 가볍다면, 오늘의 작은 시도를 네 속도로 꺼내 봐도 좋아!" }),
        Object.freeze({ letterPieceId: "enc.light.3", characterId: "todak", text: "작은 움직임 하나도 분명 너한테 힘이 될 거야. 네가 고르면 옆에서 응원할게 ✨" }),
      ]),
    }),
    // S07 편지 안의 충분한 공감·격려 문단 (ltr.enc.*) — "내일 보자" 인사는 배웅 화면으로 분리
    letterEncouragement: Object.freeze({
      heavy: Object.freeze([
        Object.freeze({ letterPieceId: "ltr.enc.heavy", characterId: "todak", text: "오늘 하루도 정말 쉽지 않았을 텐데, 끝까지 잘 견뎌 냈어. 당장 뭔가 해내려 애쓰지 않아도 괜찮아. 지금은 따뜻한 숨 한 번 크게 쉬면서 네 몸과 마음을 먼저 다독여 줘." }),
      ]),
      normal: Object.freeze([
        Object.freeze({ letterPieceId: "ltr.enc.normal", characterId: "todak", text: "흔들리고 고민하면서도 오늘 하루를 놓지 않고 잘 지나왔어. 완벽하지 않아도 괜찮아! 지금의 네 속도 그대로도 충분히 잘 가고 있어." }),
      ]),
      light: Object.freeze([
        Object.freeze({ letterPieceId: "ltr.enc.light", characterId: "todak", text: "오늘까지 네가 쌓아 온 시간들이 분명히 네 안에 남아 있어. 너무 잘하려고 힘주지 말고, 네가 준비한 만큼만 편하게 꺼내 와도 괜찮아!" }),
      ]),
    }),
    recordEncouragement: Object.freeze({
      visit: Object.freeze([
        Object.freeze({ letterPieceId: "enc.visitCount", characterId: "banjjak", text: "벌써 {visitCount}번째로 오두막에 와서 네 마음을 챙겨 줬어. 그 시간들이 차곡차곡 남아 있어!" }),
      ]),
      done: Object.freeze([
        Object.freeze({ letterPieceId: "enc.doneCount", characterId: "banjjak", text: "스스로 해냈다고 눌러 둔 순간이 {doneCount}번이나 있어. 천천히 네 속도로 걸어온 멋진 흔적이야 ✨" }),
      ]),
    }),
    // S07 편지 맺음 — 배웅 화면("내일 편지 배달")과 역할 분리
    closing: Object.freeze([
      Object.freeze({ letterPieceId: "ltr.close.banjjak.1", characterId: "banjjak", text: "네가 걸어온 하루, 우리가 온 마음으로 응원해. — 별둥" }),
      Object.freeze({ letterPieceId: "ltr.close.banjjak.2", characterId: "banjjak", text: "오늘도 충분히 잘 버텨 줬어. 언제든 편하게 기대 줘! — 별둥" }),
      Object.freeze({ letterPieceId: "ltr.close.pogeun.1", characterId: "pogeun", text: "따뜻한 담요 같은 편한 밤이 되길 바랄게... 푹 쉬어. — 버몽" }),
      Object.freeze({ letterPieceId: "ltr.close.pogeun.2", characterId: "pogeun", text: "오늘 했던 이야기, 여기 따뜻하게 안아 둘게. — 버몽" }),
      Object.freeze({ letterPieceId: "ltr.close.todak.1", characterId: "todak", text: "힘이 남지 않아도 괜찮아, 네 편은 늘 여기 있어. — 잎콩" }),
      Object.freeze({ letterPieceId: "ltr.close.todak.2", characterId: "todak", text: "오늘 버텨 준 시간, 내가 잊지 않고 기억할게. — 잎콩" }),
    ]),
    quick30s: Object.freeze([
      Object.freeze({ letterPieceId: "short.1", characterId: "pogeun", text: "{name}, 말하기 어려운 날에도 그냥 문을 열어 줘서 정말 고마워..." }),
      Object.freeze({ letterPieceId: "short.2", characterId: "pogeun", text: "설명하지 않아도 전혀 괜찮아. 오늘은 여기 잠깐 앉았다 가는 것만으로도 충분해." }),
      Object.freeze({ letterPieceId: "short.3", characterId: "pogeun", text: "마음이 준비되는 날, 그때 편하게 이야기해 줘. 우리는 여기 있을게." }),
    ]),
    nextDayReplyNotices: Object.freeze([
      Object.freeze({ letterPieceId: "reply.notice.1", characterId: "todak", text: "오늘 편지는 우편함에 잘 넣어 뒀어. 내일 긴 답장도 정성껏 준비할게!" }),
      Object.freeze({ letterPieceId: "reply.notice.2", characterId: "todak", text: "네가 들려준 마음, 꼭 챙겨 뒀어. 내일 열어 볼 수 있게 긴 답장 적어 둘게." }),
    ]),
    nextDayReplyBodies: Object.freeze([
      Object.freeze({ letterPieceId: "reply.body.1", characterId: "todak", text: "{name}, 어제 들려준 이야기 다시 천천히 읽어 봤어... 오지 못한 날이 있어도 이 답장은 계속 기다릴게. 오늘은 어제보다 조금 덜 무거웠으면 좋겠어 💛" }),
      Object.freeze({ letterPieceId: "reply.body.2", characterId: "todak", text: "{name}, 어제 네 마음을 솔직하게 골라 준 게 오래 기억에 남았어. 거창한 걸 해내지 않아도 괜찮아. 오늘도 네 속도로 천천히 지나가면 돼!" }),
      Object.freeze({ letterPieceId: "reply.body.3", characterId: "todak", text: "{name}, 어제 오두막에서 잠깐 쉬어 갔던 시간, 잘 챙겨 두고 있어. 오늘 하루도 필요한 만큼만 애쓰고, 힘 들면 언제든 다시 기대 줘 ☕" }),
    ]),
    // S07 배웅 화면 — 잎콩(todak) 중앙 배달 연출 (D-026)
    farewell: Object.freeze({
      withStep: Object.freeze([
        Object.freeze({ letterPieceId: "bye.step.1", characterId: "todak", text: "네가 고른 한 걸음 쪽지도 가방에 잘 챙겨 뒀어! 우리가 내일 편지도 정성스럽게 다 같이 써서 내가 배달해 줄게 💌 조금이라도 힘이 됐으면 좋겠어. 오늘 얘기 해 줘서 고마워, 사랑해 💛" }),
        Object.freeze({ letterPieceId: "bye.step.2", characterId: "todak", text: "쪽지는 다음에 확인 안 할게, 마음이 갈 때만 꺼내 봐. 내일 긴 편지는 우리가 정성스럽게 써서 내가 배달해 줄게 💌 오늘 들려줘서 정말 고마워, 사랑해 💛" }),
      ]),
      withoutStep: Object.freeze([
        Object.freeze({ letterPieceId: "bye.noStep.1", characterId: "todak", text: "우리가 내일 편지도 정성스럽게 다 같이 써서 내가 배달해 줄게 💌 조금이라도 힘이 됐으면 좋겠어. 오늘 얘기 해 줘서 고마워, 사랑해 💛" }),
      ]),
      quick30s: Object.freeze([
        Object.freeze({ letterPieceId: "bye.quick.1", characterId: "todak", text: "아무 말 못 해도 괜찮았어! 우리가 내일 편지도 정성스럽게 써서 내가 배달해 줄게 💌 오늘 와 줘서 고마워, 사랑해 💛" }),
      ]),
    }),
    doneReaction: Object.freeze({
      letterPieceId: "bye.doneReaction",
      characterId: "banjjak",
      text: "해냈다고 알려 줘서 정말 반가워! 작은 한 걸음을 직접 밟아 냈구나 ✨",
    }),
  }),
});
