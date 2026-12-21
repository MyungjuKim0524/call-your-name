# 진행 중인 작업

- 상태 값: `TODO` / `IN_PROGRESS` / `BLOCKED` / `DONE` (AGENTS.md R23)
- 검증 수준: L0~L3 (AGENTS.md R31). L3와 Phase 종료는 새 세션 독립 검수 필수(R32)
- `[사용자]`: 사용자가 결정·승인해야 하는 항목. 에이전트는 임의로 확정하지 않습니다.
- 작업 ID는 재사용하지 않습니다. 삭제된 V2-P0-03·13·14는 [phase-00 기록](../archive/v2/phase-00.md)에 사유가 있습니다.
- V2 Phase 0은 2026-12-17 종료했습니다(독립 검수 1차 REVISE → 2차 PASS, [TEST_REPORT](../testing/TEST_REPORT.md), 상세 [phase-00 기록](../archive/v2/phase-00.md)). V2-P0-23은 완료되어 이 목록에서 정리했습니다. V2-P0-08(캐릭터 신규 정의)도 2026-12-18 완료되어 정리했습니다([phase-01 기록](../archive/v2/phase-01.md), [CHARACTERS](../design/CHARACTERS.md) §5·§6). 성격·관계·말투 확정은 V2-P0-10으로 이관했습니다. V2-P0-11(캐릭터 그래픽)과 V2-P0-16(자산 권리 목록)도 2026-12-18 완료되어 정리했습니다([phase-01 기록](../archive/v2/phase-01.md), [RIGHTS](../assets/RIGHTS.md)). V2-P0-18(화면 목록·이동 경로)도 2026-12-18 완료되어 정리했습니다([SCREEN_DESIGN](../design/SCREEN_DESIGN.md)).
- V2 Phase 1은 2026-12-20 종료했습니다(독립 검수 1차·2차 REVISE → 3차 PASS, [TEST_REPORT](../testing/TEST_REPORT.md#v2-p1-12-독립-재검수-r32-3차-2026-12-20--pass), 상세 [phase-01 기록](../archive/v2/phase-01.md)). 완료 작업은 이 목록에서 정리했고, 남은 V2-P1-02·08은 1절에 이관 항목으로 둡니다.

## 1. V2 Phase 1 종료 (2026-12-20) 및 이관된 항목

- 종료 판정: Phase 종료 독립 검수(R32) 1차 REVISE(대상 `9b646e3`, V2-P1-07 PASS) → 2차 REVISE(대상 `bcd9eba`, S01 소개 단락 13.44px) → 사용자 예외 승인([SCREEN_DESIGN §6.4](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통), D-021 개정 9단계)과 V2-P1-12 전수 E2E 추가 → **3차 PASS**(대상 `3eba924`, PR #25). 근거: [TEST_REPORT](../testing/TEST_REPORT.md#v2-p1-12-독립-재검수-r32-3차-2026-12-20--pass).
- 완료 기준(새 캐릭터로 오두막·첫 방문 동작, 장면 엔진 스킵·중단·S02 복귀, 아키텍처 초안, QA01 통과, QA12 자원 해제, Phase 종료 R32) 충족. 완료 작업 V2-P1-01·03·04·05·06·07·09·10·11·12와 Phase 0에서 이관돼 완료된 V2-P0-08·11·16·18은 이 목록에서 정리했다. 작업별 변경·근거·테스트는 [phase-01 기록](../archive/v2/phase-01.md)에 있다.
- V2-P1-09의 남은 확인 2건 처리: 사용자 연상 점검 확인(2026-12-20, [RIGHTS §1](../assets/RIGHTS.md#1-그래픽)), 배포본 확인은 미리보기 대신 1차 R32의 운영 배포본(`9b646e3`) 브라우저 확인으로 대체했다(배경 CSS가 그대로 반영된 배포본, 이후 배경 규칙 변경 없음, 사용자 승인 2026-12-20). PR #25 머지 후 수정본의 운영 반영도 확인했다([TEST_REPORT](../testing/TEST_REPORT.md#pr-25-머지-후-ci운영-반영-확인-2026-12-20--pass)).
- D-019 (A)의 **V2 일정 첫 추정**은 Phase 1 종료 후 첫 작업으로 이관했고 2026-12-21 완료했다([이 문서 §4](#4-v2-일정-첫-추정-2026-12-21), `V2-start` 작업본 정합화). Phase 2 착수 순서는 [D-019](../DECISIONS.md) (B)·(C), Phase 5 기술 완료·선택 지인 테스트 분리는 [D-023](../DECISIONS.md)을 따른다.
- `frontend-tests` CI 필수 검사 지정 **완료**(사용자 승인·적용 2026-12-20, [D-022](../DECISIONS.md)). 자동 머지는 계속 보류([backlog](backlog.md)).
- 후속 후보(배지 글자 크기 재측정, 출시 전 실기기·다른 브라우저 점검)는 [backlog](backlog.md#phase-1-종료-후속-2026-12-20-사용자-승인)에 등록했다.

아래 두 작업은 Phase 1 종료를 막지 않아 이관했다(V2-P1-02 잔여분은 롤백 실행 검증·D-017 설정, V2-P1-08은 새 SSD 교체 대기).

| ID | 작업 | 수용 기준 | 기록 위치 | 의존성 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| V2-P1-02 | 실행 환경·배포·롤백 절차 문서 | 공통 환경(OS·Git·도구), 설치·실행·빌드·테스트 명령, 환경변수 이름, 포트, 배포 후 smoke test, 실패 시 롤백 절차. 저장 위치 정책(D-017): 도구별 D 위치와 설정 명령, C 사용량 점검 방법, Docker/WSL 디스크 이미지·PostgreSQL named volume 설정(D가 NTFS가 된 뒤). 환경 변수 변경은 사용자 승인 후 적용. 배포·롤백 절차는 D-015(A안) 기준으로 V2-P1-07과 함께 작성. 신규 문서는 AGENTS 3.2 계층 등록 승인 필요. **진행(2026-12-18):** 계층 등록 승인(`docs/OPERATIONS.md`, L3 운영) 후 작성·등록 완료: 개발 환경·실행·테스트 명령·환경변수(V2 프론트 0개)·배포 구조·V2-P1-07 생성 절차와 확인 8항목·smoke test·롤백·미확인 목록, v1 기준값(라이브 응답 SHA-256이 저장소 `index.html`과 일치) 측정. **2026-12-20 확인:** 생성 후 결과는 OPERATIONS §5.4와 R32 보고서에 반영됨. 롤백 실행 검증 NOT RUN, D-017 설정 부분은 V2-P1-08 이후 | [OPERATIONS](../OPERATIONS.md), 저장 위치는 D-017 | 배포 부분: V2-P1-07 | L1 | IN_PROGRESS |
| V2-P1-08 | D 드라이브 개발 환경 정리 `[사용자]` | (1) `FNM_DIR`을 `D:\dev\fnm`으로 정리, (2) 새 SSD를 NTFS로 포맷하고 교체 전에 미푸시 작업·방명록 백업 CSV를 보관, (3) 교체 후 `D:\dev` 복원과 `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 등 설정, (4) Docker Desktop 디스크 이미지 위치를 D로 변경. 수용: 설정값 확인 명령 결과와 C 여유 공간 전후 기록. **진행(2026-12-21):** (2) **NTFS 931.5GB(여유 885.9GB)** 교체 완료, `C:` 여유 `66.6GB`, `D:\dev\{call-your-name,fnm,npm-cache,npm-global}` 존재, `npm config get cache`=`D:\dev\npm-cache`, `docker` 설치 확인. **미확인/잔여:** (1) `FNM_DIR`=`C:\dev\fnm`, (3) `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정, (4) Docker Desktop 디스크 이미지 위치 미확인 | D-017 위치 표 | — | L2 | IN_PROGRESS |

## 2. V2 Phase 2 종료 (2026-12-21) · D-014 공식 점검선 1 통과

- 종료 판정: 종료 독립 검수(R32) 1차 REVISE(대상 `298adef`) → 수정 `V2-P2-06`(`29e152e` / 문서 `76ffc19`) → **2차 PASS**(대상 `76ffc19`, 비교 기준 `298adef`). 근거: [TEST_REPORT](../testing/TEST_REPORT.md#v2-phase-2-종료점검선-1-독립-재검수-r32-2차-2026-12-21--pass), 상세 이력: [phase-02.md](../archive/v2/phase-02.md).
- 진행 방식: [D-019](../DECISIONS.md) (B) — 임시 콘텐츠 1세트로 루틴 0~5단계·편지·안전 경로·메모리 우편함/다음 날 답장을 먼저 연결하고, 확정 콘텐츠(`V2-P0-27·06·09·10·05`)와 저장 정책(`V2-P0-15`)을 채워 마감했다.
- **D-023 적용 범위:** [D-023](../DECISIONS.md)에 따라 지인 테스트는 최종 검증 빌드의 선택 후속 검증이며 Phase 2·점검선 1은 기존 D-019·PRD_V2 §8 기준으로 판정했다.
- **공식 점검선 1([D-014](../DECISIONS.md)) 통과:** 로컬 검증 조건(이름 → 상황 → 장면 → 편지 → 안전 경로, QA21 700건·단위 51/51·E2E 110/110·수동 HTML 4/4·결함 주입 3종 검출) 충족. 잔여 `NOT RUN`(CI·실기기 `tel:`·Network 탭·타 브라우저·OS 모션·운영 배포·수동 HTML 육안)은 [CURRENT_STATE](../CURRENT_STATE.md#미해결-위험)에 유지한다.
- **작업본 교차 확인 결과 (2026-12-21):** `V2-start` 작업본에서 `D-023`과 `D-019 (A)` 일정 첫 추정을 정합화했고, `V2-session-B` 수정 문서 11건을 반영했다(`D-023`→`D-024` 재번호). 검수 브랜치 `6f813a6`은 `240c744`로 cherry-pick 반영했다.

| ID | 작업 | 수용 기준 | 검증 근거 | 의존성 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| V2-P2-01 | 임시 콘텐츠 1세트로 루틴 0~5단계·안전 경로 연결 (D-019 (B)) | (1) `routineContent.js` 임시 표시(`contentStatus: "temporary"`, 항목별 `isTemporary: true`)·참조 검증(`routineValidator.js`), (2) S01·S02 정상 진입점에서 이름/기본 호칭으로 0→1→2→3→4→5→S02 완주, (3) 30초 모드(`hard-to-say`→S07)·그냥 쉬러 왔어(`relief-only`→S05→S02)·스킵·중단·S09 왕복·재진입 자원 정리, (4) 위기 선택지(`crisis-support`→S09 `origin: "crisis"`)에서 편지·응원·답장 미생성 및 이름 미치환, (5) 미승인 저장 항목은 메모리/fixture 전용(`localStorage` 허용 키 2개만), (6) QA21 검사 포함(A·B 0건), (7) QA02·03·04·08 해당 범위 및 QA01·12 회귀 통과, (8) 저장·답장 인계 데이터 형식 문서화 | `qa21Checker.mjs` 354건(임시 100건) A0·B0 PASS, `node --test` **45/45 PASS**, Playwright E2E **98/98 PASS**(desktop+Pixel 7, 재시도 0), 정적 보안 검사 PASS. 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-p2-01-임시-콘텐츠-루틴-05단계-연결검증-l2-2026-12-21) | Phase 1 종료 | L2 | DONE |
| V2-P2-02 | 기기 저장 경계 확인·다음 날 답장·우편함(S08) 메모리/fixture 구현 및 D-023 정합화 | (1) `V2-P0-15` 승인 범위 확인(2종만 승인 → 미승인 항목은 `localStorage` 미저장, 메모리 전용 `routineMemoryStore.js`), (2) 다음 날 답장 해금·월말/연말/윤년·시계 역행 무오류·장기 미열람 무만료·멱등 열람(`QA14` 메모리/fixture), (3) `S08` 우편함 최소 뷰·`[해냈어]` 멱등 기록·완료율 미표시·`S10` 전체 삭제 초기화(`QA07` 메모리), (4) `S02` `새 답장 1` 배지 가시 상태 `>=14px`·벽 영역 안 배치(`font-size.spec.mjs`), (5) `QA06` 임시 콘텐츠 응원 원칙 점검, (6) `D-023`·일정 첫 추정 정합화, (7) `QA21`·`node --test`·Playwright E2E 전체 회귀 및 R32 검수 범위 인계 | `qa21Checker.mjs` 370건(임시 100건) A0·B0 PASS, `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(desktop+Pixel 7, 재시도 0, `새 답장 1` 배지 14px·벽 안 배치·`S08` 포함). 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-p2-02-메모리-기반-다음-날-답장우편함-s08-및-d-023-정합화-l2-2026-12-21) | V2-P2-01 | L2 | DONE (영속화는 `V2-P2-04` 완료) |
| V2-P2-03 | `V2-session-B` 11개 문서·D-024 1차 확정분 전면 반영 및 QA 재실행 | (1) `V2-session-B` 11개 문서 대조·반영(`D-023`→`D-024` 재번호), (2) 캐릭터 이름 **`별둥·버몽·잎콩`** 교체(`docs/assets/characters/` SVG 일치 유지), (3) 전역 바·메뉴 **`"도움받을 곳"`**, `S09-B` 고정 문구(`109·1577-0199·119`, `1388`·`'마들랜'` 미노출, `tel:`), (4) `6축×12장면`·`11` 한 걸음·`S05` 동행(`별둥`/`버몽`/`잎콩`)·`reply.bodyText`, (5) `sampleScenario.js` `v1 A` 대사 제거(`V2-P0-09`), (6) `QA21` 예외 `E01·E02` + 이모지 규칙(`AE01·BE01`), (7) `QA02~04·06~08·14·21` + 회귀 재실행 | `qa21Checker.mjs` **684건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, E2E 초기 102/110 → 헬퍼 2곳 수정 후 재실행 **24/24 PASS**(합계 **110/110** 시나리오 통과, 재시도 0). 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-p2-03-v2-session-b-11개-문서d-024-반영-및-qa-재실행-l2-2026-12-21) | V2-P2-02, [D-024](../DECISIONS.md) | L2 | DONE |
| V2-P2-04 | `D-025` 확정 반영 — `V2-P0-27` KIPRIS 0건·`V2-P0-06` `'마들랜'` 교차 검증·`V2-P0-15` 기기 저장 영속화 | (1) `별둥·버몽·잎콩` KIPRIS 9·41·42·44류 0건 기록(`RIGHTS`), (2) `129.go.kr/etc/madlan`(`madlan_pc.png`) 직접 열람 교차 검증 후 `S09` `109` `'마들랜'` 문구 반영(`E01` 동기화), (3) 기기 저장 6종(`userName`·`firstVisitDone`·`letters`·`replies`·`activity`·`prefs.reducedMotion`) `LocalStore` 영속화, 편지·답장 **200통 상한(미열람 보호)**, `soundEnabled` 미저장(`COMMON-01`), `S10` **1회 인라인 삭제 확인**(`[정말 지우기]`/`[취소]`, `Escape`), (4) 새로고침 유지(`page.reload()`)·삭제 취소/확정·상한·손상 복구 포함 전체 `QA21`·단위·E2E 통과 | `qa21Checker.mjs` **688건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(1.6m, 재시도 0, 새로고침 유지 포함). 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-p2-04-d-025-확정-반영--v2-p0-270615-영속화-l2-2026-12-21) | V2-P2-03, [D-025](../DECISIONS.md) | L2 | DONE |
| V2-P2-05 | `D-026` 실제 화면 피드백 반영 (말투·이모지·선택지·캐릭터 확대·`S07` 2화면/표정/클로즈업·`잎콩` 배웅·`S03` 분리) | (1) 공감 우선 중간 톤 + 따뜻한 기본 이모지 소수 허용(`QA21` 금지 이모지 차단·위기 문장/`S09` 미사용), (2) 부적절 선택지 교체(`조마조마해`/`막막해`/`버거워`/`초조해`/`warmDrink`), (3) 구도별 캐릭터 확대(단독 `204~220px`, 3마리 `112~128px`, 오두막 `138~150px`), (4) `S07` **`오늘의 편지 1/2`(`letter`) → `2/2`(`letter-enc`) 2화면 분리**(`quick-30s` 직결 유지) + **따뜻하고 말똥한 표정(`comfort`, `smile: false`)** + **클로즈업 트리오(`.character-stage--close-trio`)** + **`잎콩` 중앙 자체 SVG 편지지 배달 춤·꼬리 살랑**(`reducedMotion` 정지), (5) `S03` A안 시각적 분리(상시 노출), (6) '같이 하기' Phase 4 backlog 등록, (7) `QA21`·단위·Playwright 110건 전체 PASS | `qa21Checker.mjs` **700건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(1.6m, 재시도 0). R32 2차 **PASS**(대상 `76ffc19`). 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-phase-2-종료점검선-1-독립-재검수-r32-2차-2026-12-21--pass) | V2-P2-04, [D-026](../DECISIONS.md) | L2 | DONE |
| V2-P2-06 | Phase 2 R32 1차 REVISE 수정(차단 4건 + 비차단 정리) | (1) `S08` 안내 문구 D-025 정합화·회귀 검증, (2) `S10` 전체 삭제 직후 `reducedMotion`·`soundEnabled`·전역 바 즉시 동기화(단위·E2E), (3) 수동 확인 HTML 4종 최신 경로 갱신·Chrome 4/4 PASS, (4) `RIGHTS` 편지 봉투 SVG 등록·`SCENARIO` D-026 정본 일치·`TEST_REPORT` QA06·QA21 사람 점검표, (5) 비차단(`scenePlayer` 폴백, `qa21Checker` 단독 이모지, `font-size` S10 확인 카드, 노후 문서·주석) | 커밋 `29e152e`(문서 `76ffc19`). R32 2차 독립 재검수 **PASS**: QA21 700건(`E01·E02`만·A0·B0), `node --test` **51/51**, E2E **110/110**(재시도 0), 수동 HTML **4/4**, 결함 주입 3종 검출. 상세: [TEST_REPORT](../testing/TEST_REPORT.md#v2-phase-2-종료점검선-1-독립-재검수-r32-2차-2026-12-21--pass) | V2-P2-05, R32 1차 REVISE | L2 | DONE |

- **원격 반영·후속 조건:**
  - 문구 승인 재확인·수동 확인 완료(2026-12-21). 후속 문구 다듬기(`reply.body.3` `힘 들면`→`힘들면`, `ltr.close.banjjak.1` `— 별둥` 제거)는 머지 후 Phase 4에서 함께 반영 — [backlog](backlog.md#phase-2-종료-후속-2026-12-21).
  - **PR #28 머지(`ca1516b`)·필수 검사(`secret-scan`·`frontend-tests`, [D-022](../DECISIONS.md))·V2/v1 운영 확인·iOS Safari 실기기(`tel:`·효과음·플레이) 확인 완료(2026-12-21)** — [TEST_REPORT](../testing/TEST_REPORT.md#pr-28-머지-후-ci운영-반영실기기-확인-2026-12-21--pass). `76ffc19` 대비 코드 diff 0줄.
  - 점검선 1 공식 통과(`240c744`, R32 2차 PASS) 이후 Phase 3 선행 계획을 아래 §5에 정리했다. 구현은 계획 작업의 범위 밖이다.

## 3. Phase 0에서 이관된 항목

각자의 "필요 시점" 전에 끝낸다. 형식은 이전과 같다.

| ID | 작업 | 수용 기준 | 기록 위치 | 의존성 | 필요 시점 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V2-P0-04 | 근거 수치 원문 대조 | PLANNING_V2 부록 A의 언론 보도 수치를 원문 보고서와 대조, 불일치(예: 우울 유병률 8.8%/8.9%) 수정, 확인 일자 기록 | `docs/planning/PLANNING_V2.md` 부록 | — | 병행 | L1 | TODO |
| V2-P0-05 | 루틴 콘텐츠 초안 | 고민 축 6개의 상황 문장과 장면 12개(6축 × 각 2장면, V2 신규 작성 — [D-024](../DECISIONS.md)), 장면별 감정 단어 3개 이상, 감정 단어 → 덜어내기 매핑, 한 걸음 후보, 편지·답장 조각, 무게별 응원 문구. PLANNING_V2 §4.4·NFR-10 통과. **Phase 2 마감(2026-12-21, R32 2차 PASS):** `D-024`+`D-026` 반영본(`routineContent.js` ≡ `SCENARIO.md` §2~§6 일치, 배지 패턴 외 불일치 0, QA06·QA21 **700건**·점검표 PASS)으로 마감. 후속 문구 다듬기(`reply.body.3` `힘 들면`→`힘들면` 등)와 관찰 반영 3건·배웅/맺음 승인 재확인은 [backlog](backlog.md#phase-2-종료-후속-2026-12-21)로 분리 | `docs/design/SCENARIO.md` "V2 루틴 콘텐츠", `frontend/src/content/routineContent.js` | V2-P0-02, V2-P0-27 | Phase 2 완료 (후속 다듬기 backlog) | L2 | DONE (후속 backlog 분리) |
| V2-P0-06 | 안전 경로 설계 | **완료(2026-12-21, `V2-P2-04`, [D-024](../DECISIONS.md)·[D-025](../DECISIONS.md)):** 전역 바·메뉴명 **`"도움받을 곳"`**, `S09-B` 고정 문구(`109` 무료·24시간 / 문자 `109` 무료 / 카카오톡·앱 `'마들랜'` 데이터 요금 발생 가능 — `129.go.kr/etc/madlan` `madlan_pc.png` 직접 교차 검증 완료 / `1577-0199` 요금 미기재 / `119`, `1388` 미노출, `tel:` 링크), 예외 **`E01·E02`**·이모지 규칙 `QA21` PASS. **iOS Safari 실기기 `tel:` 발신 창 확인 완료(2026-12-21, 사용자 확인)** | `docs/design/SCENARIO.md` "안전 경로", `docs/SECURITY.md`, `frontend/src/features/safetyGuide.js` | — | 완료 | L2 | DONE |
| V2-P0-09 | v1 대사 미사용 확인 | v1 A/B/C 대사를 V2에 사용하지 않음을 확인·기록([D-024](../DECISIONS.md), `SCN-02` 개정으로 범위 축소). **완료(2026-12-21, `V2-P2-03`):** `frontend/src/content/sampleScenario.js`의 `v1 A` 대사를 중립 V2 테스트 픽스처로 교체해 V2 `frontend/src/` 내 `v1 A` 대사 제거 확인 | `docs/design/SCENARIO.md`, `docs/DECISIONS.md`, `frontend/src/content/sampleScenario.js` | V2-P0-02 | 완료 | L1 | DONE |
| V2-P0-10 | V2 화자 배정·말투 확정 | **Phase 2 마감(2026-12-21, R32 2차 PASS, [D-024](../DECISIONS.md)·[D-026](../DECISIONS.md)):** `별둥·버몽·잎콩` 반말 고정(S09 현실 안내만 해요체, 공감 우선 중간 톤·허용 이모지 6종/`S09`·위기 문장 미사용), `S05` 동행(`별둥` 숨쉬기 / `버몽` 쓰다듬기·차 / `잎콩` 걱정 태우기) 문서·코드 반영 및 E2E 확인 완료. 후속 화면 2차 다듬기·승인 재확인 항목은 [backlog](backlog.md#phase-2-종료-후속-2026-12-21)로 분리 | `docs/design/SCENARIO.md`, `docs/design/CHARACTERS.md`, `docs/design/INTERACTION_DESIGN.md`, `frontend/src/features/routineRelief.js` | V2-P0-08, V2-P0-09, V2-P0-27 | Phase 2 완료 (후속 backlog 분리) | L2 | DONE (후속 backlog 분리) |
| V2-P0-15 | 기기 내 데이터 정책 | **완료(2026-12-21, `V2-P2-04`, [D-025](../DECISIONS.md)):** 기기 저장 6종(`userName`·`firstVisitDone`·`letters`·`replies`·`activity`·`prefs.reducedMotion`)·200통 상한(미열람 보호)·`soundEnabled` 미저장·`S10` 인라인 확인 단계 1회·서버 미전송을 `SECURITY.md`·`LocalStore`·`routineMemoryStore.js`·`main.js`·`placeholderScreen.js`에 반영하고 새로고침 유지 E2E·정적 검색·요청 감시 PASS. *(서버 항목 `push_subscriptions`는 Phase 3 설계에서 확정, 개발자 도구 Network 탭 수동 확인은 NOT RUN)* | `docs/SECURITY.md` "개인정보 처리", `docs/DECISIONS.md` `D-025` | — | 완료(기기 저장) | L2 | DONE |
| V2-P0-17 | 환경음·벽난로·호흡 사운드 후보 | 자체 제작 또는 권리 확인 후보의 제작 방식과 권리 상태 v1 BGM(Tone.js 합성 통기타 아르페지오, 원곡 없음 확인)과 모닥불 소리의 V2 이관 여부를 함께 정한다(2026-12-18 사용자 지적, [D-019](../DECISIONS.md)). 이관 시 COMMON-01(사용자 동작 후 재생·음소거 전체 적용·중복 재생 없음)과 QA12 자원 해제 E2E 대상에 포함 | `docs/assets/RIGHTS.md` | V2-P0-16 | 오디오 자산 반영 전 | L1 | TODO |
| V2-P0-19 | Web Push 지원 범위 확인 | 브라우저별 조건과 미지원 안내를 공식 문서 기준으로 기록. 실기기는 Phase 3 검증에서 실행 | [ARCHITECTURE](../ARCHITECTURE.md#v2-p0-19-web-push-지원-범위) | — | Phase 3 착수 전 | L1 | DONE |
| V2-P0-20 | 무료 백엔드 호스팅 선택 | 공식 문서 비교 후 무료 파일럿 후보를 Render + Cloudflare Cron + 별도 V2용 Supabase DB로 선택. NTF-02 허용 오차 5분. 계정·실행 검증 및 공개 운영 판단은 Phase 3 검증에서 진행 | [DECISIONS](../DECISIONS.md#v2-p0-20-무료-docker-호스팅예약-발송-조사) · [TEST_REPORT](../testing/TEST_REPORT.md#v2-phase-3-착수-전-계획-검토) | — | Phase 3 착수 전 | L2 | DONE |
| V2-P0-25 | 친구들의 이야기 초안 | 10~14편(편당 1분 이내), 편별 열림 순서, 응원 부탁 장면과 응원 문장 후보. PLANNING_V2 §4.4·§4.6 준수. 확정은 `[사용자]` | `docs/design/SCENARIO.md` "친구들의 이야기" | V2-P0-08 | Phase 4 착수 전 | L2 | TODO |
| V2-P0-26 | 발송 엔진 부하 측정 계획 | JUnit·JDK 표준 기능을 사용해 새 부하 도구 없이 재현. 합성 분포, 응답·장애 주입, 기준선과 단계별 비교 및 지표를 명시. 실제 측정은 Phase 3 검증에서 실행 | [TEST_PLAN](../testing/TEST_PLAN.md#발송-엔진-비교-v2-p0-26) | — | Phase 3 착수 전 | L2 | DONE |
| V2-P0-27 | 캐릭터 이름 재선정 `[사용자]` | **완료(2026-12-21, `V2-P2-04`, [D-025](../DECISIONS.md)):** **`별둥` (`banjjak`)·`버몽` (`pogeun`)·`잎콩` (`todak`)** 선택·코드/문서 교체 완료 + 사용자 **KIPRIS 상표 탭 9·41·42·44류 동일 명칭 등록·출원 0건 확인 완료**(사전 점검, 법적 유사 판단은 변리사 소관). | `docs/design/CHARACTERS.md`, `docs/assets/RIGHTS.md`, `docs/assets/characters/`, `frontend/` | [D-020](../DECISIONS.md), [D-024](../DECISIONS.md), [D-025](../DECISIONS.md) | 완료 | L2 | DONE |

- `V2-P0-21`(지인 테스트 측정 방식)은 [D-023](../DECISIONS.md)에 따라 [backlog](backlog.md#선택-후속-사용자-검증-d-023)로 이관했다.

## 4. V2 일정 첫 추정 (2026-12-21, `V2-start` 정합화)

- **DONE · L0 · D-019 (A).** 현재 승인된 P0 범위 기준의 계획용 추정이다.
- **실적 근거.** [Phase 0](../archive/v2/phase-00.md)의 기록 기간은 11/29~12/17(12/17 서비스 재정의·P0 확정). [Phase 1](../archive/v2/phase-01.md)은 12/17~12/20(포함 4일)에 프론트 골격·배포·UI 개편·종료 R32 3차를 마쳤다.

| 구간 | 범위 | 기준 | 포함 작업 및 종료 조건 |
| --- | ---: | ---: | --- |
| Phase 2 | 5~9일 | 7일 | 임시 콘텐츠 1세트 연결·E2E, 이름·대사·장면 약 10개·안전 문구 확정 및 반영, 기기 저장·삭제·데이터 미전송, 편지·답장·배웅, QA21과 회귀, R32 및 점검선 1. |
| Phase 3 | 7~14일 | 10일 | 점검선 1 이후 Spring Boot·PostgreSQL·Flyway, Web Push·서비스 워커와 실기기, 예약·다중 워커·복구·응답 처리, 합성 부하 비교, L3 통합 검증·R32 및 점검선 2. |
| Phase 4 | 5~9일 | 7일 | 점검선 2 이후 덜어내기 3종·쉬기·우편함·이야기 10~14편 반영·접근성, 콘텐츠 승인·QA21 재실행·R32. |
| Phase 5 기술 완료 | 4~7일 | 6일 | 통합 QA·실기기/다른 브라우저·스크린리더, 배포 승인·스모크·롤백 검증, README 갱신 3~5일과 최종 R32 1~2일. |

- **D-023 반영 후 합계.** Phase 2 착수부터 V2 기술 완료까지 **21~39일(기준 30일)**. 최초 추정(28~53일)에 포함되었던 사용자 관찰 기간은 [D-023](../DECISIONS.md)으로 분리했다. V3 Phase 0 범위 승인과 선택 후속 지인 테스트(`V2-P0-21`)는 별도로 관리한다.

## 5. V2 Phase 3 개발 계획

범위는 F16과 [D-013](../DECISIONS.md)의 발송 엔진이다. 선행 조사 `V2-P0-19·20·26`의 결과를 아래 작업 순서에 반영했다. 실제 도구 설치·컨테이너 실행 전에 D-017 저장 위치와 `V2-P1-08` 설정을 확인한다.

| ID | 순서와 범위 | 수용 기준 및 의존성 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- |
| V2-P3-01 | Spring Boot·Gradle 골격, PostgreSQL/Flyway·Compose, 멀티 스테이지 빌드 | `backend/Dockerfile`의 JDK·Gradle 빌드 단계 → Java 런타임과 JAR의 비루트 실행 단계. `backend/`가 빌드 컨텍스트이고 `backend/.dockerignore`에서 로컬 산출물·캐시·비밀 파일을 제외한다. API·워커는 같은 이미지를 사용하고 PostgreSQL은 named volume에 둔다. 이미지 빌드·기동, 마이그레이션, 롤백 방법 및 크기·빌드 시간 측정. GitHub Actions는 백엔드·Compose 관련 변경에서 빌드·기동을 검증한다. **진행(2026-12-21):** 구현·로컬 검증 완료(Spring Boot `4.2.0`/Java 21/Gradle `9.9.4`/PG `17.6-alpine`, JUnit 2/2, `.dockerignore` 합성 제외, 멀티 스테이지 `503,365,358B` vs JDK `1,369,790,559B` **-63.25%**, 무캐시·캐시 각 3회 측정, `api`·`worker` 동일 이미지·비루트 `10001`·named volume·Flyway V1·DB 재시작/재생성 영속성 PASS, `ci.yml` `backend-docker` 추가). **미완료:** 주요 버전 사용자 승인([DECISIONS](../DECISIONS.md#v2-p3-01-백엔드-주요-버전-선택-사용자-승인-대기)), GitHub Actions `backend-docker` 실제 러너 실행, **R32 독립 검수**([TEST_REPORT](../testing/TEST_REPORT.md#v2-p3-01-구현-및-로컬-컨테이너-검증-l3-2026-12-21)). [Docker 멀티 스테이지](https://docs.docker.com/build/building/multi-stage/) · [빌드 컨텍스트](https://docs.docker.com/build/concepts/context/) | L3 | IN_PROGRESS |
| V2-P3-02 | 알림 구독 API·서비스 워커·설정 화면 | V2-P3-01 이후. ERD·OpenAPI·입력·요청 제한·CORS·해지·만료·로그 최소화·미지원 안내. QA09~11 및 프론트 회귀. **진행(2026-12-22):** 구현·로컬 검증 완료(`V2__create_push_subscriptions.sql` `VARCHAR(64)`+CHECK·AES-256-GCM 암호화, `docs/openapi/v2-reminders-openapi.yaml`, `ReminderController`·`RateLimitFilter`·`WebCorsConfig`·`sw.js`·`pushSupport.js`·`pushClient.js`·`settingsScreen.js`). JUnit+PG17.6 **18/18**(스킵 0), 라이브 HTTP 스모크(`200/201/204/400/401/403/409/429`·CORS·로그 미노출), `node --test` **57/57**, QA21 **745건**(A0·B0), E2E **124/124**(재시도 0). **미완료/인계:** **R32 독립 검수**, 실기기 Web Push(`V2-P3-04`), CI `backend-docker` 실행, 정책 결정(`NTF-05` vs `D-025` IndexedDB 금지, `gureum_v2_notification` 저장 키 확인) | L3 | IN_PROGRESS |
| V2-P3-03 | 예약 발송·다중 워커·복구·부하 비교 | V2-P3-01·02 이후. PostgreSQL 통합으로 제약·잠금·시간대·임대·재시도 동작 확인. QA16~18, 인덱스 비교 및 측정 결과 기록 | L3 | TODO |
| V2-P3-04 | 무료 파일럿·실기기·독립 검수 | V2-P3-01~03 이후. Render·Cloudflare·별도 V2 Supabase의 무료 조건과 계정 한도 확인 후 합성 데이터로 실행. 비용·정시성·보안·복구 근거, R32, D-014 점검선 2. 공개 운영은 별도 배포 승인 | L3 | TODO |

- `.dockerignore`는 컨테이너화하는 서비스별로 둔다. Phase 3 대상은 `backend/`이며, FastAPI가 도입되는 시점에 `ai/`의 별도 컨텍스트·`.dockerignore`를 검토한다. V2 프론트는 D-015에 따라 Vercel 정적 배포를 사용한다.
- 수치 산출 방법, 무료 환경/실기기 확인 기준과 NOT RUN 기록 위치는 [TEST_PLAN](../testing/TEST_PLAN.md#phase-3-검증-계획과-기술적-근거)에 둔다. 실행 절차·환경변수 계약·복구 방법은 구현 시 [OPERATIONS](../OPERATIONS.md)에 반영한다.
