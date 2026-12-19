# V2 Phase 01

> AGENTS.md R25·R26 형식. 기존 기록은 덮어쓰지 않고 추가합니다.

- 기간: 2026-12-17 ~ 진행 중
- 목표: `frontend/` 모듈화, 데이터 주도 장면 엔진, 새 캐릭터 적용, 오두막(S02)·첫 방문(S01), E2E 기본·CI 연결, V2용 Vercel 프로젝트 생성
- 상태: **진행 중** (V2-P1-01·V2-P1-03·V2-P1-04·V2-P1-05, Phase 0에서 이관된 V2-P0-08·11·16·18 완료)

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
| V2-P1-05 | 첫 방문(S01)·오두막(S02)·안전 안내 임시 화면(S09)·후속 메뉴 자리(S05·S08·S10·S11) 구현. S01(오프닝·이름 입력·기억 선택·오두막/친구 소개·서비스 성격 안내·안전 안내 링크·첫 루틴 연결·건너뛰기), 재방문 시 S02 시작, S02 6개 메뉴 및 이름 기억/삭제, 전역 바 `#safety-guide-btn`(S09 진입·직전 단계 복귀), S02 외 전 화면 `오두막으로`·`Escape` 복귀, 화면 전환 포커스 이동 및 코드 포인트 기준 20자 이름 제한. `gureum_v2_` 저장은 `userName`(선택)·`firstVisitDone` 2종만 허용하고 [SECURITY](../../SECURITY.md)에 기록. v1 무변경 | `frontend/src/features/{firstVisit,cabinHome,safetyGuide,placeholderScreen,scenePlayer}.js`, `frontend/src/main.js`, `frontend/src/core/{navigation,state}.js`, `frontend/src/storage/localStore.js`, `frontend/index.html`, `frontend/assets/styles.css`, `frontend/tests/firstVisitAndCabin.test.mjs`, `frontend/tests/manual/onboarding-cabin-check.html`, [SECURITY](../../SECURITY.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SCREEN_DESIGN](../../design/SCREEN_DESIGN.md) | [SCREEN_DESIGN](../../design/SCREEN_DESIGN.md) §1·§3·§4, [D-015](../../DECISIONS.md), R19 | Node `node:test` 35/35 PASS, 실제 Chrome 수동 확인 28/28·좁은 화면 3/3 PASS. 구현 후 재검증에서 결함 1건 수정과 기존 수동 페이지 3개 회귀 복구(아래 잔여 위험). Safari·실기기·스크린리더·Playwright NOT RUN ([TEST_REPORT](../../testing/TEST_REPORT.md)) |
| V2-P1-06 | Playwright 도입 승인([D-018](../../DECISIONS.md)) 후 `frontend/tests/e2e/`에 설정·정적 서버·관찰 장치·QA01·QA12 자원 해제 명세 작성. CI `frontend-tests` job 추가(단위·통합 + E2E, 실패 시 trace 업로드, 액션은 SHA 고정) | `frontend/tests/e2e/`, `.github/workflows/ci.yml`, `.gitignore` | [D-018](../../DECISIONS.md) | [TEST_REPORT](../../testing/TEST_REPORT.md#v2-p1-06-브라우저-e2e-l2): Playwright 38/38 연속 2회, 결함 주입 2종 실패 확인, GitHub Actions 38/38 PASS(PR #20) |
| V2-P1-09 | 오두막 배경(진행 중, 2026-12-19). 순수 CSS 무대 배경을 공용 `.character-stage`에 적용(판자 벽·천장 램프·벽난로, 외부 자산·JS 없음), 모션 줄임 시 벽난로 깜박임 정지, 이름·역할 칩으로 글자 대비 확보. 같은 변경에서 V2-P1-05 기본 버튼 대비 결함 수정. E2E `cabin-background.spec.mjs` 16건 추가(전체 54/54), 소리 E2E를 `stop()` 검사와 오디오 시계 기반 `ended` 검사로 분리. 결과는 [TEST_REPORT](../../testing/TEST_REPORT.md). 남은 것: 사용자 육안·연상 확인, 미리보기 확인 |

## 잔여 위험

- 해소(V2-P1-05): 전역 바 "안전 안내", S01, S02 메뉴 6개 연결, 화면 전환 시 포커스 이동(`NavigationController`), 이모지 깨짐 방지(코드 포인트 기준 20자 제한)는 V2-P1-05에서 반영 및 테스트로 확인했다. 남은 점: S09 본문·연락처는 V2-P0-06 확정 전 임시 화면이며, Phase 2의 S05 자리와 중단한 루틴의 기록 여부(V2-P0-15)는 미정. 기존 수동 확인 페이지(`browser-check.html`·`character-check.html`·`narrow-check.html`)는 S01 도입 직후 S02 시작을 전제로 한 확인이 실패(실제 Chrome 재실행에서 FAIL 확인)했으나, 시작 전 `firstVisitDone`을 심도록 고쳐 24/37/3건 PASS로 복구했다. V2-P1-06 Playwright E2E로 통합·제거 예정

- 실브라우저(데스크톱·모바일 Safari/Chrome)에서의 화면 렌더링·터치·Web Audio 재생 확인은 아직 NOT RUN (Playwright 의존성 승인 후 V2-P1-06 및 수동 확인 필요)
- 캐릭터 SVG는 두 곳에서 관리한다: 확정 원본 `docs/assets/characters/characters.js`와 `frontend/src/content/characterSvg.js`(출력 동일을 테스트가 검사). 그림을 바꿀 때 두 파일과 `index.html` 공용 defs를 함께 고쳐야 한다(`SHARED_SVG_DEFS` 동기화도 테스트가 검사)
- 안전 변환기(`svgDom.js`)는 현재 SVG에 쓰는 태그·속성만 허용한다. 그림에 새 태그나 속성이 생기면 변환기와 테스트를 같이 고쳐야 한다(오류로 알려 주므로 조용히 깨지지는 않는다)
- 캐릭터 모션은 실제 Chrome에서 확인했으나 시스템 `prefers-reduced-motion` 설정, Safari, 실기기, 스크린리더는 NOT RUN (V2-P1-06 Playwright·수동 확인 예정)
- 캐릭터 그래픽 권리 `확인(조건)`: 상업 이용 명시 문구·유사 결과·이용 책임 조항 미확인, AI 생성물 보호 범위 미확인, 캐릭터 이름·소품 중복 점검 NOT RUN, 웹폰트·환경음 제작 방식 미정([RIGHTS](../../assets/RIGHTS.md) §6·§8)
- `frontend/src/content/sampleScenario.js`는 v1 A 경로 대사를 검증용으로 임시 재사용한 상태이며, 최종 대사 점검·화자 재배정(V2-P0-09·10) 완료 전 출시용으로 사용하지 않음
- V2-P1-02(실행 환경·배포·롤백 문서)는 신규 문서의 AGENTS 3.2 계층 등록 승인과 V2-P1-07(Vercel 프로젝트 생성)이 필요함
- 해소(V2-P1-05): 화면 전환 시 새 화면 루트에 `tabindex="-1"`·`focus()` 이동을 추가했다(`NavigationController`, `firstVisitAndCabin.test.mjs` 검증). 실제 스크린리더 확인은 NOT RUN
- 해소(V2-P1-05): `normalizeUserName`을 `Array.from()` 코드 포인트 기준 20자 제한으로 변경해 이모지 깨짐을 방지했다(`firstVisitAndCabin.test.mjs` 검증)
- 실제 브라우저 확인용 `frontend/tests/manual/*.html`은 아직 제거하지 않았다: V2-P1-06 E2E가 샘플 경로 A 완주·분기, 캐릭터 이미지 변환(IP-03)·필터를 다루지 않아 대체가 끝나지 않음
- V2-P1-06: `frontend-tests`는 GitHub Actions에서 1회만 실행해 통과했다(반복 안정성 미확인). 필수 검사 지정과 자동 머지 재검토(D-008)는 사용자 결정
- V2-P1-06: 이 PC에서 Chrome 첫 기동이 느려(10~30초) 워커 8개에서 4/30 시간 초과가 났다. 워커 3·60초 제한으로 조정했고 재시도는 두지 않았다. `/favicon.ico` 404는 아이콘 자산이 생길 때까지 테스트에서 이 URL만 예외 처리한다
- V2-P1-09: 소리 E2E가 이 PC 헤드리스 Chrome의 오디오 장치 오류로 약 8회 중 2회 실패(수정 전 main에서도 동일 재현). 보강했으나 건너뜀 경로는 실행으로 검증하지 못했다. 연상 점검과 분위기는 사용자 확인 대기. Safari·실기기·스크린리더 NOT RUN
