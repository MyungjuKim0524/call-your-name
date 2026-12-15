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

## 프론트엔드

## 백엔드

## 데이터 저장소

## 배포
