# V2 Phase 01

> AGENTS.md R25·R26 형식. 기존 기록은 덮어쓰지 않고 추가합니다.

- 기간: 2026-12-17 ~ 진행 중
- 목표: `frontend/` 모듈화, 데이터 주도 장면 엔진, 새 캐릭터 적용, 오두막(S02)·첫 방문(S01), E2E 기본·CI 연결, V2용 Vercel 프로젝트 생성
- 상태: **진행 중** (V2-P1-01·V2-P1-03·V2-P1-04, Phase 0에서 이관된 V2-P0-08·11·16·18 완료)

## 작업

| 작업 ID | 변경 요약 | 주요 파일 | 결정 | 테스트 결과 |
| --- | --- | --- | --- | --- |
| V2-P1-01 | v1 보존·V2 배포 구조 결정(A안: 별도 Vercel 프로젝트가 `frontend/` 배포, 루트 `index.html`·v1 프로젝트 무변경) | [DECISIONS](../../DECISIONS.md) | [D-015](../../DECISIONS.md) | 해당 없음(결정 작업, 실행은 V2-P1-07로 분리) |
| V2-P1-03 | PRD §5.1 구조(`src/core·content·features·storage·audio`, `assets/`, `tests/`, `index.html`, `sw.js`) 골격 생성. 데이터 주도 장면 엔진(`SceneEngine`), 그래프 참조 유효성 검증(`validateScenarioGraph`), 화면별 자원 해제(`ResourceScope`, `NavigationController`, `AudioManager`), `textContent` 전용 렌더러(v1 L1258 `innerHTML` 결함 비이월), 샘플 경로(v1 A 대사 재사용 + V2 캐릭터 역할 임시 연결) 구현 및 아키텍처 초안 기록 | `frontend/`, [ARCHITECTURE](../../ARCHITECTURE.md) | [D-002](../../DECISIONS.md), [D-004](../../DECISIONS.md), [D-012](../../DECISIONS.md), [D-015](../../DECISIONS.md) | [TEST_REPORT](../../testing/TEST_REPORT.md) — Node 내장 단위·통합·정적 보안 테스트 15/15 PASS, 정적 HTTP 서빙 5/5 PASS, 실브라우저 E2E NOT RUN(V2-P1-06 예정). 구현 세션 외부 실제 Chrome 수동 확인 24/24·좁은 화면 3/3 PASS(NOT RUN: Safari·실기기·Playwright) |
| V2-P0-08 | (Phase 0에서 이관) 캐릭터 신규 정의 완료. 외형·소품·포즈 확정(구름 날개, 포근이 머그컵), 연상 요소 점검 통과: 실존 아티스트·그룹은 제작자(사용자) 확인, 기존 IP는 작성자 판단(반짝이가 시나모롤과 가장 가까워 금지 사항 3개 기록). 성격·관계·말투는 V2-P0-10으로 이관(사용자 결정 2026-12-18) | [CHARACTERS](../../design/CHARACTERS.md) §3·§5·§6 | [D-012](../../DECISIONS.md), [D-004](../../DECISIONS.md) | 해당 없음(설계 점검). 그래픽 검수는 [TEST_REPORT](../../testing/TEST_REPORT.md) |
| V2-P0-11 | (Phase 0에서 이관) 캐릭터 그래픽 완료. 3차 초안 검수에서 날개(천사 날개)와 별 소품 중복을 지적해 구름 날개(0.7배)·포근이 소품 변경(별 쿠션 → 하트 → 흰 베개 → 버터색 머그컵)·cheer 포즈 수정 후 확정. Gemini 앱 Canvas로 생성(v1과 달리 사용자는 컨셉만 제시, 이름·외형·소품은 Gemini 추천을 선택·승인). 이용 조건 확인 후 사용자 승인(2026-12-18)으로 `docs/assets/characters/`에 반입 | `docs/assets/characters/characters.js`, `preview.html`, [CHARACTERS](../../design/CHARACTERS.md) §5·§6 | [D-012](../../DECISIONS.md), [D-004](../../DECISIONS.md) | 계약 48조합·단독 Canvas 변환 3/3 PASS, 부위 모션·Safari·실기기 NOT RUN ([TEST_REPORT](../../testing/TEST_REPORT.md)) |
| V2-P0-16 | (Phase 0에서 이관) 자산 출처·이용 조건 목록 완료. 그래픽·음원·폰트·라이브러리 표, v1 폐기 목록, v1·V2 제작 경위 비교, Gemini 이용 조건(Google 서비스 약관·금지된 사용 정책 2판·개인정보 보호 허브) 대조 기록, 수용 항목(§6 항목 1·2·10)·재확인 조건 | [RIGHTS](../../assets/RIGHTS.md) | [D-004](../../DECISIONS.md) | 해당 없음(문서 작업). 링크·앵커 30개 문서 검사 통과 |
| V2-P1-04 | 확정 캐릭터 SVG를 `frontend/`에 통합. `characterSvg.js`(원본과 출력 동일 + `extraClass` 고정 목록·공용 defs 상수·단독 SVG 함수), `svgDom.js`(`createElementNS`만 쓰는 안전 SVG 변환기), `characters.js`(메타데이터·카드 DOM·포즈 변환·이미지 변환 함수, 임시 자리표시자 교체), `assets/characters.css`(부위 모션·모션 끄기), `index.html`(공용 defs). 오두막(S02)·장면 플레이어에서 3마리가 렌더되고 포즈 이름을 그림 포즈로 연결. v1 `index.html`은 미수정 | `frontend/src/content/characterSvg.js`, `svgDom.js`, `characters.js`, `frontend/assets/characters.css`, `frontend/index.html`, `frontend/tests/characterSvg.test.mjs`, `svgDom.test.mjs`, `characters.test.mjs`, `tests/manual/character-check.html` | [D-012](../../DECISIONS.md), 삽입 방식 근거는 [ARCHITECTURE](../../ARCHITECTURE.md) "캐릭터 SVG 삽입" | Node `node:test` 29/29 PASS, 실제 Chrome 수동 확인 PASS, 좁은 화면 3/3 PASS. Safari·실기기·시스템 reduced-motion·스크린리더·Playwright NOT RUN ([TEST_REPORT](../../testing/TEST_REPORT.md)) |
| V2-P0-18 | (Phase 0에서 이관) S01~S11 화면 목록과 이동 경로. 화면별 목적·진입·나가는 곳·관련 요구·구현 Phase, S02 메뉴별 진입·복귀, 루틴 경로, S09 진입 경로별 돌아가기 규칙(전역 바는 직전 화면, 위기 선택지는 S02·당일 응원 없음), 결정 필요 항목 | [SCREEN_DESIGN](../../design/SCREEN_DESIGN.md) | PRD_V2 §3·§8, SAFE-03(모든 화면으로 확장) | 해당 없음(문서 작업, L1). 수용 기준 대조는 SCREEN_DESIGN §3.1·§4 |

## 잔여 위험

- 화면 설계(SCREEN_DESIGN)는 현재 구현과 차이가 있다: 전역 바 "안전 안내" 없음, S01 없음, S02 메뉴 미연결(V2-P1-05에서 반영). Phase 2의 S05 자리와 중단한 루틴의 기록 여부는 미정

- 실브라우저(데스크톱·모바일 Safari/Chrome)에서의 화면 렌더링·터치·Web Audio 재생 확인은 아직 NOT RUN (Playwright 의존성 승인 후 V2-P1-06 및 수동 확인 필요)
- 캐릭터 SVG는 두 곳에서 관리한다: 확정 원본 `docs/assets/characters/characters.js`와 `frontend/src/content/characterSvg.js`(출력 동일을 테스트가 검사). 그림을 바꿀 때 두 파일과 `index.html` 공용 defs를 함께 고쳐야 한다(`SHARED_SVG_DEFS` 동기화도 테스트가 검사)
- 안전 변환기(`svgDom.js`)는 현재 SVG에 쓰는 태그·속성만 허용한다. 그림에 새 태그나 속성이 생기면 변환기와 테스트를 같이 고쳐야 한다(오류로 알려 주므로 조용히 깨지지는 않는다)
- 캐릭터 모션은 실제 Chrome에서 확인했으나 시스템 `prefers-reduced-motion` 설정, Safari, 실기기, 스크린리더는 NOT RUN (V2-P1-06 Playwright·수동 확인 예정)
- 캐릭터 그래픽 권리 `확인(조건)`: 상업 이용 명시 문구·유사 결과·이용 책임 조항 미확인, AI 생성물 보호 범위 미확인, 캐릭터 이름·소품 중복 점검 NOT RUN, 웹폰트·환경음 제작 방식 미정([RIGHTS](../../assets/RIGHTS.md) §6·§8)
- `frontend/src/content/sampleScenario.js`는 v1 A 경로 대사를 검증용으로 임시 재사용한 상태이며, 최종 대사 점검·화자 재배정(V2-P0-09·10) 완료 전 출시용으로 사용하지 않음
- V2-P1-02(실행 환경·배포·롤백 문서)는 신규 문서의 AGENTS 3.2 계층 등록 승인과 V2-P1-07(Vercel 프로젝트 생성)이 필요함
- 화면 전환 시 포커스를 옮기지 않아 키보드·스크린 리더 사용자에게 불편할 수 있음. V2-P1-05에서 COMMON-03과 함께 점검
- 이름 상한 20자는 UTF-16 코드 단위 기준이라 이모지가 반으로 잘릴 수 있고, v1(10자)보다 큼. 이름 입력 규칙을 V2-P1-05에서 정리
- 실제 브라우저 확인용 `frontend/tests/manual/*.html`은 Playwright E2E(V2-P1-06)로 대체되면 제거
