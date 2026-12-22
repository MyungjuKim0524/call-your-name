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
## Phase 3 검증 계획과 기술적 근거

### 무료 환경 검증

| 환경 | 검증 항목 | 남길 기술적 근거 |
| --- | --- | --- |
| 로컬 Compose + PostgreSQL (QA09~11) | 구독 추가·변경·해지·만료, 시간대·날짜 경계, 예약 시각부터 5분 이내 최초 발송 시도, 동일 구독·종류·날짜 중복 방지, 페이로드·로그 최소화 | 재현 명령, 환경·버전, 케이스별 결과, 지연 초과·누락·중복 건수 |
| 로컬 다중 워커 + 가짜 푸시 서버 (QA16~18) | 동시 대상 선점, 워커 강제 종료와 임대 만료, DB 연결 장애, HTTP 429 백오프, 404·410 비활성화, 타임아웃과 재시도 한도 | 예약 시각→최초 HTTP 시도 지연 p50/p95/p99·최대, 성공 처리량(건/초), 재시도·실패·누락·중복 건수, 강제 종료→재처리 시작·완료 시간, 인덱스 전후 `EXPLAIN ANALYZE` 실행 계획·시간 |
| Render + Cloudflare Cron + 별도 V2용 Supabase (합성 데이터 파일럿) | 무료 슬롯·한도와 과금 조건 확인, Docker/HTTPS 기동, 매분 예약 호출, 웜·콜드 스타트 및 누락 호출 이후 복구, DB 재연결, 정상·중복 호출과 인증 실패, 중지·복구 절차 | 스케줄 호출 지연·실패, 콜드 스타트 시간, 예약→최초 시도 허용 오차 초과·누락·중복, 관측 기간·표본 수, 워크스페이스 사용 시간·DB 사용량·트래픽·관측 비용과 무료 한도 여유 |
| 동의한 테스트 기기 | Android Chrome, iOS Safari 홈 화면 앱·미추가 상태, 데스크톱 Chrome·Firefox·macOS Safari에서 등록·수신·해지·거절·미지원 안내. 소량의 동작 확인만 실시 | OS/브라우저 버전과 설치·권한 상태, 서버 발송 시도·푸시 서비스 수락·기기 수신 시각 및 결과. 확보되지 않은 기기는 NOT RUN으로 기록 |

외부 파일럿의 정상 시나리오는 7일 동안 매일 합성 예약을 두고 누락·중복·5분 초과를 기록한다. 콜드 스타트와 중단은 별도 시나리오로 분리한다. Render 인스턴스 1개가 31일 내내 실행되면 744시간을 사용해 워크스페이스의 750시간 중 6시간이 남는다. 다른 서비스 사용량을 합산하고 실제 가동 시간을 기록한다. [Render 무료 제한](https://render.com/docs/free)

실제 서비스에 부하를 가하지 않는다. 무료 한도를 확인할 수 없거나 정상 예약이 누락·중복·허용 오차를 초과하면 공개 운영 판정을 보류한다. 파일럿 통과도 운영 가용성 보장으로 해석하지 않는다.

### 발송 엔진 비교 (V2-P0-26)

- JUnit과 JDK 표준 API로 고정 시드 합성 데이터와 가짜 HTTP 푸시 서버를 구동한다. 서울 시간 21~23시에 예약 60%, 나머지 시간에 40%를 배정하고 1,000건·10,000건을 시작 규모로 사용한다. 단일 분에 예약이 집중되는 별도 케이스를 두며, 분포와 건수는 제품 실측이 아닌 테스트 입력으로 기록한다.
- 같은 데이터·예약 시계·응답 시나리오·로컬 자원에서 기존 수용 기준을 만족하는 단일 워커 기준선을 먼저 잰다. 이후 다중 워커 잠금, 배치 크기, 대상 조회 인덱스를 한 번에 하나씩 바꾼다. 설정별 3회 실행하고 실행별 결과와 중앙값을 기록한다. 부하 성능 목표 수치는 기준선 측정 뒤 정한다.
- DB 반영 전·후 종료와 외부 요청 전·푸시 수락 후 저장 전 종료를 구분한다. 로컬 발송 상태의 유일성, 외부 요청 횟수, 푸시 서비스 수락 횟수를 따로 센다. 응답 유실로 외부 수락 여부를 결정할 수 없는 구간은 재시도와 중복 위험을 설계 검수에 올리고 실제 관측 결과로 판정한다. DB 제약만으로 외부 중복 수신 방지를 판정하지 않는다.

### V2-P3-03 검증 표 (세션 3A 설계 확정 · 세션 3B 실행 대상)

> 아래 표는 [ARCHITECTURE V2-P3-03 설계](../ARCHITECTURE.md#v2-p3-03-정시-발송-엔진-구현-전-설계-세션-3a-구현-인계-세션-3b)와 [ERD V3 예정 스키마](../ERD.md#v3-예정-설계안-v2-p3-03-구현-전-설계--세션-3b-구현)를 실제 PostgreSQL 17.6 + 가짜 HTTP 푸시 서버(`com.sun.net.httpserver.HttpServer`)로 검증하기 위한 케이스 매트릭스다. 모든 수치·결과는 세션 3B 실행 전까지 `NOT RUN`이다.

| 검증 ID | 영역 / 연결 요구사항 | 입력·주입 시나리오 | 기대 DB 상태 및 불변식 | 기대 외부 HTTP·계측 결과 |
| --- | --- | --- | --- | --- |
| `P3-TZ-01` | 시간대·자정 경계 (`NTF-02`, `QA10`) | `Asia/Seoul` `23:58` 구독을 `D+1 00:01 KST`(예약 후 3분)에 적재·발송; 동시에 `Pacific/Honolulu`(UTC-10)·`Pacific/Kiritimati`(UTC+14)·`Asia/Kathmandu`(UTC+05:45) 경계 시계 검증 | `local_date = D`, `scheduled_at = D 23:58 KST`, `next_due_local_date`가 `D+1`로 전진, 자정 넘김 누락 0건 | 외부 요청 1건, `first_attempted_at - scheduled_at = +3m <= 5m` |
| `P3-TZ-02` | DST 봄 점프·가을 겹침 (`NTF-02`, `NTF-03`, `QA10`) | `America/New_York` `2026-03-08` `02:30`(갭 → `03:30 EDT`) 및 `2026-11-01` `01:30`(겹침: `01:30 EDT`와 1시간 뒤 `01:30 EST` 두 번 실행) | 갭 날짜 1행 `SENT`, 겹침 날짜 첫 오프셋에서 1행 `SENT` 후 두 번째 오프셋에서 0행 추가(`UNIQUE` 유지) | 각 날짜 외부 수락 정확히 1건, 중복 0건 |
| `P3-WIN-01` | 예약 전 발송 금지·5분 허용 오차 경계 (`NTF-02`, `QA10`) | `S(d) - 1ms`, `S(d)`, `S(d) + 5m`, `S(d) + 5m + 1ms` 경계 시각에서 Enqueue 실행; `21:02`에 `21:00` 신규 `POST`/`PATCH` 등록 | `S(d) - 1ms` 미적재(0행); `[S(d), S(d)+5m]` `PENDING`→`SENT`; `S(d)+5m+1ms` `EXPIRED`(`WINDOW_MISSED`); `21:02` 등록 시 `next_due_at = D+1 21:00`(당일 소급 0건) | `S(d)-1ms`·초과·소급 모두 외부 HTTP 0건, 정시 구간만 `0 <= delay <= 5m` |
| `P3-UNQ-01` | DB 유일성·동시 적재 (`NTF-03`, `NTF-08`, `QA10`) | 동일 `(subscription_id, 'DAILY', local_date)`에 대해 4개 워커/스레드가 동시에 Enqueue 및 직접 `INSERT` 시도 | `reminder_deliveries` 정확히 1행(`uq_reminder_deliveries_sub_kind_date`), `CHECK` 불변식(잘못된 상태·음수 `attempts`·`SENT`인데 `first_attempted_at NULL` 등) 위반 시 예외 | 동일 건 외부 HTTP 요청·수락 각 1회 |
| `P3-LCK-01` | 복수 워커 동시 선점 (`NTF-08`, `QA16`) | 200건 `PENDING` 상태에서 워커 4개(스레드 및 Compose 다중 `worker` 컨테이너) 동시 폴링, 가짜 푸시 50~150ms 지연 주입 | 각 `delivery.id`가 정확히 1개 워커의 `lease_token`으로만 선점, 교착(deadlock) 0건, 전체 `SENT` 200건 | 로컬 행 200건, 외부 요청 200건, 푸시 수락 200건, 중복 0건 |
| `P3-LSE-01` | 송출 전 워커 강제 종료·임대 만료 복구 (`NTF-09`, `QA16`) | 워커 A가 `CLAIMED`(`dispatch_started_at IS NULL`) 커밋 후 HTTP 송출 전 강제 종료(`SIGKILL`/테스트 중단) → `lease_until` 경과 후 워커 B 폴링 | 워커 B가 새 `lease_token`으로 재선점 후 `SENT`, `attempts = 1` | 외부 요청 1건, 수락 1건, **누락 0·중복 0**, 강제 종료→재선점 시작/완료 시간(ms) 기록 |
| `P3-LSE-02` | 지연 워커 펜싱 차단 (`NTF-08`, `NTF-09`) | 워커 A의 구 `lease_token`으로 워커 B 재선점·완료 이후 `UPDATE` 시도 | `0 rows affected`, 워커 B의 `SENT`/최신 상태 불변 | stale write 0건, 경고 로그 기록(비밀값 미포함) |
| `P3-AMB-U1` | **불명확 구간 U1:** 푸시 `201` 수락 후 DB `SENT` 기록 전 크래시 (`D-027`, `TEST_PLAN V2-P0-26`) | 가짜 푸시 서버가 `201` 반환 직후 DB 커밋 전 워커 강제 종료(및 일시 DB 오류 후 임대 내 멱등 재시도 회복 케이스 분리 측정) | ① 일시 DB 오류: 임대 내 멱등 재시도로 `SENT`(누락 0·중복 0). ② 프로세스 강제 종료: `dispatch_started_at IS NOT NULL` 상태에서 `lease_until` 만료 시 **[D-027](../DECISIONS.md) 결정안 A**에 따라 비재시도 `FAILED`(`OUTCOME_AMBIGUOUS_NO_RETRY`) 격리 + `ambiguous_count` 집계. **일방적 `SENT` 처리 없음 확인** | 외부 요청 1건, 푸시 수락 1건(**외부 중복 0건**), `ambiguous_count = 1` 분리 기록 |
| `P3-AMB-U2` | **불명확 구간 U2:** 송출 후 응답 읽기 타임아웃·소켓 리셋 (`QA17`, `D-027`, `TEST_PLAN V2-P0-26`) | 가짜 푸시 서버에 두 하위 주입: (a) 요청 수락(`201` 내부 카운트 +1) 후 응답 지연/소켓 끊김, (b) 요청 미수락 상태에서 소켓 끊김; 별도로 **연결 거부/연결 타임아웃** 분리 검증 | 연결 전 실패는 `PENDING` 백오프 재시도. U2는 **[D-027](../DECISIONS.md) 결정안 A**에 따라 비재시도 `FAILED`(`OUTCOME_AMBIGUOUS_NO_RETRY`) 격리 + `ambiguous_count` 집계 | (a) 외부 수락 1건(중복 0), (b) 외부 수락 0건(누락 1, `ambiguous_count` 기록); 연결 전 실패는 재시도 후 수락 1건 |
| `P3-RSP-01` | 푸시 응답 처리 (`NTF-10`, `QA17`) | 가짜 푸시 서버로 ① `429` + `Retry-After` → 이후 `201`, ② `429`/`503` 반복(한도 초과), ③ `404`·`410`, ④ `400`/`403` 영구 오류 주입 | ① 백오프 후 `SENT`, ② `maxAttempts` 도달 시 `FAILED`(`RETRY_EXHAUSTED`), ③ 구독 `active=FALSE`(`EXPIRED_404`/`EXPIRED_410`) + delivery `EXPIRED`, ④ 구독 유지 + delivery `FAILED`(`PERMANENT_HTTP_4XX`) | 각 응답별 재시도 간격·상한·최종 상태·외부 요청 횟수 확인 |
| `P3-RAC-01` | 해지·변경·만료 경합 (`NTF-04`, `NTF-10`) | ① `PENDING`(429 대기 포함) 중 `DELETE`, ② `CLAIMED` 송출 직전 `DELETE`, ③ `CLAIMED` 송출 중 `429` 응답 직전 `DELETE`, ④ `410` 응답과 동시 `POST` 재등록, ⑤ 당일 `SENT` 후 `PATCH` 시각 변경 | ①·② 즉시 `EXPIRED`(`UNSUBSCRIBED`)·HTTP 0회, ③ 재시도 없이 `EXPIRED`(`UNSUBSCRIBED`), ④ `updated_at <= claimedSubUpdatedAt` 가드로 신규 재등록 구독 `active=TRUE` 보존, ⑤ 당일 추가 행 0·`next_due_local_date = D+1` | 해지 후 추가 발송 0건, 최신 재등록 오만료 0건 |
| `P3-SEC-01` | 페이로드·로그 최소화 (`NTF-05`, `QA11`, R19) | 카나리아 `endpoint`·`p256dh`·`auth`·`manageToken`·예외(`ConnectException`/`HttpTimeoutException`) 발생 시 워커 로그·DB `reminder_deliveries`·가짜 푸시 수신 본문 검사 | DB `reminder_deliveries`에 민감값 0건, 가짜 푸시 수신 본문에 `messageCode` 외 이름/고민/감정 0건 | 워커 로그(`ListAppender` + Compose 로그)에 카나리아 원문·예외 내 URL 노출 0건 |
| `P3-IDX-01` | 인덱스 전후 `EXPLAIN ANALYZE` (`NTF-11`, `QA18`) | 1,000건·10,000건 합성 구독(서울 21~23시 60% / 외 40%, 단일 분 집중 포함) + 누적 발송 이력에서 부분 인덱스 생성 전후 `EXPLAIN (ANALYZE, BUFFERS)` 비교 | `push_subscriptions` 대상 조회 및 `reminder_deliveries` `PENDING`/`CLAIMED` 선점 쿼리가 Seq Scan → Index Scan 전환 | 전후 실행 계획·shared hit/read buffers·실행 시간(ms) 기록(로컬 합성 데이터 표기, `NFR-09`) |
| `P3-LOAD-01` | 기준선 vs 단계별 부하 비교 (`NTF-12`, `QA18`, `NFR-09`) | 동일 고정 시드(1,000·10,000건, 단일 분 집중 + 429/410/지연 주입)에서 ① 단일 워커 기준선 → ② 다중 워커 잠금 → ③ 배치 크기 → ④ 인덱스 순서로 1변수씩 변경, 설정별 3회 실행 | 전 설정에서 중복·누락·불변식 위반 집계 | 설정별 3회 개별값·중앙값: 예약→최초 HTTP 지연 `p50/p95/p99/max`, 성공 처리량(건/초), 재시도/실패/누락/중복, 복구 시간. 기준선 측정 뒤 목표치 설정 |

### 컨테이너 이미지 측정

- 동일 커밋·JAR·플랫폼·빌더·베이스 이미지 계열 기준으로 측정용 JDK 실행 이미지와 멀티 스테이지 런타임 이미지를 비교한다. 측정용 이미지는 로컬에서만 만든다. 각 이미지의 로컬 크기(바이트)는 동일 Docker Engine의 `docker image inspect`로 기록하고 배포 전송 크기와 혼용하지 않는다.
- 동일 머신에서 베이스 이미지 준비 상태를 맞춰 무캐시 빌드와 변경 없는 소스의 캐시 재빌드를 각 3회 측정한다. 전체 빌드 시간(초)은 중앙값과 개별 측정값을 기록한다. 커밋, CPU·RAM, Docker/BuildKit 버전, 플랫폼, 베이스 이미지 태그·다이제스트, 실행 명령, 캐시·네트워크 조건과 컨텍스트 전송 크기를 남긴다.
- API·워커를 같은 최종 이미지로 기동하고 PostgreSQL 연동을 확인한다. 최종 이미지에 빌드 JDK·Gradle·로컬 산출물·비밀 파일이 남지 않았는지 점검한다. 컨텍스트 제외 동작은 실제 비밀값 대신 합성 파일로 확인한다. 비교 결과와 실행 명령은 [TEST_REPORT](TEST_REPORT.md)에 기록한다.
