# 아키텍처

## v1 현황

> 기준 파일: 루트 [`index.html`](../index.html) (총 1,905줄, 단일 파일 SPA). V2-P0-01 기준선 정리 결과.

### 실행 구조 및 외부 의존성

- 단일 HTML 파일 안에 Tailwind CSS(Play CDN), 인라인 `<style>`·`<svg>`·`<script type="module">`이 모두 포함됨.
- 외부 CDN:
  - Tailwind CSS (`https://cdn.tailwindcss.com`, L7)
  - Tone.js `14.8.49` (`https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js`, L8)
  - Google Fonts `Jua`, `Noto Sans KR` (L9)
  - `@supabase/supabase-js@2` ESM (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm`, L473)
- 인라인 `<script type="module">` 내부 함수는 `Object.assign(window, ...)`(L1451~1455)로 전역에 바인딩해 HTML 인라인 `onclick`/`onsubmit` 핸들러에서 호출함.

### 상태 및 화면 전환 (`currentStep`)

- 전역 상태 변수 (L483~486): `playerName` (`"친구"`), `currentStep` (`"1"`), `selectedRoute` (`"A"`), `soundEnabled` (`true`).
- 화면·오버레이 전환 흐름:
  - `#screen1` → `goToScreen2()` (L1154): `#screen1` 숨김, `#screen2` 표시, 상단 `#sceneBadge`를 `"CHAPTER 02 · 이름 입력"`으로 변경.
  - `#screen2` → `submitName(e)` (L1166): `#playerNameInput` 값을 `playerName`에 저장(빈 값이면 `"친구"`), `startScene3DoorIntro()` 호출.
  - `startScene3DoorIntro()` (L1180): `currentStep = "3"`, `#cabinStage`와 `#doorIntroOverlay` 표시, 6마리 캐릭터 2열 배치 후 1,150ms·2,150ms 타이머로 문 열림 및 반응 대사 출력.
  - `handleNextDialogue()` (L1326):
    - `currentStep === "5"`이면 선택지 대기 상태로 아무 동작 안 함(L1327).
    - `"3"` → `renderFSMNode("4")` (L1330~1333).
    - `"4"` → `currentStep = "5"`, `#dialogueBox` 숨기고 `#choiceContainer` 표시(L1334~1340).
    - `"13"` → `resetGame()` 호출(L1341~1344).
    - 그 외 → `SCENARIO_GRAPH[currentStep].next` 확인 후 `"13"`이면 `goToScene13Ending()`, 아니면 `renderFSMNode(currentNode.next)` (L1346~1353).
  - `selectChoice(choice)` (L1357): `selectedRoute = choice`, `{ A: "6", B: "8", C: "10" }` 매핑으로 `renderFSMNode()` 호출.
  - `goToScene13Ending()` (L1368): `currentStep = "13"`, 6인 전원 한 줄 배치, `#endingActionBar` 표시.
  - `resetGame()` (L1890): `currentStep = "1"`, `#screen1` 복귀.

### FSM 시나리오 그래프 및 렌더링 (`SCENARIO_GRAPH`, `renderFSMNode()`)

- `SCENARIO_GRAPH` (L690~764): 노드 `"4"`, `"6"`, `"7"`, `"8"`, `"9"`, `"10"`, `"11"`, `"12"`를 정의한 데이터 주도형 객체.
  - 공통 필드: `badge`, `speaker`, `icon`, `cast` (`{ id, size, opts? }` 배열), `getText(name)`, `next`.
  - 선택 필드: `hint` (노드 `"4"`), `duoLayout: true` (노드 `"9"`), `clingLayout: true` (노드 `"12"`).
- `renderFSMNode(nodeId)` (L1293~1324):
  - `SCENARIO_GRAPH[nodeId]`를 조회해 `currentStep = nodeId`로 갱신하고 `#sceneBadge` 변경 및 `#endingActionBar` 숨김.
  - `node.duoLayout`, `node.clingLayout`, 단독 배치에 따라 `#stageCharacters`에 `getCharSVG(c.id, c.opts || {})` (L864~1151) 렌더링.
  - `updateDialogue()` (L1284)로 화자·아이콘·대사·안내 문구 반영.

### 포토카드 생성기 (`PHOTOCARD_ROUTES`)

- `PHOTOCARD_ROUTES` (L1629~1657): 분기 `A`, `B`, `C`별 `worry`, `speaker`, `tagColor`, `headline(n)`, `body(n)`, `back` 배열(뒷줄 3인 ID), `front` 배열(앞줄 3인 ID) 정의.
- `downloadEndingPhotocard()` (L1732~1883):
  - `selectedRoute`에 해당하는 `PHOTOCARD_ROUTES`와 `playerName`을 사용해 오프스크린 `<canvas>`(`W = 720`, 높이는 `wrapText()` 줄 수에 따라 동적 계산)에 카드 렌더링.
  - `serializeCharSVG()` (L1462)가 페이지 공용 `<defs>`(`#crayonBrush`, `#blushPink`, `#blushPeach`)를 각 SVG 내부에 복제해 `loadCharImage()` (L1469)로 래스터화.
  - `drawCabinBackdrop()` (L1498), `drawPhotoFinish()` (L1601), `drawSpeechBubble()` (L1684)로 이미지 완성 후 `canvas.toDataURL("image/png")`를 `#photocardPreviewWrap`과 `#photocardDownloadLink`(`call_your_name_${playerName}.png`)에 연결.

### 방명록 및 데이터 영속성 (`GuestbookRepository`)

- `SUPABASE_CONFIG` (L477~480): 클라이언트 코드에 Supabase 프로젝트 URL과 `anonKey`가 직접 포함됨.
- `GuestbookRepository` (L525~686, 전역 인스턴스 `guestbookRepo` L687):
  - 초기화: `localStorage` 키 `call_your_name_guestbook_v1`에서 로컬 데이터를 읽고(없으면 `seedEntries` 6건 사용), `initCloud()`로 `createClient(config.url, config.anonKey)` 시도.
  - 조회·실시간 동기화: `loadCloudRows()` (L585)가 `guestbook` 테이블에서 `id, badge, message, created_at` 최근 30건을 조회(작성자 이름 미조회). `subscribeRealtime()` (L618)은 `public:guestbook` 채널의 `INSERT` 이벤트를 구독하며, 클라우드 실패 시 `LOCAL SAVED` 배지 표시 후 로컬 데이터로 폴백.
  - 등록·검증: `createEntry(message)` (L645)는 5초 쿨타임(`RATE_LIMIT_MS = 5000`), 길이 2~60자 제한, `ProfanityTrie` (L495~522) 금칙어 검사 후 클라우드 모드에서는 `guestbook` 테이블에 직접 `insert`, 비클라우드 모드에서는 `localStorage`에 저장.
- UI 컨트롤러 (L1400~1448): `openGuestbookModal()`, `closeGuestbookModal()`, `renderGuestbookListUI()`, `handleGuestbookSubmit()`.

### 사운드 엔진 (`Tone.js`)

- `initAndStartAudio()` (L767~833): 사용자 첫 인터랙션(`goToScreen2`, `submitName`, `toggleSound`, `playChime`) 시 `Tone.start()`로 오디오 컨텍스트 활성화.
  - 효과음: `Tone.PolySynth` (`synth`, L774).
  - BGM: `Tone.Reverb` (`decay: 2.8, wet: 0.38`, L784)에 연결된 `Tone.PluckSynth` (`guitarSynth`, L785)와 32음 배열 `Tone.Loop` (`4n` 간격, `Tone.Transport.bpm.value = 76`, L794~811).
  - 모닥불 소리: `Tone.Filter(1400, "bandpass")` + `Tone.NoiseSynth` (`fireNoiseSynth`, L813~818)를 `setTimeout` 재귀(`350 + Math.random() * 1400`ms, L820~827)로 트리거.
- `playChime(notes, duration)` (L835~844): 장면 전환·버튼 클릭 시 화음 재생.
- `toggleSound()` (L846~860): `soundEnabled` 및 `Tone.Destination.mute` 제어.

## 시스템 구성

- **버전 경계 ([D-015](DECISIONS.md)):** 운영 중인 v1(루트 `index.html`, `supabase/`)은 그대로 보존한다. V2 프론트엔드는 `frontend/` 아래에 독립 구성하며 별도 Vercel 프로젝트(Root Directory: `frontend`)로 배포한다.
- **프라이버시 경계 (AGENTS R19):** 사용자 이름, 고른 상황·감정, 편지·기록은 클라이언트(브라우저 메모리 및 기기 내 저장소)에서만 처리하며 서버로 전송하지 않는다. Phase 3에서 도입할 `backend/`(Spring Boot)는 알림 구독 및 발송만 담당한다.
- **Phase 1 범위 (V2-P1-03):** 외부 빌드 도구·프레임워크·CDN 의존성 없이 브라우저 네이티브 ES Modules와 순수 CSS, 내장 Web Audio API로 정적 실행 가능한 프론트엔드 골격과 데이터 주도 장면 엔진을 구축했다.

## 프론트엔드

> 기준 경로: `frontend/` (PRD_V2 §5.1 구조 준수, V2-P1-03 초안)

### 디렉터리 구조

| 경로 | 책임 |
| --- | --- |
| `frontend/index.html` | V2 진입점. 전역 바(소리·모션 감소·도움받을 곳 `#safety-guide-btn`), `#app-root` 마운트 영역, 서비스 성격 안내 문구, 캐릭터 공용 defs(`#crayonBrush`·`#blushPink`·`#blushPeach`, `SHARED_SVG_DEFS`와 같아야 하며 테스트가 검사) |
| `frontend/sw.js` | 서비스 워커 (`V2-P3-02`, [D-027](DECISIONS.md)): `push`·`notificationclick`·`pushsubscriptionchange` 처리. `D-025`(IndexedDB 미사용)·`D-027`(`NTF-05` 개정)에 따라 이름 없는 승인 고정 문구 목록만 표시하고 서버 `name`/`body` 필드는 무시. 클릭 시 같은 출처 `./`만 열음 |
| `frontend/assets/styles.css` | 크림·베이지·브라운 팔레트 스타일, 모바일·PC 반응형, `prefers-reduced-motion` 및 수동 모션 감소 지원 |
| `frontend/src/main.js` | 앱 부트스트랩(`bootstrapApp`), 첫 방문 판정(S01/S02 분기), 루틴(S03~S07)·우편함(S08)·도움받을 곳(S09)·전역 컨트롤(소리·모션)과 `NavigationController` 초기화. `V2-P0-15` 승인 6종(`D-025`)은 `LocalStore`에 영속화하고 `soundEnabled`는 미저장 |
| `frontend/src/core/lifecycle.js` | `ResourceScope`: 화면 단위 `setTimeout`·`setInterval`·`requestAnimationFrame`·`EventTarget` 리스너·커스텀 disposer 추적 및 일괄 해제(RTN-05), 활성 리소스 계측(`getActiveCounts`) |
| `frontend/src/core/validator.js` | `validateScenarioGraph()`: 노드 `id`·`type`(`dialogue`·`choice`·`ending`)·`next`·`onSkip`·`choices[].next` 참조 유효성, self-loop 차단, 도달 불가 노드 경고 검사 |
| `frontend/src/core/routineValidator.js` | `validateRoutineContent()` (V2-P2-01): 축↔상황 양방향 참조, 상황→장면·한 걸음, 장면 그래프·감정 3종 이상, 감정→덜어내기, 편지 조각 ID 유일성·변형 2개 이상, 특수 선택지(`quick-30s`→S07, `relief`→S05, `crisis`→S09), 임시 표기(`isTemporary: true`) 일관성 검증 |
| `frontend/src/core/routineDomain.js` | 루틴 순수 도메인 로직 (V2-P2-01): 로컬 날짜 계산(`formatLocalDate`·`addDaysToLocalDate`·`daysBetweenLocalDates`), 7일+ 공백 환영(`buildCabinGreeting`), 무게별 세기(`WEIGHT_TO_INTENSITY`), 편지·답장 예정 레코드 조합(`composeRoutineLetter`), 한 걸음 응원 선택(`selectStepEncouragement`), 안전 경로 편지 생성 차단 |
| `frontend/src/core/sceneEngine.js` | `SceneEngine`: v1 `SCENARIO_GRAPH`·`renderFSMNode` 방식 계승. 생성 시 그래프 검증, `start`/`next`/`selectChoice`(`emotionId` 기록 포함)/`skip`/`abort`/`dispose` 전이, 순수 문자열 `{name}`·`{name:받침있음/받침없음}` 치환 및 `resolveJosa()` |
| `frontend/src/core/navigation.js` | `NavigationController`: 화면 전환 시 이전 화면 cleanup 및 `ResourceScope.dispose()`를 먼저 실행해 자원 누수 방지, 직전 화면 상태 스냅샷(`getCurrentSnapshot`) 및 화면 전환 포커스 이동 |
| `frontend/src/core/state.js` | `AppState`: 기기 메모리 내 상태(이름, 이름 기억 여부, 첫 방문 완료 여부, 소리, 모션 감소, 최근 복귀 사유, `memoryRecords`·`routineVariationSeed`·`routineSessionSeq`). 이름 정규화(빈 값 → `"친구"`, 코드 포인트 기준 최대 20자) |
| `frontend/src/content/characters.js` | V2 캐릭터 3총사(`banjjak`·`pogeun`·`todak`, D-012) 메타데이터와 `createCharacterElement(doc, id, options)`(그림 + 이름·역할 카드, `role="img"`·`aria-label`), 장면 포즈 이름 → 그림 포즈 변환(`resolveCharacterPose`), 이미지 변환용 `createStandaloneCharacterSvg` |
| `frontend/src/content/characterSvg.js` | 확정 캐릭터 SVG 문자열 생성기(원본 `docs/assets/characters/characters.js`와 출력 동일, 테스트로 검사). 더한 것: `extraClass` 고정 목록 필터, 공용 defs 마크업 `SHARED_SVG_DEFS`, 단독 SVG 생성 `buildStandaloneCharacterSvg` |
| `frontend/src/content/svgDom.js` | 자체 생성 SVG 문자열 → DOM 노드 변환기(`createElementNS` + `setAttribute`만 사용, 허용 태그·속성 목록 밖과 `on*`·엔티티·짝이 안 맞는 태그는 오류) |
| `frontend/assets/characters.css` | 캐릭터 SVG 스타일: `svg-char`·`char-idle`, 부위 모션 `pup-anim-*` 키프레임, 시스템 설정과 "모션 줄임" 버튼 모두 반영하는 모션 끄기 |
| `frontend/src/content/routineContent.js` | V2-P2-03~05(`D-024`~`D-026`) 루틴 콘텐츠(`contentStatus: "v2-confirmed-2"`, `isTemporary: false`). 6축 × 12장면, 한 걸음 12개, 감정 단어·덜어내기 3종·편지/답장/배웅 조각 세트·특수 선택지 3종(공감 우선 중간 톤·따뜻한 소수 이모지, `S09`·위기 문장 이모지 미사용) |
| `frontend/src/content/sampleScenario.js` | 단위/통합 테스트용 중립 V2 픽스처 경로 1개(`V2-P2-03`에서 `v1 A` 대사 제거 완료, `V2-P0-09`) |
| `frontend/src/features/firstVisit.js` | S01 첫 방문 화면 (오프닝·이름 입력·이름 기억 선택·오두막/친구 소개·서비스 성격 안내·첫 루틴 S03 연결·건너뛰기) |
| `frontend/src/features/cabinHome.js` | S02 오두막 홈 화면 (접힘 이름 바꾸기 패널, 7일+ 공백 환영 문구, 복귀 사유 안내, 방 메뉴 3개+바 메뉴 2개, `start-routine` → S03) |
| `frontend/src/features/worryChoice.js` | S03 고민 고르기 (루틴 1단계: 고민 축·상황 문장 → S04, 30초 모드 → S07, 그냥 쉬러 왔어 → S05, 위기 선택지 → S09(crisis), 건너뛰기·중단·Escape → S02) |
| `frontend/src/features/scenePlayer.js` | S04 이야기 장면 플레이어 (Phase 1 단일 시나리오 `S04-sample` 호환 + Phase 2 루틴 콘텐츠 모드 `S04`, 감정 단어 전달, `textContent` 전용, S09 복귀 시 노드·드래프트 복원) |
| `frontend/src/features/routineRelief.js` | S05 덜어내기 (`entry: "routine"` 시 감정 추천·다른 방법 선택·건너뛰기/다음 → S06, `entry: "relief"` 시 S02로만 복귀) |
| `frontend/src/features/oneStep.js` | S06 한 걸음 (루틴 4단계: 무게별 응원·조건부 기록 근거 응원, 후보 선택, 지금 바로/생각만 해 두기/건너뛰기 → S07) |
| `frontend/src/features/letterFarewell.js` | S07 편지·배웅 (루틴 5단계 및 `quick-30s`: `오늘의 편지 1/2`(`letter`) → `2/2`(`letter-enc`) 2화면 분리, `comfort`·`smile: false` 근접 트리오 구도, `잎콩` 중앙 편지지 배달 춤·꼬리 살랑 배웅(`reducedMotion` 정지), 레코드 1회 기록·다음 날 답장 안내 → S02) |
| `frontend/src/features/safetyGuide.js` | S09 도움받을 곳 화면 (`D-024`·`D-025` 확정: `109` 전화·문자 무료·카톡/앱 `'마들랜'` 데이터 요금 발생 가능, `1577-0199` 요금 미기재, `119`, `1388` 미노출, `tel:` 링크. `origin: "crisis"` 시 `버몽` 등 3마리 동행 고정 대사·이름 치환 없음·편지/응원 미생성·S02 복귀) |
| `frontend/src/features/placeholderScreen.js` | 후속 Phase 예정 화면(S11) 연결 자리 (`오두막으로`·`Escape` 복귀) |
| `frontend/src/features/settingsScreen.js` | S10 설정 화면 (`V2-P3-02`): 알림 지원 탐지·안내, 구독 등록·변경·해지·만료 재안내, 도움받을 곳(S09) 진입, 기기 저장 기록 전체 삭제 인라인 확인 1회(알림 best-effort 해지 포함) |
| `frontend/src/features/pushSupport.js` | Web Push 환경 탐지(`ios-needs-homescreen`·`insecure-context`·`unsupported`·`denied`·`ready`), API URL 검증, IANA 시간대·Base64URL 유틸 |
| `frontend/src/features/pushClient.js` | `/api/v1/reminders` 전용 HTTP 클라이언트 (`frontend/src` 내 유일한 `fetch` 사용 모듈, 최소 페이로드 강제) |
| `frontend/src/features/mailbox.js` | S08 우편함 화면 (`V2-P2-02`·`04`, `LocalStore` 영속 연동): 최신순 편지·다음 날 답장 목록, 대기/도착/열람 글자 상태, 도착 답장 열람(멱등), `[해냈어]` 자기 보고(1회·완료율 미표시), `오두막으로`·`Escape` 복귀 |
| `frontend/src/storage/localStore.js` | `LocalStore`: `gureum_v2_` 접두사로 v1 키와 격리된 `localStorage` 래퍼 및 메모리 폴백 (`STORAGE_KEYS`: 승인 6종 `userName`, `firstVisitDone`, `letters`, `replies`, `activity`, `prefs`) |
| `frontend/src/storage/routineMemoryStore.js` | 루틴·편지·답장 저장소 및 영속 어댑터 (`V2-P2-02`·`04`, `D-025`): `evaluateReplies`(해금·무만료·시계 역행 무오류), `listLettersWithReplies`, `markReplyOpened`, `markStepDone`, `createRoutineMemoryStore`, `MAX_LETTER_REPLY_PAIRS = 200`(미열람 답장 보호), 손상 JSON 안전 복구 |
| `frontend/src/audio/audioManager.js` | `AudioManager`: 브라우저 내장 Web Audio API 기반 효과음·전역 음소거·`stopAll()`/`dispose()` 해제 |
| `frontend/tests/` | Node 내장 `node:test` 기반 단위·통합·정적 보안·QA21·QA06·QA07·QA14 테스트 (`qa21Checker.mjs`, `qa21.test.mjs`, `routineFlow.test.mjs`, `routineMemoryAndReplies.test.mjs`) 및 Playwright E2E(`routine-flow.spec.mjs`, `mailbox-replies.spec.mjs`). 수동 확인 페이지는 `tests/manual/` |

### 주요 설계 결정과 트레이드오프 (L2 검토)

| 주제 | 선택 | 검토한 대안 및 트레이드오프 |
| --- | --- | --- |
| 모듈·빌드 방식 | Vanilla JS 네이티브 ES Modules + 순수 CSS (의존성 0개) | 현상 유지(단일 HTML)는 자원 해제·테스트 분리 불가. React/Vite 도입은 D-009 결정과 충돌하며 새 의존성 승인·빌드 설정이 필요함. 네이티브 ESM은 빌드 0초·의존성 0개 대신 브라우저 구형 호환성을 포기(현대 모바일·데스크톱 브라우저 기준 수용) |
| 이름·대사 렌더링 | `document.createElement` + `textContent` 전용 (`innerHTML` 전면 금지, 정적 테스트로 강제) | v1은 L1258에서 `innerHTML`에 사용자 이름을 삽입하는 XSS 결함이 있었음. `escapeHTML` 후 `innerHTML` 조합보다 `textContent` 전용이 실수 여지가 없고 유지보수가 단순함 |
| 캐릭터 SVG 삽입(V2-P1-04) | 확정 SVG 생성기는 문자열 그대로 두고 `svgDom.js`의 작은 변환기로 `createElementNS`·`setAttribute`만 써서 DOM 노드화. 공용 defs는 `index.html`에 한 번 두고 캐릭터 SVG는 내부 `id`를 만들지 않는다 | **(a) `innerHTML`·`insertAdjacentHTML` 삽입:** 가장 간단하지만 이름·대사에 `innerHTML`을 금지한 규칙과 정적 테스트를 깨고 예외를 만들게 된다. **(b) `DOMParser`:** 브라우저 내장이라 코드가 짧지만 Node 테스트 환경에 없어 그림 변환을 단위 테스트할 수 없고 허용 목록 검사를 붙이기 어렵다. **(c) 그림을 `createElementNS` 호출 코드로 다시 작성:** 안전하지만 확정 그림 약 300줄을 옮기며 그림이 달라질 위험이 있고 이미지 변환에 쓸 문자열도 따로 필요하다. **(d) `<img src="data:…">`:** 삽입은 안전하지만 부위 모션 CSS와 "모션 줄임"이 적용되지 않는다. **선택(자체 변환기):** 문자열 생성기를 원본과 같게 두어 그림 동일성을 테스트로 보장하고, 변환기는 약 100줄이며 허용 목록으로 제한한다. 대신 SVG 문법을 전부 지원하지 않고 우리가 만드는 단순한 형태만 읽는다(새 태그·속성을 쓰면 오류로 알려 줌) |
| 대사 템플릿 형식 | 순수 문자열 `{name}` 템플릿 (v1 `getText` 함수도 호환) | 함수형만 유지하면 JSON 직렬화 및 Phase 2 금지어 자동 검사(QA21)가 번거로움. 문자열 템플릿은 데이터 검증·정적 스캔에 유리함 |
| 오디오 기반 | 브라우저 내장 Web Audio API (`AudioManager`) | v1의 Tone.js CDN은 외부 의존성이며([RIGHTS](assets/RIGHTS.md) §5, V2에서 쓰지 않음) 화면별 정리 제어가 번거로움. Web Audio API는 외부 의존성 없이 `stopAll()` 해제를 보장하며, Phase 2·4에서 환경음 요구 시 자산 권리 확인 후 확장 가능 |
| 자원 해제 구조 | 화면별 `ResourceScope` + `NavigationController` 강제 정리 | 각 화면이 수동으로 `clearTimeout`/`removeEventListener`를 호출하면 누락 위험이 큼. 중앙 스코프로 추적하면 재진입 시 타이머·리스너·rAF·오디오 잔류를 0으로 유지하고 개수를 테스트로 검증 가능 |

## Phase 2 루틴·편지·답장 데이터 형식 계약 (저장·답장 인계용, V2-P2-01)

> 아래 레코드는 `AppState.memoryRecords`에 두고 `main.js`가 변경 때마다 `LocalStore`(`localStorage`, `gureum_v2_` 접두사)로 동기화한다(`V2-P0-15` 확정, [D-025](DECISIONS.md)). 기기 저장 키는 승인 6종(`userName`(이름 기억 선택 시)·`firstVisitDone`·`letters`·`replies`·`activity`·`prefs`(`reducedMotion`)) 외에 쓰지 않으며 `soundEnabled`·고른 고민·감정 단어는 저장하지 않고 서버로 전송하지 않는다. 데이터 정책 상세는 [SECURITY](SECURITY.md#v2-기기-내-데이터-정책-v2-p0-15-부분-확정)를 따른다.

### 1. `RoutineSessionDraft` (S03 → S04 → S05 → S06 → S07 전달)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `sessionId` | `number` | 메모리 세션 순번(`routineSessionSeq`) |
| `entrySource` | `"S01" \| "S02"` | 루틴 진입 출처 |
| `createdLocalDate` | `string (YYYY-MM-DD)` | 로컬 시간대 기준 시작 날짜 |
| `variationSeed` | `number` | 조각 변형 시드(`LTR-01`) |
| `mode` | `"full" \| "quick-30s" \| "crisis"` | 일반 루틴 / 30초 모드 / 안전 경로(`crisis`는 편지 생성 차단) |
| `axisId`, `situationId`, `sceneId` | `string \| null` | S03에서 선택한 고민 축·상황·장면 참조 |
| `emotionId` | `string \| null` | S04에서 선택한 감정 단어 ID(스킵 시 `null`) |
| `emotionWeight` | `"heavy" \| "normal" \| "light" \| null` | 감정 무게(응원 세기 매핑 기준) |
| `recommendedReliefId`, `selectedReliefId` | `string \| null` | S05 추천/선택 덜어내기 ID |
| `reliefSkipped` | `boolean` | S05 건너뛰기 여부 |
| `selectedStepId` | `string \| null` | S06에서 선택한 한 걸음 후보 ID |
| `stepMode` | `"now" \| "think" \| "skipped" \| "none"` | 한 걸음 선택 방식 |

### 2. `LetterRecord` (`schemaVersion: "v2-letter-record.1"`)

```json
{
  "schemaVersion": "v2-letter-record.1",
  "letterId": "ltr-2026-12-21-1",
  "createdLocalDate": "2026-12-21",
  "mode": "full",
  "axisId": "career",
  "situationId": "scene.career.myPath",
  "emotionId": "emo.noConf",
  "emotionWeight": "heavy",
  "intensity": "permit",
  "reliefId": "pet",
  "reliefSkipped": false,
  "stepId": "step.water",
  "stepMode": "now",
  "stepLabel": "물 한 컵 천천히 마셔 보기",
  "doneAtLocalDate": null,
  "pieceIds": ["ltr.open.1", "ltr.sit.1", "ltr.emo.1", "ltr.enc.heavy", "ltr.close.banjjak.1", "bye.step.1"],
  "paragraphs": ["..."],
  "farewellText": "...",
  "replyId": "rpl-2026-12-21-1",
  "isTemporaryContent": false
}
```

- `intensity`: `heavy → "permit"`, `normal → "suggest"`, `light → "nudge"`, `quick-30s → "quick"`(`routineDomain.js` `WEIGHT_TO_INTENSITY`). 예시 값은 `composeRoutineLetter`의 실제 출력 형태이며 `paragraphs`·`farewellText`는 생략 표기했다.
- `doneAtLocalDate`: 우편함(S08) `[해냈어]` 버튼(`V2-P2-02`)을 사용자가 직접 눌렀을 때 그 로컬 날짜를 채운다. 완료율·미완료 횟수 필드는 두지 않는다(`LTR-04·07`).
- `isTemporaryContent`: 콘텐츠 `meta.isTemporary`를 그대로 옮긴 표시다. `V2-P2-03`~`05`의 확정 콘텐츠(`v2-confirmed-2`)에서는 `false`다.

### 3. `PendingReplyRecord` (`schemaVersion: "v2-reply-record.1"`)

```json
{
  "schemaVersion": "v2-reply-record.1",
  "replyId": "rpl-2026-12-21-1",
  "letterId": "ltr-2026-12-21-1",
  "createdLocalDate": "2026-12-21",
  "unlockLocalDate": "2026-12-22",
  "openedAtLocalDate": null,
  "mode": "full",
  "situationId": "scene.career.myPath",
  "emotionId": "emo.noConf",
  "previewText": "오늘 편지는 우편함에 잘 넣어 뒀어. 내일 긴 답장도 정성껏 준비할게!",
  "bodyText": "...",
  "noticePieceId": "reply.notice.1",
  "bodyPieceId": "reply.body.1",
  "characterId": "todak",
  "isTemporaryContent": false
}
```

- `unlockLocalDate`는 `addDaysToLocalDate(createdLocalDate, 1)`로 UTC 달력 기준 월말·연말·윤년 안전 계산.
- 영속화는 `routineMemoryStore.js`의 `loadRoutineRecords`·`saveRoutineRecords`·`loadPrefs`·`savePrefs`가 `LocalStore`에 연결하며(`V2-P2-04`, D-025), 메서드 계약(`evaluateReplies`, `listLettersWithReplies`, `markReplyOpened`, `markStepDone`)은 메모리 시절과 같다. `S10` 전체 삭제는 `store.clearAll()` 뒤 메모리 상태(`memoryRecords`·`reducedMotion`(OS 기본값)·`soundEnabled`(`false`))를 초기화하고 전역 바를 즉시 동기화한다.
- V2-P2-02에서 `S02`의 미열람 배지(`새 답장 N`, `.prop-badge`)와 `S08` 우편함을 연결하고 배지가 보이는 상태로 `font-size.spec.mjs` 통과를 확인했다.

### 4. `RoutineActivitySummary`

- `{ visitCount: number, doneCount: number, lastVisitLocalDate: string | null }`
- S07 배웅 완료 시 `visitCount += 1`, `lastVisitLocalDate` 갱신. 기록 근거 응원(`LTR-04`)은 `visitCount > 1` 또는 `doneCount > 0`만 사용하며 공백 일수·미완료 항목은 계산하거나 문구에 쓰지 않는다.

## 백엔드

- `V2-P3-01` Spring Boot `4.2.0` / Java `21` / Gradle `9.9.4` / PostgreSQL `17.6-alpine` / Flyway 골격과 멀티 스테이지 이미지(`api`·`worker` 공유).
- `V2-P3-02` 알림 구독 API(`ReminderController`, `PushSubscriptionService`, `PushSecretCrypto`, `ReminderInputValidator`, `RateLimitFilter`, `WebCorsConfig`, `ApiExceptionHandler`, `V2__create_push_subscriptions.sql`). OpenAPI 정본: [`docs/openapi/v2-reminders-openapi.yaml`](openapi/v2-reminders-openapi.yaml).
- `V2-P3-03` 정시 발송 엔진·다중 워커 잠금·임대 만료 복구·재시도·인덱스/부하 비교: 구현·로컬 실물 PostgreSQL 17.6·부하 비교 및 R32 1차 REVISE 수정 완료(R32 2차 독립 재검수 대기).

### V2-P3-03 정시 발송 엔진 설계·구현 (R32 1차 REVISE 수정 반영)

> 대조 기준: [PRD_V2 NTF-02·03·04·05·08~12](planning/PRD_V2.md#49-f16f18--알림), [D-013](DECISIONS.md), [V2-P0-20](DECISIONS.md#v2-p0-20-무료-docker-호스팅예약-발송-조사), [TEST_PLAN V2-P0-26](testing/TEST_PLAN.md#발송-엔진-비교-v2-p0-26), [API](API.md), [ERD](ERD.md#v3-적용-스키마-v3__create_reminder_deliveriessql-v2-p3-03).

#### 1. 컴포넌트 경계와 실행 모델

- **2단계 파이프라인 분리(선정/적재 vs 선점/발송):**
  1. **대상 선정·적재 (`ReminderEnqueueService`):** 만래(`next_due_at <= now`) 활성 구독을 배치 단위로 잠가(`FOR UPDATE SKIP LOCKED`) `reminder_deliveries`에 `PENDING`(5분 허용 오차 내) 또는 `EXPIRED`(`WINDOW_MISSED`, 5분 초과) 행을 `ON CONFLICT (subscription_id, kind, local_date) DO NOTHING`으로 삽입하고, 동일 트랜잭션 안에서 `push_subscriptions.next_due_at`·`next_due_local_date`를 다음 날 슬롯으로 전진시킨다.
  2. **선점·외부 발송·종결 (`ReminderDispatchService`):** `PENDING`(`next_attempt_at <= now`) 또는 임대 만료된 `CLAIMED`(`lease_until <= now`) 행을 짧은 트랜잭션으로 선점(`FOR UPDATE SKIP LOCKED`, `lease_token` 발급) 후 커밋한다. **DB 트랜잭션 밖**에서 `PushSecretCrypto`로 복호화하고, 송출 직전 `markDispatchStarted` 짧은 트랜잭션에서 `dispatch_started_at` 기록과 동시에 **`lease_until = now + leaseDuration`을 원자적으로 연장**해 배치 후반 항목도 전체 임대 불변식을 유지하며(반환된 `leaseUntil`을 `finalizeDelivery` 재시도 창에도 전달), `PushTransport`(JDK 21 `java.net.http.HttpClient`, 신규 의존성 0)로 최소 페이로드(`{"messageCode":"daily.gentle.1"}`)만 전송한 뒤 펜싱 조건(`WHERE id = :id AND status = 'CLAIMED' AND lease_token = :leaseToken`)으로 결과를 반영한다. `dispatchBatch` 루프는 항목별 `try/catch`로 단건 예외를 격리해(`event=delivery_item_error`) 배치 내 정상 건을 끝까지 처리한다. 복호화 실패 시 `dispatch_started_at=NULL`·`attempts` 미증가·`ambiguousCount` 미증가를 유지한 채 `now + maxBackoff <= scheduled_at + retryMaxWindow`이면 `PENDING`(`next_attempt_at=now+maxBackoff`, `failure_reason=NULL`)으로 지연 복귀하고 초과 시 `FAILED`(`RETRY_EXHAUSTED`)로 종결한다(`event=delivery_decrypt_failed`).
- **워커 식별자:** `DISPATCH_WORKER_ID` 미설정 시 컨테이너 `HOSTNAME`에서 `worker-<HOSTNAME>`(최대 64자)을 생성해 `--scale worker=2` 복제본을 로그·`claimed_by`에서 구분한다(명시 값 설정 시 그대로 사용, `HOSTNAME` 부재 시 `worker-local`).
- **실행 모드 결합 금지:** `ReminderDispatchEngine`은 메모리 상태를 갖지 않고 DB만으로 조율한다. 로컬 `worker` 모드(`WorkerLifecycleRunner` 폴링 루프, 다중 컨테이너/스레드 확장)와 `V2-P3-04` 외부 파일럿(Cloudflare Cron의 인증된 1회 실행 트리거)이 동일한 엔진 서비스를 재사용한다. 단, HTTP 트리거 엔드포인트 노출·인증은 `V2-P3-04` 범위이며 `V2-P3-03`에서 공개 경로를 추가하지 않는다. **(2026-12-23 `V2-P3-04` G1, [D-028](DECISIONS.md)):** `InternalDispatchController` `POST /internal/dispatch/run`(기본 비활성 404, Bearer 토큰 상수 시간 비교, 인스턴스 단위 409 단일 실행, 배치가 가득 찬 동안 최대 20초 반복, CORS 미매핑)으로 연결했다. 인스턴스 간 안전은 기존 `FOR UPDATE SKIP LOCKED`·임대가 보장한다.
- **신규 의존성 0원 유지:** 가짜 푸시 서버는 JDK `com.sun.net.httpserver.HttpServer`, HTTP 클라이언트는 JDK `java.net.http.HttpClient`로 구성한다. 실제 VAPID/RFC 8291 암호화 전송 구현은 `PushTransport` 교체 지점으로 분리해 `V2-P3-04`에서 연결한다. **(2026-12-23 G2, [D-028](DECISIONS.md)):** `JdkHttpPushTransport`가 VAPID 키 설정 시 `WebPushCrypto`(RFC 8291 `aes128gcm`, 단일 레코드 `rs=4096`)·`VapidSigner`(RFC 8292 ES256, `aud`=엔드포인트 origin, `exp` 12시간)로 전송한다. 키가 없으면 `PUSH_ALLOW_INSECURE_ENDPOINT=true` 로컬 가짜 서버에만 평문, 그 외에는 네트워크 전 `PERMANENT_4XX`(`last_http_status` NULL, 로그 `reason=PUSH_NOT_CONFIGURED`/`PAYLOAD_ENCRYPTION_FAILED`). 신규 의존성 0 유지.

#### 2. 시간대·일자 경계 및 5분 허용 오차 규칙 (`NTF-02`, `NTF-03`)

- **단일 시각 계산기 (`ReminderScheduleCalculator`, `java.time.ZoneId` 기반):**
  - 예약 시각 `S(d)`는 `(localDate = d, remindTime = HH:mm:00, zone = ZoneId.of(timeZone))`을 `ZonedDateTime.of(d, localTime, zone).toInstant()`로 계산한다.
  - **예약 시각 전 발송 금지 (`NTF-02`):** `now < S(d)`이면 절대 적재·발송하지 않는다(`next_due_at <= now` 조건으로 구조적 차단).
  - **5분 허용 오차 창 (`[S(d), S(d) + 5m]`):**
    - 적재 시점 기준 `S(d) <= now <= S(d) + PT5M`이면 `PENDING`(`scheduled_at = S(d)`, `next_attempt_at = now`)으로 적재한다.
    - `now > S(d) + PT5M`(서버 중단·Cron 누락 등)이면 늦은 알림으로 사용자를 깨우지 않도록 `EXPIRED`(`failure_reason = 'WINDOW_MISSED'`)로 기록하고, 다음 유효 슬롯(`S(next) > now`)으로 `next_due_at`을 전진시킨다(누락·초과 건수에 별도 집계).
    - **예약 정확도 지표 (`NTF-02`):** 최초 HTTP 시도 직전에 기록한 `first_attempted_at - scheduled_at`을 기준으로 `0 <= delay <= 5분` 여부를 판정한다. `429`/일시적 `5xx` 백오프 재시도는 `first_attempted_at` 이후에 수행되며, 재시도 마감(`retryDeadline = min(scheduled_at + retryMaxWindow, nextDaySlot - 1m)`, 기본 `retryMaxWindow = PT30M`)을 넘기면 `FAILED`(`RETRY_EXHAUSTED`)로 종료한다.
- **자정·일자 경계 처리:**
  - `next_due_at`(UTC `TIMESTAMPTZ`)과 `next_due_local_date`(구독자 로컬 `DATE`)를 함께 보관하므로, 예컨대 `Asia/Seoul` `23:58` 예약이 서버 시각 `D+1 00:01 KST`에 처리되더라도 `local_date = D`, `scheduled_at = D 23:58 KST`가 정확히 유지되어 자정 넘김 누락이 생기지 않는다.
  - 극단 오프셋(`Pacific/Honolulu` UTC-10, `Pacific/Kiritimati` UTC+14, 비정수 오프셋 `Asia/Kathmandu` UTC+05:45)에서도 각 구독의 로컬 날짜 `local_date`가 독립적으로 계산된다.
- **DST(일광 절약 시간) 전환:**
  - **봄 점프(존재하지 않는 시각, 예: `America/New_York` 2026-03-08 `02:30`):** Java `ZonedDateTime.of` 규칙에 따라 갭 길이만큼 앞당겨진 유효 시각(`03:30 EDT`)으로 결정론적 매핑하고, 그 `local_date`에 1회만 발송한다.
  - **가을 겹침(두 번 발생하는 시각, 예: `America/New_York` 2026-11-01 `01:30`):** `ZonedDateTime.of`는 앞선 오프셋(`01:30 EDT`)을 선택한다. 1시간 뒤 `01:30 EST`가 다시 와도 `next_due_local_date`가 이미 `D+1`로 전진했고 DB `UNIQUE (subscription_id, kind, local_date)`가 있으므로 **중복 발송 0건**이 보장된다.
- **등록(`POST`)·변경(`PATCH`) 직후 과거 시각 소급 방지:**
  - 최초 등록·재등록·시각/시간대 변경 시 `next_due_at`은 **`S(d) >= now`인 가장 이른 슬롯**으로 계산한다(예: `21:02`에 `21:00`으로 저장하면 오늘 `21:00`을 소급 발송하지 않고 `D+1 21:00` 예약).
  - 단, `PATCH`/`POST` 시점에 해당 `local_date`에 이미 `reminder_deliveries` 행(`PENDING`/`CLAIMED`/`SENT`/`FAILED`/`EXPIRED`)이 존재하면 `next_due_at`을 최소 `local_date + 1일` 이후로 설정해 하루 1회(`NTF-03`)와 일관되게 유지한다.
  - **시간대 변경으로 로컬 날짜가 달라지는 특수 경계:** 예컨대 `2026-12-22T23:30Z`는 `America/New_York`에서 `12-22`이고 `Asia/Seoul`에서 `12-23`이다. 사용자가 `12-22` 발송 후 `Asia/Seoul`로 변경하면 `12-23`은 새 시간대의 다음 날이므로 `UNIQUE(subscription_id, kind, local_date)`는 `12-23`을 허용한다(설계상 허용, `TEST_PLAN`에서 경계 케이스로 검증).

#### 3. 상태 전이 표 (`reminder_deliveries`)

`PRD_V2 §5.2`의 5개 상태(`PENDING`, `CLAIMED`, `SENT`, `FAILED`, `EXPIRED`)를 그대로 사용하고, 세부 원인은 `failure_reason` 고정 코드로 구분한다.

| 현재 상태 | 이벤트 / 트리거 | 가드 조건 (Guard) | 다음 상태 | DB 원자적 갱신 | 외부 요청 / 부수 효과 |
| --- | --- | --- | --- | --- | --- |
| `(없음)` | 스케줄러 적재(Enqueue) | `s.active=TRUE` AND `(s.expiration_time IS NULL OR s.expiration_time > now)` AND `S(d) <= now <= S(d)+5m` | `PENDING` | `INSERT ... ON CONFLICT (subscription_id, kind, local_date) DO NOTHING` + `s.next_due_at` → `S(d+1)` | 없음 |
| `(없음)` | 5분 허용 오차 초과 적재 | `s.active=TRUE` AND `now > S(d)+5m` | `EXPIRED` | `INSERT ... status='EXPIRED', failure_reason='WINDOW_MISSED', completed_at=now ON CONFLICT DO NOTHING` + `s.next_due_at` → 다음 유효 슬롯 | 없음 (초과 누락 집계) |
| `(없음)` | 클라이언트 만료 시각 도래 | `s.active=TRUE` AND `s.expiration_time <= now` | `(생성 안 함)` | `push_subscriptions`: `active=FALSE, deactivation_reason='CLIENT_EXPIRED', deactivated_at=now, next_due_at=NULL` | 없음 |
| `PENDING` | 워커 선점(Claim) | `next_attempt_at <= now` AND `s.active=TRUE` AND 미만료 | `CLAIMED` | `FOR UPDATE SKIP LOCKED` → `status='CLAIMED', claimed_by=:w, lease_token=:tok, lease_until=now+leaseDur, dispatch_started_at=NULL` | 커밋 후 HTTP 준비 |
| `PENDING` | 사용자 해지(`DELETE`) | `DELETE` API TX 내부 | `EXPIRED` | 구독 `UNSUBSCRIBED`와 동일 TX에서 `PENDING` 행 일괄 `EXPIRED`(`UNSUBSCRIBED`, `completed_at=now`) | 즉시 중단(`NTF-04`) |
| `PENDING` | 선점 시 구독 비활성/만료 확인 | `s.active=FALSE` OR `s.expiration_time <= now` | `EXPIRED` | `status='EXPIRED', failure_reason=COALESCE(s.deactivation_reason,'CLIENT_EXPIRED'), completed_at=now` | HTTP 0회 |
| `CLAIMED` (`dispatch_started_at IS NULL`) | HTTP 송출 직전 마킹 **([D-027](DECISIONS.md) 필수 적용)** | `lease_token=:tok` AND `now < lease_until` | `CLAIMED` (`dispatch_started_at=now`, `lease_until=now+leaseDur`) | 짧은 TX(추가 쓰기 0): `dispatch_started_at=now, attempts=attempts+1, first_attempted_at=COALESCE(first_attempted_at, now), attempted_at=now, lease_until=now+leaseDur` (`RETURNING attempts, lease_until`) | 직후 HTTP `POST` 송출(배치 후반 거짓 U1 방지) |
| `CLAIMED` (`dispatch_started_at IS NULL`) | 복호화 실패(`IllegalStateException`) | `lease_token=:tok` | `PENDING` 지연 또는 `FAILED`(`RETRY_EXHAUSTED`) | `dispatch_started_at=NULL`, `attempts`·`ambiguousCount` 미증가. `now+maxBackoff <= scheduled_at+retryMaxWindow`면 `PENDING`(`next_attempt_at=now+maxBackoff`, `failure_reason=NULL`), 초과 시 `FAILED`(`RETRY_EXHAUSTED`, `completed_at=now`) | HTTP 0회, 안전 로그 `event=delivery_decrypt_failed` |
| `CLAIMED` | 푸시 `2xx` (`200/201/202`) | `status='CLAIMED' AND lease_token=:tok` | `SENT` | `status='SENT', last_http_status=:code, completed_at=now, lease_until=NULL, lease_token=NULL` (일시 DB 오류 시 남은 임대 내 2~3회 멱등 재시도) | 완료 (비활성 구독 재활성화 금지) |
| `CLAIMED` | `429` · 일시 `5xx` · **연결 전 실패**(DNS/연결 거부/연결 타임아웃) | `lease_token=:tok` AND `s.active=TRUE` AND `attempts < maxAttempts` AND `nextRetryAt <= retryDeadline` | `PENDING` | `status='PENDING', next_attempt_at=:nextRetryAt, lease_until=NULL, lease_token=NULL, dispatch_started_at=NULL, last_http_status=:code, failure_reason=:reason` | 백오프 대기 후 재시도 (`429`는 `Retry-After` 존중·상한 적용) |
| `CLAIMED` | 위 일시 오류 + 한도/마감 초과 | `lease_token=:tok` AND (`attempts >= maxAttempts` OR `nextRetryAt > retryDeadline`) | `FAILED` | `status='FAILED', lease_until=NULL, lease_token=NULL, last_http_status=:code, failure_reason='RETRY_EXHAUSTED', completed_at=now` | 종료 (`NTF-10`) |
| `CLAIMED` | 위 일시 오류 + 그사이 해지됨 | `lease_token=:tok` AND `s.active=FALSE` | `EXPIRED` | `status='EXPIRED', lease_until=NULL, lease_token=NULL, failure_reason='UNSUBSCRIBED', completed_at=now` | 재시도 중단 (`NTF-04`) |
| `CLAIMED` | 푸시 `404` 또는 `410` | `lease_token=:tok` | `EXPIRED` | 동일 TX에서 delivery `EXPIRED`(`EXPIRED_404`/`EXPIRED_410`) + 조건부 구독 만료(`active=TRUE AND updated_at <= :claimedSubUpdatedAt`) | 구독 비활성화 + 재시도 중단 |
| `CLAIMED` | 영구 `4xx` (`400/401/403/413`) | `lease_token=:tok` | `FAILED` | `status='FAILED', lease_until=NULL, lease_token=NULL, last_http_status=:code, failure_reason='PERMANENT_HTTP_4XX', completed_at=now` | 구독 유지, 재시도 중단 |
| `CLAIMED` (`dispatch_started_at IS NULL`) | 임대 만료(송출 전 크래시) | `lease_until <= now` AND `dispatch_started_at IS NULL` | `CLAIMED` (재선점) 또는 `EXPIRED`(비활성) | 새 `workerId`·`lease_token`·`lease_until` 발급 (`attempts` 미증가) | **중복 0·누락 0** 재처리 |
| `CLAIMED` (`dispatch_started_at IS NOT NULL`) | **불명확 구간 U1(임대 만료) / U2(읽기 타임아웃·연결 끊김)** | `lease_until <= now` (U1) 또는 `ReadTimeout/EOF` (U2) | **`FAILED`** (`OUTCOME_AMBIGUOUS_NO_RETRY`, [D-027](DECISIONS.md) 확정) | 펜싱 검증 후 `status='FAILED', failure_reason='OUTCOME_AMBIGUOUS_NO_RETRY', completed_at=now, lease_until=NULL, lease_token=NULL` (`ambiguous_count` 별도 집계). **일방적 `SENT` 기록·재시도 금지** | 외부 중복 수락 0건 보장 (아래 §6 참조) |
| `CLAIMED` | 지연된 구 워커의 뒤늦은 갱신 | `lease_token != :tok` | `(변경 없음)` | `UPDATE ... WHERE id=:id AND status='CLAIMED' AND lease_token=:tok` → `0 rows` | stale write 차단, 경고 로그 |
| `SENT` / `FAILED` / `EXPIRED` | 모든 이벤트 | 종단 상태 | `(불변)` | 전이 없음 | 재처리 불가 |

#### 4. 복수 워커 잠금·임대 만료 설계 비교 (`NTF-08`, `NTF-09`)

| 전략 | 동작 방식 | 장점 | 단점·위험 | 채택 판단 |
| --- | --- | --- | --- | --- |
| **단일 워커 기준선** | 워커 1개가 순차 배치 처리 | 구현 단순, 비교 기준선 제공 | 처리량 상한 낮음, 단일 프로세스 장애 시 정지 | **기준선 측정용(필수)** (`TEST_PLAN V2-P0-26`) |
| **다중 워커 + 짧은 `FOR UPDATE SKIP LOCKED` + `lease_token` 펜싱** | 선점 TX(수 ms, `SKIP LOCKED` → `CLAIMED` 커밋) → TX 밖 HTTP 발송 → 펜싱 종결 TX(`WHERE lease_token=:tok`) | DB 커넥션/행 잠금을 HTTP 대기 중 점유하지 않음(Supabase Free 저연결 한도 적합), 워커 간 경합·블로킹 0, stale 워커 덮어쓰기 차단 | 임대 만료·펜싱 코드 추가 | **1순위 권장안** (세션 3B에서 기준선 대비 실측 비교) |
| 긴 TX `FOR UPDATE SKIP LOCKED` (HTTP 중 잠금 유지) | HTTP 응답까지 DB 트랜잭션 유지 | 임대 컬럼 불필요 | 느린 푸시·429 대기 중 커넥션 풀 고갈, `PATCH`/`DELETE` 블로킹 | **기각** |
| 비잠금 CAS(`UPDATE ... WHERE version=v`) | 잠금 없이 낙관적 선점 후 충돌 재시도 | 잠금 문법 단순 | 다중 워커가 같은 상위 N건을 동시에 읽어 충돌·불필요 쿼리 급증 | 기각(필요 시 비교 참고) |

- **임대 시간 불변식 (필수):** `lease_duration > http_connect_timeout + http_request_timeout + db_finalize_margin`.
  - 기본 운영/파일럿 권장값: `http_connect_timeout = 3s`, `http_request_timeout = 10s`, `lease_duration = 30s` (로컬 통합 테스트에서는 환경변수로 예: `1s` / `1s` / `3s` 축소 가능).
  - 이 불변식이 깨지면 정상적으로 느린 HTTP 요청이 끝나기 전에 다른 워커가 재선점해 불필요한 중복 요청이 발생한다.
- **복구 시간 상한 (`NTF-09`):** `recovery_start <= lease_duration + poll_interval`. 강제 종료(`SIGKILL` / `docker kill`) 시점부터 재처리 시작·완료 시각을 각각 기록한다.
- **백오프 규칙 (`NTF-10`):**
  - `429`: `Retry-After` 헤더(초 또는 HTTP-date)가 있으면 이를 사용하되 `[minBackoff=2s, maxBackoff=60s]`로 클램핑(테스트 프로파일에서는 축소 허용). 헤더가 없으면 지수 백오프 `min(base * 2^(attempt-1), maxBackoff) + jitter(0..20%)`.
  - `5xx`·연결 전 실패: 동일한 상한 있는 지수 백오프 + 지터.
  - 기본 `maxAttempts = 5`(설정 가능).

#### 5. 해지·만료·변경 경합 처리 (`NTF-04`, `NTF-10`)

| 경합 시나리오 | 발생 시점 | 처리 규칙 | 기대 결과 |
| --- | --- | --- | --- |
| **R1. `DELETE` vs `PENDING` (최초/재시도 대기)** | 해지 요청이 `PENDING` 행과 겹침 | `DELETE` TX 내부에서 구독 `active=FALSE`(`UNSUBSCRIBED`)와 동시에 해당 구독의 `PENDING` 행을 `EXPIRED`(`UNSUBSCRIBED`)로 갱신. 워커 선점 쿼리도 `JOIN push_subscriptions`로 `s.active=TRUE` 확인 | 해지 즉시 발송·재시도 중단(`NTF-04`) |
| **R2. `DELETE` vs `CLAIMED` (HTTP 송출 직전/진행 중)** | 워커가 `CLAIMED` 직후 사용자가 `DELETE` | ① HTTP 송출 전 `dispatch_started_at` 마킹 TX에서 `s.active=TRUE`를 재확인(비활성이면 `EXPIRED` 전환, HTTP 0회). ② 이미 TCP 송출 이후 `DELETE`가 커밋된 경우: HTTP `2xx`면 사실 기록(`SENT`, 구독 재활성화 금지), `429`/`5xx`/실패면 종결 TX에서 `s.active=FALSE`를 확인해 재시도 없이 `EXPIRED`(`UNSUBSCRIBED`) 종료 | 송출 전 100% 차단, 송출 중 실패 건 재시도 0회 |
| **R3. `404/410` 만료 vs 동시 `POST` 재등록** | 워커가 `410`을 받은 직후 사용자가 동일 endpoint로 `POST` 재등록 | 선점 시 스냅샷한 `claimed_sub_updated_at`을 보관하고, `PushSubscriptionService.deactivateAsExpiredIfUnchanged`에 위임해 `WHERE id=:id AND active=TRUE AND updated_at <= :claimedSubUpdatedAt` 조건부 갱신으로 수행(이미 `UNSUBSCRIBED`인 경우 기존 사유 보존) | 구 응답의 `410`이 최신 재등록 구독을 잘못 비활성화하는 경합 차단 |
| **R4. `PATCH` (시각/시간대 변경) vs 당일 이미 생성된 발송 건** | 당일 `SENT`/`CLAIMED`/`PENDING` 존재 중 시각 변경 | `PATCH` 시 당일 `local_date`에 `reminder_deliveries` 행 존재 여부를 확인해 있으면 `next_due_at`을 `local_date + 1일`로 설정(없으면 `S(d) >= now`인 가장 이른 슬롯) | 당일 중복 발송 0건(`NTF-03`), 다음 날부터 변경 시각 반영 |
| **R5. 다중 워커/Cron 동시 Enqueue** | 복수 워커가 같은 분에 `push_subscriptions` 조회 | `push_subscriptions` 조회에 `FOR UPDATE SKIP LOCKED` + `reminder_deliveries` `ON CONFLICT (subscription_id, kind, local_date) DO NOTHING` 이중 방어 | 행 잠금 경합 최소화 + DB 유일성 절대 보장 |

#### 6. 외부 푸시 수락 불명확 구간 분석 및 확정 정책 ([D-027](DECISIONS.md), 2026-12-22 사용자 승인)

> 배경: [TEST_PLAN V2-P0-26](testing/TEST_PLAN.md#발송-엔진-비교-v2-p0-26)은 *"로컬 발송 상태의 유일성, 외부 요청 횟수, 푸시 서비스 수락 횟수를 따로 센다. 응답 유실로 외부 수락 여부를 결정할 수 없는 구간은 재시도와 중복 위험을 설계 검수에 올리고 실제 관측 결과로 판정한다. DB 제약만으로 외부 중복 수신 방지를 판정하지 않는다."*고 명시한다.

##### 왜 이 구간이 구조적으로 발생하는가

Web Push(RFC 8030)는 PostgreSQL과 외부 푸시 서비스(FCM/APNs/Mozilla autopush) 사이의 2단계 커밋(2PC)이나 조회 가능한 멱등성 키를 표준으로 제공하지 않는다. 따라서 아래 두 하위 구간(**U1·U2**)에서는 워커가 푸시 서비스의 실제 수락(`201 Created`) 여부를 확정할 수 없다.

- **U1 (수락 후 DB 기록 전 실패):** 푸시 서비스가 `201 Created`를 반환했으나, 워커가 `UPDATE reminder_deliveries SET status = 'SENT'`를 커밋하기 직전에 강제 종료(`SIGKILL`/OOM)되거나 DB 연결이 임대 만료(`lease_until`) 이후까지 복구되지 않음. *(단, 프로세스가 살아 있고 DB만 일시 단절된 경우는 남은 임대 내 2~3회 짧은 멱등 `SENT` 갱신 재시도로 대부분 흡수한다.)*
- **U2 (송출 후 응답 유실):** 워커가 HTTP `POST` 요청 바이트를 소켓에 기록한 뒤 응답 읽기 타임아웃(`HttpTimeoutException`) 또는 연결 리셋(`EOF`/`IOException`)이 발생함. 푸시 서비스가 요청을 아예 못 받았는지, 수락(`201`)했으나 응답 패킷이 유실됐는지 구분할 수 없다.

*(참고: RFC 8030 `Topic` 헤더는 기기가 오프라인이어서 푸시 서버에 아직 쌓여 있는 미전달 메시지만 교체하며, 이미 온라인 기기로 전달된 뒤의 2번째 요청은 막지 못한다. `frontend/sw.js`의 `tag: "gureum-daily-reminder", renotify: false`도 알림 트레이에 남아 있을 때 시각적 겹침만 줄일 뿐 외부 푸시 서비스 수락 횟수는 2회로 집계된다.)*

##### 구간 분리로 축소되는 범위 (결정과 무관하게 공통 적용)

1. **송출 전 크래시 (`CLAIMED`, `dispatch_started_at IS NULL`):** 외부 HTTP 요청 **0건**이 확정적이므로 임대 만료 후 재처리해도 **누락 0 · 중복 0**.
2. **연결 전 실패 (DNS 실패 · 연결 거부 · 연결 타임아웃):** 요청 본문이 푸시 서버에 도달하지 않았으므로 백오프 재시도해도 **중복 0**.
3. **명시적 거절 응답 (`429`, `5xx`):** 푸시 서버가 미수락을 명시했으므로 백오프 재시도해도 **중복 0**.
4. **불명확 구간 (`U1`, `U2`):** 위 1~3을 제외한 **물리적 최소 구간**에서만 아래 정책 선택이 필요하다.

##### 불명확 구간(`U1`·`U2`) 처리 대안 비교 및 수용 기준 충돌

| 대안 | 동작 방식 | 누락 위험 | 외부 중복 수락 위험 | 수용 기준과의 정합·충돌 |
| --- | --- | --- | --- | --- |
| **기각안 C: 일방적 완료(`SENT`) 처리** | U1·U2 발생 시 확인 없이 `SENT`로 마킹 | **높음** (실제 미도달 시 조용한 누락) | 0 | **설계상 기각.** 확인하지 않은 성공 선언 금지(AGENTS 원칙) 및 `TEST_PLAN` 성공/누락 계측 왜곡 |
| **결정안 A: At-Most-Once (엄격 중복 0 우선, `FAILED` 격리·비재시도)** | HTTP 송출 직전 `dispatch_started_at`을 짧은 TX로 커밋. U1(임대 만료 시 `dispatch_started_at IS NOT NULL`) 또는 U2(읽기 타임아웃/EOF) 시 재시도하지 않고 `FAILED`(`OUTCOME_AMBIGUOUS_NO_RETRY`)로 격리 + `ambiguous_count` 별도 집계 | **존재 (> 0)** — `dispatch_started_at` 커밋 직후 TCP 도달 전 크래시 또는 요청 패킷 유실 시 당일 1회 누락 | **0 (엄격 보장)** — 외부 푸시 수락 횟수 항상 `<= 1` | `NTF-03`·`NTF-09`·`NFR-06`·`QA16`의 "외부 수락 기준 중복 0건"을 엄격 충족. **충돌:** `NTF-09`의 "처리 도중 강제 종료 시 재처리"는 송출 전 크래시만 자동 재처리(송출 중/후 크래시는 `FAILED` 격리)로, `QA17`의 "타임아웃"은 연결 타임아웃=재시도 / 읽기 타임아웃=비재시도 격리로 해석 명시 필요. 건당 DB 쓰기 1회 추가 |
| **결정안 B: At-Least-Once (도달·복구 우선, 제한 재시도 + `Topic`/SW `tag` 완화)** | U1(임대 만료) 및 U2(읽기 타임아웃/EOF) 모두 `maxAttempts` 내 재시도. RFC 8030 `Topic`(`d-<local_date>`) + `sw.js` `tag`/`renotify: false` 병행, `external_accepted_count`와 `ambiguous_retry_count` 별도 계측 | **매우 낮음 (~0)** — 한도 내 재시도로 미도달 복구 | **존재 (> 0)** — 푸시 서버가 이미 `201` 수락한 U1·U2에서는 외부 수락 횟수 2회 발생 가능 | `NTF-09`(강제 종료 후 재처리)·`QA17`(읽기 타임아웃 포함 재시도) 기대에 부합, 추가 DB 쓰기 0. **충돌:** `NTF-03`·`NTF-09`·`NFR-06`·`QA16`의 "중복 0건"을 **"DB 행 1건 + 명확 구간(동시 잠금·송출 전 크래시·429/5xx 재시도) 외부 중복 0건, 불명확 구간(U1·U2)은 별도 계측·수용"**으로 해석 명시 필요 |

- **확정 정책 (2026-12-22, 사용자 승인, [D-027](DECISIONS.md)):**
  - **결정안 A (At-Most-Once, 엄격 중복 0 우선)를 기본 정책으로 확정**한다. HTTP 송출 직전 `dispatch_started_at` 커밋(건당 DB 쓰기 1회 추가)을 필수로 적용하고, `U1`(임대 만료 시 `dispatch_started_at IS NOT NULL`)과 `U2`(송출 후 응답 읽기 타임아웃·소켓 리셋)는 재시도하지 않고 `FAILED`(`OUTCOME_AMBIGUOUS_NO_RETRY`)로 격리하며 `ambiguous_count`를 별도 집계한다.
  - 송출 전 크래시(`dispatch_started_at IS NULL`)·연결 전 실패(DNS/거부/연결 타임아웃)·`429`/`5xx` 명시 거절은 기존대로 안전하게 재처리/재시도한다.
  - `PRD_V2` `NTF-09`·`QA17` 해석도 이에 맞춰 갱신했다. 세션 3B에서는 결정안 A를 기본 구현하되, 가짜 푸시 서버 결함 주입(`P3-AMB-U1`, `P3-AMB-U2`)으로 로컬 상태·외부 요청·푸시 수락·누락·중복 카운터를 모두 분리 계측해 검증한다.

### V2-P0-19 Web Push 지원 범위

| 대상 | 설계 조건과 실기기 확인 범위 |
| --- | --- |
| iOS·iPadOS | 16.4 이상에서 홈 화면에 추가한 웹 앱에서 사용자 동작으로 권한을 요청한다. 일반 탭·미추가 상태에는 홈 화면 추가 방법과 지원 조건을 안내한다. [WebKit](https://webkit.org/blog/13878/) |
| Android | Chrome을 우선 검증한다. HTTPS에서 Service Worker, Push API, 알림 권한과 OS 알림 설정을 확인한다. 설치 분기와 일반 탭에서 기능 탐지·등록 여부를 실기기로 점검한다. [Chrome 개발 가이드](https://web.dev/articles/push-notifications-subscribing-a-user) |
| 데스크톱 | Chrome, Firefox, macOS Safari를 대상으로 등록·해지·수신을 확인한다. Safari는 macOS Ventura의 Safari 16.1부터 Web Push를 지원한다. 브라우저 종료 상태는 환경별로 별도 기록한다. [WebKit](https://webkit.org/blog/13878/) · [Mozilla](https://support.mozilla.org/en-US/kb/push-notifications-firefox) |

HTTPS 보안 컨텍스트에서 Service Worker, PushManager, 알림 권한을 기능 탐지한다. 미지원·거절·철회 상태에서는 알림을 끈 채 루틴을 이용할 수 있게 한다. 표는 공식 문서 기준이며 서비스 실기기 결과는 TEST_REPORT에 기록한다.

## 데이터 저장소

- 클라이언트: `frontend/src/storage/localStore.js`가 `gureum_v2_` 접두사로 기기 내 데이터를 격리해 v1 `call_your_name_guestbook_v1` 키와 충돌하지 않는다. Phase 1(V2-P1-05)에서는 이름(사용자가 기억을 선택한 경우, `gureum_v2_userName`)과 첫 방문 완료 표시(`gureum_v2_firstVisitDone`) 두 가지만 저장하며, 나머지 항목은 V2-P0-15에서 정한다([SECURITY](SECURITY.md)).
- 서버 DB: Phase 3에서 V2 알림 전용 테이블을 분리 구성한다(v1 `guestbook` 무변경).

## 배포

- V2 프론트엔드는 별도 Vercel 프로젝트(Root Directory: `frontend`)로 정적 배포한다([D-015](DECISIONS.md)). 실제 프로젝트 생성은 V2-P1-07(`[사용자]`)에서 수행한다. 생성 절차·확인 항목·롤백은 [OPERATIONS](OPERATIONS.md)에 있다.
