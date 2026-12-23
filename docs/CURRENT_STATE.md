# 현재 상태

> 마지막 갱신 2026-12-23 · V2 Phase 3 진행 중(외부 파일럿 대기) · **Phase 4 병행 착수 승인([D-029](DECISIONS.md))**, 개발은 Antigravity.

## 대상 버전·Phase

- **V2 Phase 2 종료 · D-014 공식 점검선 1 통과(2026-12-21)** — 종료 독립 검수(R32) 1차 REVISE(대상 `298adef`) → 수정 `V2-P2-06`(`29e152e` / 문서 `76ffc19`) → **2차 PASS**(대상 `76ffc19`, 근거 [TEST_REPORT](testing/TEST_REPORT.md#v2-phase-2-종료점검선-1-독립-재검수-r32-2차-2026-12-21--pass), 상세 [phase-02.md](archive/v2/phase-02.md)). **PR #28 머지(`ca1516b`)·CI·V2/v1 운영 배포·iOS Safari 실기기(`tel:`·효과음·플레이) 확인 완료**([TEST_REPORT](testing/TEST_REPORT.md#pr-28-머지-후-ci운영-반영실기기-확인-2026-12-21--pass)). 완료 `V2-P2-01~06`, `V2-P0-05·06·09·10·15·27`.
- **V2 Phase 1 종료(2026-12-20)**: Phase 종료 독립 검수(R32) 1차·2차 REVISE → 3차 **PASS**(대상 `3eba924`, PR #25, [TEST_REPORT](testing/TEST_REPORT.md#v2-p1-12-독립-재검수-r32-3차-2026-12-20--pass)). 완료 V2-P1-01·03·04·05·06·07·09·10·11·12, 이관 V2-P1-02(잔여분)·08. V2 Phase 0은 2026-12-17 종료: P0 범위 확정([D-014](DECISIONS.md)), 독립 검수(R32) 1차 REVISE → 2차 PASS([TEST_REPORT](testing/TEST_REPORT.md))
- 2026-12-17 서비스 재정의([D-009](DECISIONS.md)): 대학 ~ 첫 취업 전환기 청년이 오두막 친구들에게 털어놓고, 덜어 내고, 응원받아 다시 나아가는 3분 루틴
- [D-023](DECISIONS.md)에 따라 V2 Phase 5는 기술·운영 검증과 R32 PASS로 완료한다. V3는 V2 기술 완료 후 Phase 0 범위를 승인받아 합성 입력 기반 문구 비교부터 진행한다. 지인 테스트는 최종 검증 빌드의 선택 후속 검증이다.

## 버전별 상태

| 버전 | 상태 | 핵심 문서 |
| --- | --- | --- |
| v1 | 운영 중. 루트 `index.html` + Supabase 방명록, Vercel 배포. 실제 아티스트 곡에서 영감을 받은 비공식 팬메이드 | [archive/v1](archive/v1/) |
| v2 | **Phase 2 종료 · 점검선 1 통과 · PR #28 머지(`ca1516b`). Phase 3 진행 중.** `V2-P3-01~03` `DONE`(R32 2차 PASS, 대상 `5ed71a4`). `V2-P3-04` `IN_PROGRESS`. D-028 구현 `8ff2a0b`의 R32 1차 판정은 **REVISE**였고, 수정 커밋 `5369838`이 재검수 **PASS**를 받았다(JDK 21·PostgreSQL 17.6 59건 통과, 선택 벤치마크 1건 미실행, 검수본과 커밋 동일성 확인). **원격 push 완료**(`feat/v2-phase3`, R13 검사 0건, 2026-12-23). 외부 리소스 생성은 사용자 계정 로그인·결제수단 미등록 확인 대기 중이며, 7일 합성 파일럿·실기기·Phase 3 종료 검수와 점검선 2는 남아 있다. **Phase 4는 [D-029](DECISIONS.md)에 따라 파일럿과 병행 착수**(`feat/v2-phase3`에서 분기, 축소 대상이 아닌 항목부터). | [실행 큐](tasks/active.md#5-v2-phase-3-개발-계획) · [D-028](DECISIONS.md#v2-p3-04-파일럿-전-갭-해소-d-028) · [수정 검증](testing/TEST_REPORT.md#v2-p3-04-g1g2-r32-지적-수정-검증-2026-12-23) |
| v3 | AI 개인화 범위 후보(DRAFT). V2 기술 완료 후 비교 실험 범위 승인([D-023](DECISIONS.md)) | [PLANNING_V3](planning/PLANNING_V3.md) · [PRD_V3](planning/PRD_V3.md) |

## 완료 및 최근 검증 이력

- 2026-12-21 **PR #28 머지(`ca1516b`) 후 CI·운영 배포·v1 불변·iOS Safari 실기기 확인 PASS:** PR #28·`main` push CI(`50672911127`) `secret-scan`·`frontend-tests` SUCCESS, `76ffc19` 대비 코드 diff 0줄, V2 운영 핵심 6파일 HTTP 200·완전 일치, v1 `200`/`99,913B`/SHA-256 일치, 사용자 iOS Safari 실기기(효과음·플레이·`S09 도움받을 곳` `tel:` 발신 창) 확인 완료. PR #28 체크리스트 `[x]` 반영. D 드라이브는 **NTFS 931.5GB(여유 885.9GB)** 교체·`npm` 캐시(`D:\dev\npm-cache`) 확인(`FNM_DIR`·`GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH`·Docker 디스크 이미지 위치는 잔여 확인). 상세: [TEST_REPORT](testing/TEST_REPORT.md#pr-28-머지-후-ci운영-반영실기기-확인-2026-12-21--pass).
- 2026-12-21 **V2 Phase 2 종료 · D-014 공식 점검선 1 통과(R32 2차 PASS):** 검수 브랜치 `MyungjuKim0524/phase2-2nd-dev-check`의 `6f813a6`을 `240c744`로 반영. 대상 `76ffc19`(제품·테스트 변경 `29e152e`, 비교 기준 `298adef`). 1차 차단 4건 해소·회귀 없음. 검수자 직접 재실행: `qa21Checker` **700건**(예외 `E01·E02`만, 실패 0), `node --test` **51/51**, Playwright E2E **110/110**(`CI=1`, 재시도 0), 수동 HTML **4/4** PASS, 경계 파일 diff 0줄, 독립 결함 주입 3종 검출. 근거: [TEST_REPORT](testing/TEST_REPORT.md#v2-phase-2-종료점검선-1-독립-재검수-r32-2차-2026-12-21--pass). 미해결·`NOT RUN`은 아래 절 유지.
- 2026-12-21 **Phase 2 R32 1차 REVISE 수정(`V2-P2-06`, L2, 로컬 검증, 커밋 `29e152e`):** 1차 R32(대상 `298adef`) REVISE 차단 4건(`S08` 안내 문구 D-025 정합화, `S10` 삭제 직후 모션·소리·전역 바 즉시 초기화, 수동 확인 HTML 4종 복구, RIGHTS·SCENARIO·QA06/QA21 사람 점검표 동기화)과 비차단 정리를 수정했다. 로컬 재검증: QA21 700건(`E01·E02`만·A0·B0), 단위 **51/51**, E2E **110/110**(재시도 0), 수동 HTML **4/4** PASS. *(이후 R32 2차 PASS로 종료 — 위 항목 참조)*([TEST_REPORT](testing/TEST_REPORT.md#v2-phase-2-r32-1차-revise-수정-및-재검증-l2-2026-12-21), [active.md](tasks/active.md#2-v2-phase-2-종료-2026-12-21--d-014-공식-점검선-1-통과)).
- 2026-12-21 **V2-P2-05 `D-026` 실제 화면 피드백 반영 및 `S07` 후속 보완(L2, 로컬 검증):** 공감 우선 중간 톤·따뜻한 기본 이모지 소수(`💛`, `☕`, `🌿`, `✨`, `💌`, `🐾`, `🌙` — 금지 이모지 차단·`S09`/위기 문장 미사용), 부적절 선택지 교체(`ahead.interview` `설레`→`조마조마해`, `ahead.firstTime` `설레`→`막막해`, `exhausted.tears` `무감각해`→`버거워`, `career.leftBehind` `막연해`→`초조해`, `talk.alone` 한 걸음→`warmDrink`), 구도별 캐릭터 확대(단독 `204~220px`/320px `162px`, 3마리 `112~128px`, 오두막 `138~150px`), `S07` **`오늘의 편지 1/2`(`letter`) → `2/2`(`letter-enc`) 2화면 분리** + **따뜻하고 말똥한 표정(`comfort`, `smile: false`)** + **클로즈업 트리오(`.character-stage--close-trio`: `118/146/168px`, `버몽` 중앙 전진)** + **`잎콩` 중앙·자체 SVG 편지지·방방 뛰기/꼬리 살랑 배웅**(`reducedMotion` 정지), `S03` A안 시각적 분리(상시 노출 유지). '같이 하기' 단계는 Phase 4 backlog 등록. 검증: `QA21` **700건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(1.6m, 재시도 0). 상세: [TEST_REPORT](testing/TEST_REPORT.md#v2-p2-05-d-026-실제-화면-피드백-반영-l2-2026-12-21).

- 2026-12-21 **V2-P2-04 `D-025` 확정 반영 — `V2-P0-27` KIPRIS 0건·`V2-P0-06` `'마들랜'` 교차 검증·`V2-P0-15` 기기 저장 영속화(L2, 로컬 검증):** `별둥·버몽·잎콩` KIPRIS 9·41·42·44류 0건 확인(사용자), `https://www.129.go.kr/etc/madlan` 내 공식 포스터(`madlan_pc.png`) 직접 열람 교차 검증 후 `S09`에 **`문자 109 무료, 카카오톡·앱 '마들랜'은 데이터 요금 발생 가능`** 문구 반영(`E01` 동기화). `V2-P0-15` 기기 저장 6종(`userName`, `firstVisitDone`, `letters`, `replies`, `activity`, `prefs.reducedMotion`) 영속 어댑터, 편지·답장 **200통 상한(미열람 보호)**, `S10` **인라인 삭제 확인 1회**(`[정말 지우기]`/`[취소]`, `Escape` 취소) 구현. 검증: `QA21` **688건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(1.6m, 재시도 0, 새로고침 유지·삭제 취소/확정 포함). 상세: [TEST_REPORT](testing/TEST_REPORT.md#v2-p2-04-d-025-확정-반영--v2-p0-270615-영속화-l2-2026-12-21).

- 2026-12-21 **V2-P2-03 `V2-session-B` 11개 문서·[D-024](DECISIONS.md) 1차 확정분 반영 및 QA 재실행(L2, 로컬 검증):** `V2-session-B`의 결정(`D-023` → `vendace`에서 `V2-start` `D-023` 충돌 방지를 위해 **`D-024`**로 재번호)을 문서·`docs/assets/characters/`·`frontend/`·테스트에 전면 반영했다. 캐릭터 이름 **`별둥·버몽·잎콩`**(`방긋·뭉게·총총` 폐기), 전역 바·메뉴 **`"도움받을 곳"`**, `S09-B` 고정 문구(`109` 무료·24시간 / `1577-0199` 요금 미기재 / `119`, `1388`·`'마들랜'` 화면 미노출, `tel:` 링크), `6축×12장면`·`11` 한 걸음·`greet/enc/ltr/short/reply/bye`, `S05` 동행(`별둥` 숨쉬기 / `버몽` 쓰다듬기·차 / `잎콩` 걱정 태우기), `sampleScenario.js`의 `v1 A` 대사 제거(`V2-P0-09`), `QA21` 승인 예외 **`E01·E02`** 및 이모지 규칙(`AE01·BE01`) 반영. 검증: `QA21` **684건** PASS(`E01·E02`만 적용, A0·B0), `node --test` **48/48 PASS**, Playwright E2E 초기 102/110 → 4대사 장면 헬퍼 2곳 수정 후 재실행 **24/24 PASS**(합계 **110/110** 시나리오 통과, 재시도 0). 잔여: `V2-P0-15` 영속화, KIPRIS 9·41·42·44류 점검, `'마들랜'` 공식 원문 1회 대조, Phase 2 R32 독립 검수. 상세: [TEST_REPORT](testing/TEST_REPORT.md#v2-p2-03-v2-session-b-11개-문서d-024-반영-및-qa-재실행-l2-2026-12-21).

- 2026-12-21 **V2-P2-02 메모리 전용 다음 날 답장·우편함(`S08`) 및 D-023·일정 추정 정합화(L2, 로컬 검증)**: `V2-P0-15`는 2종(`userName`, `firstVisitDone`)만 승인됨을 확인하고 미승인 항목은 `localStorage` 미저장(메모리 전용 `routineMemoryStore.js`·`S08` 우편함)으로 구현했다. `S02` `새 답장 1` 배지 가시 상태 14px·벽 영역 안 배치(`320~390px`)·`page.clock` 기반 다음 날 해금/무만료/시계 역행/`[해냈어]` 멱등/전체 삭제(`QA14·07` 메모리 범위), `QA06` 임시 콘텐츠 응원 원칙 자동·사람 점검, `QA21` 370건(임시 100건) A0·B0 PASS, `node --test` **48/48 PASS**, Playwright E2E **110/110 PASS**(재시도 0). `V2-start`의 `D-023`·일정 첫 추정(21~39일/기준 30일)을 정합화했다. `V2-session-B` 작업본 변경 0건(B 승인 근거 미확인). 공식 점검선 1 미통과. 상세: [TEST_REPORT](testing/TEST_REPORT.md#v2-p2-02-메모리-기반-다음-날-답장우편함-s08-및-d-023-정합화-l2-2026-12-21).

- 2026-12-21 **V2-P2-01 임시 콘텐츠 1세트 루틴 0~5단계·안전 경로 연결 완료(L2, 로컬 검증)**: [D-019](DECISIONS.md) (B)에 따라 `routineContent.js`(`contentStatus: "temporary"`, `isTemporary: true`)·`routineValidator.js`·`routineDomain.js`·`S03~S07`·`S09(crisis)`·`qa21Checker.mjs`를 구현하고 S01·S02 정상 진입점에서 연결했다(`S04-sample` 라우트 제거). 미승인 저장 항목은 메모리(`AppState.memoryRecords`)에만 두고 `localStorage` 허용 키 2개를 유지했다. 검증: QA21 354건(임시 100건) A0·B0 PASS, `node --test` **45/45 PASS**, Playwright E2E **98/98 PASS**(QA01·02·03·04·08·12·배경·UI·글자 크기 전수, desktop+Pixel 7, 재시도 0). 저장·답장 인계 형식은 [ARCHITECTURE](ARCHITECTURE.md#phase-2-루틴편지답장-데이터-형식-계약-저장답장-인계용-v2-p2-01), 결과는 [TEST_REPORT](testing/TEST_REPORT.md#v2-p2-01-임시-콘텐츠-루틴-05단계-연결검증-l2-2026-12-21). 공식 점검선 1은 미통과(확정 콘텐츠·저장 정책·R32 대기).

- 2026-12-20 **V2 Phase 1 종료**: 종료 독립 검수(R32) 1차 REVISE(`9b646e3`, 지적 4건 → `04049d3` 수정) → 2차 REVISE(`bcd9eba`, S01 소개 단락 13.44px → 사용자 예외 승인, [SCREEN_DESIGN §6.4](design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통)) → V2-P1-12 화면 전체 글자 크기 전수 E2E(`frontend/tests/e2e/font-size.spec.mjs`) 추가 → 3차 **PASS**(`3eba924`, 단위 36/36·Playwright 78/78·독립 결함 주입 3종 검출, [TEST_REPORT](testing/TEST_REPORT.md#v2-p1-12-독립-재검수-r32-3차-2026-12-20--pass)). PR #25 머지(`d4efc29`) 후 CI PASS, 수정본 V2 운영 반영·v1 응답 불변 확인([TEST_REPORT](testing/TEST_REPORT.md#pr-25-머지-후-ci운영-반영-확인-2026-12-20--pass)). 일정 추정 순서 변경·V2-P1-09 배포 확인 대체는 사용자 승인([D-019](DECISIONS.md) 개정).

- 저장소 폴더·문서 구조 세팅 ([D-001](DECISIONS.md), [D-002](DECISIONS.md), [D-003](DECISIONS.md))
- V2 배포 구조 결정: 별도 Vercel 프로젝트, v1 무변경 ([D-015](DECISIONS.md), V2-P1-01)
- Phase 0 독립 검수 1차(REVISE) 지적 반영: 표현 금지 원칙을 PRD_V2 NFR-10·QA21로 연결 ([D-016](DECISIONS.md))
- V2 Phase 0 종료: 독립 검수 재검수 PASS, V2-P0-23 완료 ([archive/v2/phase-00.md](archive/v2/phase-00.md))
- 개발 작업 폴더 `D:\dev\call-your-name` 새 clone 생성, 개발 환경 저장 위치 정책 수립 ([D-017](DECISIONS.md), AGENTS R33)
- 독립 IP 전환 결정 ([D-004](DECISIONS.md))
- 운영 규칙 보강: 검증 수준 L0~L3·독립 검수·push 전 비밀값 검사·문서 상태 표기 도입 ([D-007](DECISIONS.md), AGENTS R13·R31·R32)
- CI `secret-scan`(gitleaks) 추가 및 main 브랜치 보호 적용, 자동 머지는 보류 ([D-008](DECISIONS.md), [SECURITY](SECURITY.md))
- AGENTS.md 경량화: 생명주기 표·작업 지시 형식을 [PROCESS.md](PROCESS.md)로 분리. 규칙(R01~R32)과 번호는 변경 없음
- V2-P0-12 운영 방명록 백업: 2026-11-23 백업 완료(CSV 5행, 사용자 로컬·저장소 밖 보관, 파일 존재만 확인). 별도 작업 없음
- V2-P0-01 `index.html` 현재 구조 정리 ([ARCHITECTURE.md v1 현황](ARCHITECTURE.md#v1-현황))
- V2-P0-02 A/B/C 장면 흐름·대사 목록화 및 `storyboard.md` 대조 ([SCENARIO.md](design/SCENARIO.md))
- 서비스 재정의 ([D-009](DECISIONS.md)): 대상 축소, 3분 루틴 설계, 국내 통계·연구 문헌·유사 서비스 조사([PLANNING_V2 부록](planning/PLANNING_V2.md#부록-근거-자료)), V2·V3 기획·PRD 교체(구체 상황 장면, 덜어내기, 응원 원칙, 편지·배웅), Phase 0 작업 목록 재작성. D-005·D-006 대체
- Phase 0 완료 기준 축소 ([D-010](DECISIONS.md))
- 재방문 장치 보강: 다음 날 답장, 친구들의 이야기 ([D-011](DECISIONS.md), V2-P0-24)
- V2 P0 범위 승인과 점검선 2개 ([D-014](DECISIONS.md), V2-P0-22)
- 백엔드 심화: F16 알림을 정시 발송 엔진과 로컬 부하 측정으로 확장 ([D-013](DECISIONS.md), PRD_V2 NTF-08~12)
- V2-P0-07 서비스 제목 「구름에 기대」·캐릭터 콘셉트 확정 ([D-012](DECISIONS.md), [CHARACTERS](design/CHARACTERS.md))
- V2-P1-03 `frontend/` 골격과 데이터 주도 장면 엔진, 그래프 유효성 검증, 자원 해제(`ResourceScope`·`NavigationController`·`AudioManager`), `textContent` 전용 렌더러, 샘플 경로 A 구현 및 아키텍처 초안 기록 ([ARCHITECTURE](ARCHITECTURE.md), [TEST_REPORT](testing/TEST_REPORT.md), [archive/v2/phase-01.md](archive/v2/phase-01.md))
- V2-P0-08 캐릭터 신규 정의 완료(2026-12-18): 연상 요소 점검 통과(실존 아티스트는 사용자 확인, 기존 IP는 작성자 판단). 성격·관계·말투는 V2-P0-10으로 이관 ([CHARACTERS §5](design/CHARACTERS.md#5-연상-요소-점검-v2-p0-08-통과-조건-2026-12-18-완료))
- V2-P0-11 캐릭터 그래픽 완료(2026-12-18): 외형·소품·포즈 확정(구름 날개, 포근이 버터색 머그컵), Gemini 이용 조건 확인 후 사용자 승인으로 `docs/assets/characters/`에 반입 ([CHARACTERS §6](design/CHARACTERS.md#6-그래픽-자산-상태), [TEST_REPORT](testing/TEST_REPORT.md))
- V2-P1-04 새 캐릭터 적용 완료(2026-12-18): 확정 SVG를 `frontend/`에 통합(`characterSvg.js`·안전 변환기 `svgDom.js`·`characters.css`·`index.html` 공용 defs), 오두막(S02)·장면 플레이어에서 렌더, 이미지 변환(IP-03) 함수. 단위·통합 29/29, 실제 Chrome 수동 확인·좁은 화면 PASS ([ARCHITECTURE](ARCHITECTURE.md), [TEST_REPORT](testing/TEST_REPORT.md), [archive/v2/phase-01.md](archive/v2/phase-01.md))
- V2-P1-05 오두막(S02)·첫 방문(S01) 완료(2026-12-18): S01(오프닝·이름 입력·기억 선택·오두막/친구 소개·서비스 성격 안내·안전 안내 링크·첫 루틴 연결·건너뛰기), S02 메뉴 6개 및 이름 기억/삭제, 전역 바 "안전 안내"(S09 임시 화면·직전 단계 복귀), S02 외 화면 "오두막으로"·Escape, `gureum_v2_` 저장 키 2종([SECURITY](SECURITY.md)). 구현 후 분리 재검증에서 결함 1건(이름을 비운 채 기억 체크 시 기본 호칭 저장)과 기존 수동 확인 페이지 3개 회귀를 찾아 수정. 단위·통합 35/35, 실제 Chrome 수동 확인 4페이지 PASS(28·24·37·3건) ([TEST_REPORT](testing/TEST_REPORT.md), [archive/v2/phase-01.md](archive/v2/phase-01.md))
- V2-P0-15 기기 내 데이터 정책 일부 확정(2026-12-18, 작업은 진행 중): 이름·첫 방문 완료 표시 두 항목의 저장·삭제·서버 미전송을 [SECURITY](SECURITY.md#v2-기기-내-데이터-정책-v2-p0-15-부분-확정)에 기록하고 V2-P1-05 구현과 대조. 나머지 항목은 Phase 2 전 확정
- V2-P1-02 운영 문서 작성(2026-12-18, 작업은 진행 중): [OPERATIONS](OPERATIONS.md) 신설·AGENTS 3.2 계층 등록(L3 운영, 사용자 승인). 생성 전 v1 기준값 측정(응답 SHA-256이 저장소 `index.html`과 일치)
- V2-P1-07 V2 Vercel 프로젝트 생성 및 R32 독립 검수 완료. v1 응답 기준값 일치·V2 배포 파일의 대상 커밋 일치·저장소 루트 파일 404·기본 브라우저 동선 확인 ([OPERATIONS §5](OPERATIONS.md#5-v2-vercel-프로젝트-생성-v2-p1-07-사용자-수행), [TEST_REPORT](testing/TEST_REPORT.md#v2-phase-1-종료-독립-검수-r32))
- V2-P1-09 오두막 배경 완료(2026-12-20): 순수 CSS 배경(판자 벽·램프·벽난로, 외부 자산 없음)·모션 줄임 시 정지, 사용자 연상 점검 확인([RIGHTS §1](assets/RIGHTS.md#1-그래픽)), 운영 배포본 배경 확인(1차 R32), 320px 장면 넘침 수정·재검수 해소 ([TEST_REPORT](testing/TEST_REPORT.md))
- V2-P1-10 S02 UI 방향 확정(2026-12-19, 후속 확인 6건도 처리): 시안 4종을 실제 Chrome으로 비교·측정하고 사용자가 "구름 배경 + 위 흰 바 + 방 80%"를 확정([D-021](DECISIONS.md), [SCREEN_DESIGN §6](design/SCREEN_DESIGN.md), [TEST_REPORT](testing/TEST_REPORT.md)). 제품 코드 변경 없음
- V2-P1-11 UI 개편 적용 완료(2026-12-20, 사용자 육안 확인·승인 완료): D-021(육안 검수 6차례 개정 포함) 구성(구름 하늘·전역 바 자체 SVG 스피커/모션 아이콘·S02 전용 설정 버튼·320px 한 줄 바·방 80% 정중앙 배치·벽난로 순수 배경화 및 `그냥 쉬러 왔어(S05)` 고민 선택지 이동·발화 순백 말풍선·전 화면 역할 칩 제거·S01 중복 제거 및 3단 위계·장면 버튼 재배치·5역할 시맨틱 색 통일·개발 표기 제거) 적용. 단위 **36/36**, 전체 Playwright E2E **70/70 PASS**(재시도 0), 캡처 8장(`docs/assets/screenshots-v2/v2-p1-11-*.png`) ([DECISIONS D-021](DECISIONS.md#ui-개편-적용-및-사용자-육안-검수-개정-d-021--v2-p1-11-2026-12-20), [SCREEN_DESIGN §6.4](design/SCREEN_DESIGN.md), [TEST_REPORT](testing/TEST_REPORT.md))
- V2-P1-06 E2E·CI 완료(2026-12-18, PR #20 머지): Playwright 도입 승인([D-018](DECISIONS.md)), `frontend/tests/e2e/`에 QA01·QA12 자원 해제 자동화. 데스크톱·모바일 에뮬레이션 38/38 PASS(전체 연속 2회), 결함 주입 2종으로 테스트가 실제로 실패함을 확인, `node --test` 35/35 유지. `ci.yml`에 `frontend-tests` job 추가, **GitHub Actions에서 단위·통합 35/35·E2E 38/38 PASS**(러너 Chrome 158, 1회 실행) ([TEST_REPORT](testing/TEST_REPORT.md), [archive/v2/phase-01.md](archive/v2/phase-01.md))
- V2-P0-18 S01~S11 화면 목록·이동 경로 완료(2026-12-18): 화면별 진입·나가는 곳, S02 메뉴 진입·복귀, 모든 화면 전역 바의 안전 안내(S09) 진입과 돌아가기 규칙, 결정이 필요한 항목 ([SCREEN_DESIGN](design/SCREEN_DESIGN.md))
- V2-P0-16 자산 출처·이용 조건 목록 완료(2026-12-18): [RIGHTS](assets/RIGHTS.md)에 그래픽·음원·폰트·라이브러리와 v1 폐기 목록, Gemini 이용 조건·금지된 사용 정책 대조, 수용 항목·재확인 조건 기록
- 재정의 후 문서 정리: AGENTS R19를 현재 데이터 항목 기준으로 갱신(폐기 기능 용어 제거, 보호 범위 축소 없음), 기획·PRD 절 순서 정리

## 다음 작업

1. **V2 일정 첫 추정([D-019](DECISIONS.md), Phase 2~5):** `V2-start` 정합화 기준 21~39일(기준 30일, [active §4](tasks/active.md#4-v2-일정-첫-추정-2026-12-21))이 작성돼 있다. Phase 2 실적과 대조해 필요 시 갱신한다.
2. **Phase 3 선행 계획 완료([D-019](DECISIONS.md) (C)):** `V2-P0-19·20·26` 문서 검토 완료. 무료 파일럿 후보는 Render Free + Cloudflare Workers Free Cron + 별도 V2용 Supabase Free PostgreSQL이다. NTF-02 허용 오차는 5분이다. 구현 순서와 수용 기준은 [active §5](tasks/active.md#5-v2-phase-3-개발-계획), 측정 절차는 [TEST_PLAN](testing/TEST_PLAN.md#phase-3-검증-계획과-기술적-근거)에 있다.
3. **원격 반영·머지 후 확인 완료(2026-12-21, PR #28 `ca1516b`):**
   - 필수 검사 `secret-scan`·`frontend-tests`([D-022](DECISIONS.md)) PR·`main` push 모두 SUCCESS, `76ffc19` 대비 코드 diff 0줄, V2 운영 6/6 일치, v1 SHA-256 일치, iOS Safari 실기기(효과음·플레이·`S09` `tel:` 발신 창) 확인 완료.
   - 후속 문구 수정(`reply.body.3` `힘 들면`→`힘들면`, `S07` `ltr.close.banjjak.1` `— 별둥` 제거)은 Phase 4에서 함께 반영([backlog](tasks/backlog.md#phase-2-종료-후속-2026-12-21)).
4. **V2 Phase 4 병행 착수([D-029](DECISIONS.md), [active §6](tasks/active.md#6-v2-phase-4-병행-착수-d-029)):** Antigravity에서 `feat/v2-phase3` 기준 새 브랜치로 시작. 순서 (a) 문구 다듬기·쉬러 왔어·우편함·접근성 → (b) `V2-P0-25` 이야기 초안·사용자 승인 후 구현 → (c) 덜어내기 3종은 점검선 2 판단 후 구현. 동시에 `V2-P3-04` 외부 리소스 생성(사용자)·7일 파일럿·실기기를 진행한다.
5. [V2-P1-08](tasks/active.md) D 드라이브 환경변수 마무리(`FNM_DIR`, `GRADLE_USER_HOME`, `PLAYWRIGHT_BROWSERS_PATH`, Docker 디스크 이미지 위치 확인) `[사용자]` (D 드라이브 NTFS 1TB 교체 완료)

Phase 2 종료 기록은 [archive/v2/phase-02.md](archive/v2/phase-02.md)(Phase 1: [archive/v2/phase-01.md](archive/v2/phase-01.md), Phase 0: [archive/v2/phase-00.md](archive/v2/phase-00.md)). 읽는 순서는 AGENTS.md 3.3.

## 차단 요소

- 없음. Phase 2 종료·점검선 1 통과(2026-12-21). 원격 push·PR 생성 승인 완료(2026-12-21). 운영 배포 확인은 PR 머지 후 진행.

## 미해결 위험

- **Phase 3 잔여 `NOT RUN` (2026-12-22, 정책 결정 5건은 [D-027](DECISIONS.md) 해소 완료):**
  - *(해소 2026-12-22, [D-027](DECISIONS.md) 사용자 승인: ① `U1`·`U2` 불명확 구간=결정안 A 비재시도 `FAILED` 격리·계측 및 `NTF-09`/`QA17` 해석, ② `D-025` 유지·`NTF-05` 이름 없는 고정 문구 개정, ③ `gureum_v2_notification` 7번째 조건부 키 승인, ④ `V2-P3-01` 백엔드 주요 버전 확정, ⑤ D-017 Docker VHDX 현재 D NTFS 경로 충족 확정)*
  - **잔여 `NOT RUN` (2026-12-23 갱신):** `V2-P3-01~03` L3 R32는 2차 **PASS**로 해소. 남은 항목: GitHub Actions `backend-docker` 실제 러너 실행(PR 시), `10k w4_b50` 참고 벤치마크(선택), `V2-P3-04`(G1~G4 코드 R32·외부 파일럿·Web Push 실기기). 공개 운영 채택은 파일럿 결과와 별도 배포 승인에 따른다. [TEST_REPORT](testing/TEST_REPORT.md#v2-p3-010203-l3-독립-재검수-r32-2차-2026-12-23--pass)
- **로컬 실행 환경 참고(2026-12-23 `V2-P3-04` 세션 실측 갱신):** Docker VHDX 경로(`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`, **`11,228,151,808 B`**, 최종 수정 `2026-12-23 01:35:10`)는 [D-027](DECISIONS.md)으로 D-017 충족 확정. `docker version` Client `29.10.2` / **Server 미연결**(`//./pipe/dockerDesktopLinuxEngine` 없음) → 본 세션 컨테이너 검증 `NOT RUN`. `C:` 여유 `64.0 GB` / `D:` 여유 `878.3 GB`, 호스트 `java`·`gradle` 미설치, `C:\Users\kpsone\.gradle=False`, 기존 `C:\Users\kpsone\.m2=True`·`C:\Users\kpsone\AppData\Local\ms-playwright=True` 잔존, `FNM_DIR=C:\dev\fnm`, `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정(`V2-P1-08` 잔여, 영구 설정 변경 없음).
- **`V2-P3-04` 무료 파일럿 잔여 위험·승인 대기(2026-12-23 갱신, [D-028](DECISIONS.md#v2-p3-04-파일럿-전-갭-해소-d-028)):** 기술 갭 G1~G4는 구현 및 로컬 검증, G1·G2 수정본 R32 재검수 PASS, G5 해소, G6은 "매분 Cron 유지 + Render 워크스페이스 단독·결제수단 미등록"으로 결정, Supabase는 v1과 분리된 남은 1개 슬롯 사용으로 결정. **남은 위험:** ① 순수 JDK Web Push 구현은 RFC 벡터·자체 수신기로만 확인 — 실제 푸시 서비스(FCM·APNs·Mozilla) 수락은 실기기 파일럿 전까지 미검증, ② Render 앞단의 `X-Forwarded-For` 실제 형태 미확인(정확도만 영향, 위조 우회 불가), ③ `SERVER_PORT`를 Render에 설정하면 `PORT`를 무시함(OPERATIONS §11.4에 금지 명시), ④ 외부 리소스 생성·결제수단 미등록 확인·7일 파일럿·실기기·점검선 2는 `NOT RUN`(사용자 계정 필요, 원격 push는 2026-12-23 완료).
- **Phase 4 병행 착수 위험([D-029](DECISIONS.md#phase-4-병행-착수-d-029), 2026-12-23):** ① 파일럿에서 Phase 3 결함이 나오면 Phase 3 수정과 Phase 4 개발이 같은 시기에 겹침(수정은 `feat/v2-phase3`에서 하고 Phase 4로 가져옴), ② Phase 4 브랜치는 `main` 미머지 Phase 3 위에 쌓이므로 Phase 3 PR 머지 전까지 Phase 4 PR을 `main`에 열 수 없음, ③ 점검선 2에서 축소가 결정되면 (b) 이야기 편수 계획이 줄어들 수 있음(덜어내기 구현은 판단 후라 낭비 없음).

- **Phase 2 머지 후 잔여 `NOT RUN` (2026-12-21, [TEST_REPORT](testing/TEST_REPORT.md#pr-28-머지-후-ci운영-반영실기기-확인-2026-12-21--pass)):**
  - *(해소 2026-12-21: PR·`main` push CI SUCCESS, 운영 배포 V2 6/6·v1 불변, `S09` `tel:` 발신 창·효과음·플레이 iOS Safari 실기기 확인, 수동 확인·`S07 2/2` 육안 확인)*
  - 개발자 도구 Network 탭 수동 확인(Playwright·독립 스크립트 요청 기록으로 외부 요청 0 확인은 완료)
  - Android 실기기·Firefox·스크린리더(VoiceOver/TalkBack)·실제 OS 모션 줄임 설정(Playwright `reducedMotion` 에뮬레이션만 확인), iOS Safari 320~390px 실측
- **Phase 2 R32 2차 검수 비차단 관찰 (처리·후속 현황, 2026-12-21):**
  - **(a) 해소 — 문구 승인 재확인 완료 (2026-12-21 사용자 직접 승인):** 관찰 반영 문구 3건(`ltr.emo.2`, `enc.light.3`, `reply.body.1`) 수정과 배웅 `사랑해 💛`·맺음 `잊지 않고 기억할게` 유지를 사용자가 재승인했다([backlog](tasks/backlog.md#phase-2-종료-후속-2026-12-21)).
  - **(b) Phase 4 문구 다듬기 이관:** ① `reply.body.3` `힘 들면` → `힘들면` ② `S07` 합동 발화 구도의 `ltr.close.banjjak.1` `"— 별둥"` 제거(다른 `ltr.close.*` 서명도 함께 점검). `76ffc19` 코드 동결 유지를 위해 머지 후 Phase 4에서 함께 반영한다([backlog](tasks/backlog.md#phase-2-종료-후속-2026-12-21)).
- 해소: `index.html` 이동·Vercel Root Directory 변경으로 v1이 중단될 위험은 D-015(별도 Vercel 프로젝트)로 해소됨. 남은 점: v1 프로젝트가 저장소 루트를 공개로 서비스하므로 `frontend/`가 v1 주소 아래에서도 보임(수용), push마다 두 프로젝트가 빌드되어 일일 배포 한도(Hobby 100회)에 영향이 있는지는 측정 전
- v1의 클라이언트 → Supabase 직접 공개 쓰기가 v1에 그대로 남아 있음. V2는 방명록을 쓰지 않으며 v1은 보존 대상이라 별도 작업을 두지 않음. 운영 스키마와 `supabase/schema.sql`의 일치 여부는 검증하지 않음(NOT RUN)
- v1 캐릭터·제목이 실제 아티스트를 참조함. V2 화면·자산에 연상 요소가 남지 않도록 Phase 0 점검 필요 (D-004)
- 부하 측정 결과는 로컬 합성 데이터 기준이며 운영 규모 성과가 아님(`1k` `43.8→164.3 tps`, `10k` `46.7→159.6 tps` 등 세션 3B 클린 3× 측정 기록 완료, [TEST_REPORT](testing/TEST_REPORT.md#3-클린-3-부하-비교-p3-load-01--qa18-단일-분-집중가짜-푸시-10ms-지연); `10k w4_b50` 참고 측정은 `NOT RUN`) (NFR-09)
- 표현 금지 자동 검사(QA21): 2026-12-21(`V2-P2-05` `S07` 보완 포함, [D-024](DECISIONS.md)~[D-026](DECISIONS.md) 반영) `frontend/src`·`routineContent.js` **700건 PASS**(승인 예외 **`E01·E02`만 적용**, 허용 이모지 외 0건, A0·B0). 친구들의 이야기(`V2-P0-25`)·알림 문구 및 최종 출시 전 사람 점검표는 **NOT RUN**
- 해소(2026-12-21, `V2-P1-08` 디스크 교체): D 드라이브가 **NTFS 931.5GB(여유 878.3GB, 2026-12-23 실측)**로 교체 완료되었고 `npm` 캐시는 `D:\dev\npm-cache`, Docker VHDX(`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`)는 [D-027](DECISIONS.md)으로 D-017 충족 확정되었다. *(남은 환경변수: `FNM_DIR`=`C:\dev\fnm`, `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정)*
- `FNM_DIR`이 `C:\dev\fnm`을 가리키고 `D:\dev\fnm`도 있어 불일치 (V2-P1-08)
- 알림(F16)은 예약 발송이 가능한 무료 백엔드가 필요하며, iOS Web Push는 홈 화면 추가 등 플랫폼 제약이 있음. 문서 검토 완료(`V2-P0-19·20` `DONE`, [ARCHITECTURE](ARCHITECTURE.md#v2-p0-19-web-push-지원-범위)·[DECISIONS](DECISIONS.md#v2-p0-20-무료-docker-호스팅예약-발송-조사)), 무료 파일럿·실기기 검증은 `V2-P3-04`에서 진행.
- PLANNING_V2 부록 A의 수치는 언론 보도 기준이며 원문 대조 전 (V2-P0-04)
- 3분 루틴 형식 자체의 효과 근거는 없음. 효과를 주장하지 않고 지인 테스트로 재방문만 검증 (PLANNING_V2 §8)
- V3 AI 개인화(태그 전송)는 R19 "고민 선택·감정 정보는 클라이언트에서만 처리"와 충돌. V3 착수 전 R19 개정 승인 필요 (PLANNING_V3 §3)
- 재방문 장치(답장·이야기 포함)의 효과는 미검증. 지인 테스트에서 다시 온 이유를 함께 확인 (PLANNING_V2 §8)
- 캐릭터 그래픽은 Gemini로 생성했고 권리 상태는 `확인(조건)`: 상업 이용 명시 문구·유사 결과 안내·이용 책임 조항은 확인하지 못했고 AI 생성물 보호 범위는 미확인이며 독점 권리를 전제하지 않는다. 수익·상업 배포 시 재확인, 캐릭터를 AI 생성물로 표기해야 한다([RIGHTS](assets/RIGHTS.md) §8)
- 서비스 제목 「구름에 기대」 상표(KIPRIS): 2026-12-18 동일·유사 0건 확인. 캐릭터 이름 **`별둥·버몽·잎콩`** 도 2026-12-21 사용자가 KIPRIS 9·41·42·44류 동일 명칭 등록·출원 **0건 확인 완료**([D-020](DECISIONS.md)·[D-025](DECISIONS.md), [RIGHTS](assets/RIGHTS.md) §6 항목 10, 법적 유사 판단은 변리사 소관). 유사 영역 앱 "구름모드 - 감정 기록 일기"와의 혼동 여부 출시 전 재검토 ([CHARACTERS](design/CHARACTERS.md))
- S09 도움받을 곳(안전 안내)은 2026-12-21 [D-024](DECISIONS.md)·[D-025](DECISIONS.md)로 `"도움받을 곳"` 명칭·109(전화 무료·문자 무료·카톡/앱 `'마들랜'` 데이터 요금 발생 가능, `129.go.kr/etc/madlan` 공식 포스터 교차 검증 완료)·1577-0199(요금 미기재)·119(긴급 확인)·1388 제외(문서 전용 기록, 화면 미표시)를 확정·반영했다. 남은 것: `tel:` 링크 실기기 확인.
- 배포 주소에서 `frontend/tests/`(E2E 소스·`package.json`)가 공개로 열리고 CSP 등 보안 헤더는 설정되어 있지 않다. 비밀값은 없으며 수용 여부·헤더 설정은 결정 전([OPERATIONS §5.4](OPERATIONS.md))
- 서비스 영문 표기를 `gureume-gidae`로 쓰기 시작했다(D-012 메모). 제목·캐릭터 이름(`별둥·버몽·잎콩`) 모두 KIPRIS 9·41·42·44류 사전 점검 0건 확인 완료([D-020](DECISIONS.md)·[D-025](DECISIONS.md))
- V2 배포본에 CSS 오두막 배경이 반영됐다(V2-P1-09·11). 음악은 V2-P0-17에서 다룬다([D-019](DECISIONS.md))
- E2E(V2-P1-06)는 이 PC의 Chrome 첫 기동이 10~30초로 느려 워커 8개에서 시작 단계 시간 초과(4/30)가 났고, 워커 3개·시간 제한 상향으로 38/38 두 번 통과했다. CI 러너(ubuntu-24.04, Chrome 158)에서는 1회 실행에서 38/38 통과(35.9초)했으나 반복 안정성은 미확인이며 재시도(retries)는 쓰지 않는다. 브라우저는 설치된 Chrome에 의존하며 Safari·Firefox는 범위 밖(NOT RUN)
- 헤드리스 Chrome의 오디오 장치·렌더러 오류로 소리 E2E(QA12)가 이 PC에서 8회 중 약 2회 실패한다(수정 전 main에서도 동일하게 재현, 배경과 무관). 검사를 `stop()` 호출(결정적)과 오디오 시계 기반 `ended`로 나눠 보강했고 재시도는 두지 않았다. CI 러너 안정성은 반복 실행으로 확인 필요 ([TEST_REPORT](testing/TEST_REPORT.md))
- 기본 버튼 글자 대비(흰 글자·호박색 2.41:1)와 S02 메뉴 기본 버튼 가독성 결함을 V2-P1-09에서 함께 고쳤다(V2-P1-05에서 생긴 결함)
- V2에 아이콘 자산이 없어 모든 페이지 로드에서 `/favicon.ico` 404가 콘솔 오류로 남는다. E2E는 이 URL만 예외로 두고 다른 콘솔 오류는 실패로 센다. 공개 전에 아이콘 자산(RIGHTS 등록)이 필요함
- 해소(2026-12-21, `V2-P2-04`, [D-025](DECISIONS.md)): `S10` 전체 삭제에 **1회 인라인 확인 단계**(`[정말 지우기]` / `[취소]`, `Escape`는 확인 닫기 우선)를 적용했고 단위·Playwright E2E(취소 시 보존·확정 시 `gureum_v2_*`만 삭제)로 검증했다.
- 해소(2026-12-21, `V2-start` 정합화): V2 일정 첫 추정 완료([active §4](tasks/active.md#4-v2-일정-첫-추정-2026-12-21), D-023 반영 21~39일/기준 30일). 콘텐츠 승인과 무료 알림 호스팅은 일정 변수로 남음
- UI 개편(D-021, V2-P1-11)은 실제 Chrome 렌더링에서 대비(8.16~11.76:1)·경계(9.12~11.76:1)·44px 터치 영역·320×568 한 줄 바 및 비겹침·모션 줄임을 모두 실측 통과하고 사용자 육안 확인을 마쳤으며 새 CSS/인라인 SVG 그래픽은 [RIGHTS](assets/RIGHTS.md)에 등록했다. 수동 확인 HTML 4종은 R32 지적 수정 후 갱신·실행해 PASS(24/37/31/3). 글자 크기는 V2-P1-12 전수 E2E가 예외 2개(하단 고지, S01 소개 단락 13.44px — 사용자 승인) 외 14px 이상을 강제한다. 남은 항목: Safari·Firefox·실기기·스크린리더·OS 모션 줄임 NOT RUN. (해소 2026-12-21, `V2-P2-02`: 우편함 `새 답장 1` 배지 가시 상태 14px·벽 영역 안 배치 E2E 통과, 메모리 범위.) 실기기·다른 브라우저 점검은 Phase 5 기술 완료 전에 수행([backlog](tasks/backlog.md#phase-1-종료-후속-2026-12-20-사용자-승인))
