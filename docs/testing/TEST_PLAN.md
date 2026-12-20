# 테스트 계획

## 범위

V2 테스트 ID(QA01~QA21)와 요구사항 연결은 [PRD_V2 §7](../planning/PRD_V2.md#7-테스트-및-출시-게이트)을 기준으로 한다. 이 문서는 Phase별 실행 계획을 채워 나간다.

## 환경

- 단위·통합: Node.js 내장 `node:test`, `node --test frontend/tests/*.test.mjs` (추가 의존성 없음)
- 브라우저 E2E(V2-P1-06, [D-018](../DECISIONS.md)): `frontend/tests/e2e/`의 Playwright(`@playwright/test` 1.65.2 고정). 설치된 Google Chrome(`channel: "chrome"`)을 쓰고 `frontend/`를 `server.mjs`로 127.0.0.1에 서빙한다. 실행은 `cd frontend/tests/e2e && npm ci --ignore-scripts && npx playwright test`. 프로젝트는 `desktop`(Desktop Chrome)·`mobile`(Pixel 7 에뮬레이션), 재시도 없음 V2-P1-09에서 `cabin-background.spec.mjs`(배경 렌더·글자 대비·모션 줄임·좁은 화면)를 추가했다.
- CI: `.github/workflows/ci.yml`의 `frontend-tests`(`ubuntu-24.04`). GitHub Actions 38/38 PASS(PR #20, 1회). `frontend-tests`는 2026-12-20 main 필수 검사로 지정됨([D-022](../DECISIONS.md)). 이 job은 `node --test frontend/tests/*.test.mjs`(QA21 포함)와 Playwright 전체를 실행한다
- 수동 확인 페이지 4종(`frontend/tests/manual/{browser-check,character-check,narrow-check,onboarding-cabin-check}.html`): 정적 서버로 `frontend/`를 서빙하고 실제 Chrome에서 열어 `#out`의 `RESULT: PASS`를 확인한다. Phase 종료 검수 때마다 최신 경로(D-024~D-026)에 맞게 4종 전부 실행한다(R32 1차 지적 3).
- Phase 1의 Safari·Firefox·실기기·스크린리더는 NOT RUN. Phase 5에서는 [출시 전 점검](../tasks/backlog.md#phase-1-종료-후속-2026-12-20-사용자-승인)에 따라 실기기·다른 브라우저·스크린리더를 확인한다.

## 테스트 케이스

| ID | 항목 | 절차 | 기대 결과 |
| --- | --- | --- | --- |
| QA01 | 첫 방문·이름 치환·새 캐릭터 렌더링 | `first-visit.spec.mjs`: 이름 입력·비움·태그 모양 입력, 기억 선택·삭제, 건너뛰기, S09 왕복, 요청 감시, 320~390px | 인사에 이름이 글자로만 치환, 저장은 허용 키만, 캐릭터 3종 렌더·id 중복 없음, 외부 요청 0, 가로 넘침 없음 |
| QA02 (D-024·D-026 확정 콘텐츠) | 루틴 0~5단계·분기·30초 모드·스킵·중단 | `routineFlow.test.mjs` + `routine-flow.spec.mjs`: S01(이름)·S02(기본 호칭)에서 완주, 30초 모드, 그냥 쉬러 왔어, 스킵, 버튼/Escape 중단, 모션 줄임 정적 배웅 | 6축×12장면 확정 콘텐츠로 전 경로 동작, 리스너·타이머·오디오 잔류 0. 공식 점검선 1은 R32 독립 검수 PASS 후 확정 |
| QA03 (D-024·D-026 확정 콘텐츠) | 감정 단어 전달·응원 세기·편지 변형·참조 유효성 | `routineValidator.js` 단위 테스트 + `routine-flow.spec.mjs`: heavy/normal/light 선택, `variationSeed` 변형 | 참조 오류·경고 0, 감정 무게가 S05 추천·S06 응원 세기·S07 편지에 반영 |
| QA04 (D-024·D-026 확정 콘텐츠) | 상황·감정·편지 네트워크 미전송 및 저장소 경계 | `routine-flow.spec.mjs`: 합성 이름으로 루틴 완주+안전 경로 중 요청 감시 및 `localStorage` 키 검사 | 외부 요청·POST/본문·URL 민감어 0건, 기기 저장 허용 키는 D-025 6종(`userName`·`firstVisitDone`·`letters`·`replies`·`activity`·`prefs`) 이내이며 `soundEnabled`·고른 고민·감정 단어 키 0건 |
| QA06 (D-024·D-026 확정 콘텐츠) | 편지 조합·무게별 세기·응원 기준 점검 | `routineMemoryAndReplies.test.mjs` 자동 패턴 점검 + 사람 검토표(TEST_REPORT) | 압박·지시·이행 확인·근거 없는 낙관·완료율·치료 주장 0건, heavy/normal/light 세기·조각 변형 정상. 사람 점검표는 TEST_REPORT "QA06·QA21 사람 점검표"에 기록하고 콘텐츠가 바뀌면 재실행한다 |
| QA07 (기기 저장 연동, D-025) | 우편함·[해냈어]·전체 삭제 | `routineMemoryAndReplies.test.mjs` + `mailbox-replies.spec.mjs` | 최신순 표시, `[해냈어]` 멱등 1회 기록·반응, 완료율 미표시, S10 전체 삭제는 인라인 확인 1회 후에만 실행되어 `gureum_v2_*` 6종·메모리 상태를 지우고(v1 키 보존) 삭제 직후 새로고침 없이 모션·소리 설정과 전역 바가 기본값으로 돌아옴, 새로고침 후에도 편지·답장·열람·[해냈어] 유지 |
| QA08 (D-024·D-026 확정 콘텐츠) | 안전 경로 진입·상시 접근·일반 편지 분리 | `routineFlow.test.mjs` + `routine-flow.spec.mjs`: 위기 선택지 → S09(crisis), S03~S07·S10 전역 바 S09 왕복 | 위기 진입 시 이름 미치환·확정 연락처(S09-B)만 노출·편지/답장 0건·S02 복귀, 전역 바 진입 시 직전 단계 복원 |
| QA12(자원 해제) | 화면 반복 이동 후 자원 누수 없음 | `resource-release.spec.mjs`: 루틴(`abort`·`escape`·`skip`·`complete`·`relief`·`safety`·`crisis`)·메뉴 왕복 후 CDP DOM 카운터·타이머·rAF·오디오 노드 비교 | 문서·리스너·노드·타이머·rAF가 기준선과 같고 남는 오실레이터 0 |
| QA12(모션·소리) | 모션 줄임·소리 토글 | 같은 파일: 버튼 토글, `reducedMotion: reduce` 에뮬레이션 | 문서 `data-reduced-motion`·버튼 표시 반영, 소리 끔 상태에서 소리 생성 0 |
| QA14 (기기 저장 연동, D-025) | 다음 날 답장 표시·날짜 경계·기기 시각 변경 | `routineMemoryAndReplies.test.mjs` + `mailbox-replies.spec.mjs` (`page.clock`) | 당일 대기, 다음 날(T+1)·월말/연말/윤년 해금, `S02` `새 답장 1` 배지 가시 상태 14px·벽 안 배치, T+30 무만료, 시계 역행 무오류, 열람 시 배지 해소, 새로고침 후 유지 |
| QA21 (D-024·D-026 확정 콘텐츠) | 표현 금지 자동 검사 | `node frontend/tests/qa21Checker.mjs` + `qa21.test.mjs` (SCENARIO A01~A13, B01~B05, 원문+공백 제거) | 확정 콘텐츠·화면 소스(한글 없는 단독 이모지 리터럴 포함)·캐릭터·샘플 전체 A군 0·B군 0(`temporaryCount: 0`), 승인 예외 `E01`·`E02`만 적용, 양성 검출·음성 오탐 0·개별 문자열 예외만 허용. 사람이 읽는 점검표는 TEST_REPORT에 기록 |
