# 테스트 결과

| 날짜 | 범위 | 결과 | 비고 |
| --- | --- | --- | --- |
| 2026-12-17 | V2 Phase 0 독립 검수 (R32) | 1차 REVISE → 2차 PASS | 대상 커밋 `ffeef8f` → `cd1ab69`, QA21 실제 콘텐츠 검사는 Phase 2·4 예정(NOT RUN) |
| 2026-12-17 | V2-P1-03 `frontend/` 골격·장면 엔진·자원 해제 | PASS (단위·통합 15/15, 정적 HTTP 서빙 5/5) | 실브라우저 Playwright E2E는 V2-P1-06 의존성 승인 전 NOT RUN |
| 2026-12-18 | V2-P1-03 구현 세션 외부 확인(실제 Chrome, 수동 페이지) | PASS (24/24, 좁은 화면 3/3) | R32 독립 검수가 아님. Safari·실기기·Playwright E2E는 NOT RUN |
| 2026-12-18 | V2-P0-11 캐릭터 그래픽 확정본 검수 (L2) | PASS(계약·렌더링), 일부 NOT RUN | 모듈 계약 48조합·단독 Canvas 변환 3/3·Chrome 렌더링. 부위 모션 재생·Safari·실기기 NOT RUN. 아래 절 참조 |
| 2026-12-18 | V2-P1-04 새 캐릭터 적용 (L2) | PASS (단위·통합 29/29, 실제 Chrome 수동 확인, 좁은 화면 3/3), 일부 NOT RUN | 구현 세션과 같은 세션의 확인이며 R32 독립 검수가 아님. Safari·실기기·시스템 reduced-motion·스크린리더·Playwright NOT RUN. 아래 절 참조 |
| 2026-12-18 | V2-P1-05 오두막(S02)·첫 방문(S01) (L2) | PASS (단위·통합 35/35, 실제 Chrome 수동 확인 4페이지 PASS), 일부 NOT RUN | 구현 세션 확인 + 구현 후 분리 재검증(결함 1건 수정, 기존 수동 페이지 3개 회귀 복구). 둘 다 R32 독립 검수가 아님. Safari·실기기·스크린리더·Playwright NOT RUN. 아래 절 참조 |
| 2026-12-18 | V2-P0-06 안전 경로·금지어 초안 점검 (L2, 문서) | 초안 점검 PASS, 일부 NOT RUN | 연락처 공식 페이지 본문 확인과 금지어 패턴 자체 점검. 사용자 확정·자동 검사 구현 전이며 R32 독립 검수가 아님. 아래 절 참조 |
| 2026-12-18 | V2-P1-06 브라우저 E2E(QA01·QA12 자원 해제) (L2) | PASS (로컬 Playwright 38/38 × 연속 2회, `node --test` 35/35, GitHub Actions 38/38·35/35 1회) | 구현 세션 확인이며 R32 독립 검수가 아님. 결함 주입 2종으로 실패 확인. Safari·Firefox·실기기·스크린리더 NOT RUN. 아래 절 참조 |
| 2026-12-18 | V2-P1-07 V2 Vercel 프로젝트 배포 확인 (L3, 진행 중) | PASS(에이전트 확인 + 사용자 확인 3건), R32 독립 검수 대기 | 구현 세션 확인이며 독립 검수가 아님. 배포 주소 대상 브라우저 흐름은 일회성 스크립트(저장소 미포함). 상세는 [OPERATIONS §5.4](../OPERATIONS.md) |
| 2026-12-20 | V2 Phase 1 종료 독립 검수 (R32) | **REVISE**, V2-P1-07(L3) **PASS** | 대상 `9b646e3`. 로컬·CI 자동 테스트 통과, 운영 배포 분리 확인. 320px 장면 넘침 등 수정 필요 |
| 2026-12-20 | V2 Phase 1 수정본 독립 재검수 (R32) | **REVISE** | 대상 `bcd9eba`(수정 `04049d3`). 1차 지적 4건 해소 확인, S01 소개 단락 13.44px(최소 14px 미달) 신규 발견. 아래 재검수 절 참조 |
| 2026-12-20 | V2-P1-12 화면 전체 글자 크기 전수 E2E (L2) | 구현·로컬 검증 완료(단위 36/36, E2E 78/78, 결함 주입 2종 검출), 독립 재검수 대기 | 구현 세션 검증이며 R32 독립 검수가 아님. R32 재검수·GitHub Actions·Safari·Firefox·실기기 NOT RUN. 아래 절 참조 |
| 2026-12-20 | V2 Phase 1 V2-P1-12 독립 재검수 (R32, 3차) | **PASS** → V2-P1-12·Phase 1 DONE | 대상 `3eba924`(기준 `facece5`). 제품 코드는 `bcd9eba` 이후 무변경이라 2차 재검수 결과 재사용. 단위 36/36, E2E 78/78, 독립 결함 주입 3종 검출. 아래 절 참조 |
| 2026-12-20 | PR #25 머지 후 CI·운영 반영 확인 | **PASS** | 머지 `d4efc29`. PR CI 36/36·78/78, main push CI 성공, V2 운영 파일이 main과 일치, v1 응답 불변. 아래 절 참조 |
| 2026-12-21 | V2-P2-01 임시 콘텐츠 루틴 0~5단계·안전 경로 연결 (L2) | **PASS** (로컬: QA21 354건 A0·B0, 단위 45/45, E2E 98/98) | D-019 (B) 임시 흐름 검증이며 **공식 점검선 1 미통과**. 미승인 저장 항목은 메모리 전용. CI·R32·확정 콘텐츠·수동 HTML 실행·Safari/Firefox/실기기 NOT RUN. 아래 절 참조 |
| 2026-12-21 | V2-P2-02 메모리 기반 다음 날 답장·우편함(`S08`)·D-023 정합화 (L2) | **PASS** (로컬: QA21 370건 A0·B0, 단위 48/48, E2E 110/110) | `V2-P0-15` 미승인 항목 메모리 전용. `S02` `새 답장 1` 배지 가시 상태 14px·벽 안 배치 PASS. B 검토안 실물 부재로 임시 콘텐츠 미교체, **공식 점검선 1 미통과**. R32 검수 범위 인계 아래 절 참조 |
| 2026-12-21 | V2-P2-03 `V2-session-B` 11개 문서·D-024 1차 확정분 반영 및 QA 재실행 (L2) | **PASS** (로컬: QA21 684건 `E01·E02`만 적용·A0·B0, 단위 48/48, E2E 110/110 시나리오) | `별둥·버몽·잎콩`, `"도움받을 곳"`, `S09-B`(`109·1577-0199·119`, `1388`·`'마들랜'` 미노출), `6축×12장면`, `v1 A` 제거(`V2-P0-09`). KIPRIS·`'마들랜'`·`V2-P0-15`·R32 대기, **공식 점검선 1 미통과**. 아래 절 참조 |
| 2026-12-21 | V2-P2-04 `D-025` 확정 반영 — `V2-P0-27·06·15` 영속화 (L2) | **PASS** (로컬: QA21 688건 `E01·E02`만 적용·A0·B0, 단위 48/48, E2E **110/110**) | KIPRIS 0건, `129.go.kr/etc/madlan` `madlan_pc.png` 교차 검증·S09 반영, 기기 저장 6종·200통 상한(미열람 보호)·`S10` 인라인 확인 단계·새로고침 유지 PASS. **R32 독립 검수 대기**. 아래 절 참조 |
| 2026-12-21 | V2-P2-05 `D-026` 실제 화면 피드백 반영 + `S07` 보완 (L2) | **PASS** (로컬: QA21 700건 `E01·E02`만 적용·A0·B0, 단위 48/48, E2E **110/110**) | 중간 톤·소수 이모지·선택지 교체·캐릭터 확대·`S07` 2화면 분리/따뜻한 표정/클로즈업·`잎콩` 중앙 배달 춤(`reducedMotion` 정지)·`S03` 시각 분리 PASS. **R32 독립 검수 대기**. 아래 절 참조 |
| 2026-12-21 | V2 Phase 2 종료·점검선 1 독립 검수 (R32, 1차) | **REVISE** (점검선 1·Phase 2 종료 보류) | 대상 `298adef`(기준 `1847c06`). QA21 700건·단위 48/48·E2E 110/110 PASS, 안전 경로·미전송·날짜 경계·6축×12장면 PASS. S08 노후 메모리 안내·S10 삭제 후 모션 상태 잔류·수동 HTML 4종 전원 FAIL·RIGHTS/SCENARIO/QA06 사람 점검표 미동기화 지적. 아래 절 참조 |
| 2026-12-21 | V2 Phase 2 R32 1차 REVISE 수정(차단 4건·비차단 정리) 후 로컬 재검증 (L2) | **PASS** (로컬: QA21 700건 `E01·E02`만·A0·B0, 단위 **51/51**, E2E **110/110**, 수동 HTML **4/4**) | 구현 세션 자체 검증이며 **R32 독립 재검수(2차) 대기**. 공식 점검선 1·Phase 2 종료 **미선언**. 수정 기준 `298adef`, `29e152e`로 커밋. 아래 "R32 1차 REVISE 수정 및 재검증" 절 참조 |
| 2026-12-21 | V2 Phase 2 종료·점검선 1 독립 재검수 (R32, 2차) | **PASS** (점검선 1 로컬 검증 조건 충족) | 대상 `76ffc19`(제품 변경 `29e152e`, 기준 `298adef`). 1차 차단 4건 해소: `S08` 안내·`S10` 삭제 직후 모션/소리 즉시 복원(OS 보통·줄임 양쪽)·수동 HTML 4/4·RIGHTS/SCENARIO(381건 중 배지 패턴 외 불일치 0)/QA06·QA21 점검표. QA21 700건, 단위 51/51, E2E 110/110(재시도 0), 독립 결함 주입 3종 검출. CI·실기기 `tel:`·타 브라우저·운영 배포 NOT RUN. 아래 2차 절 참조 |
| 2026-12-21 | PR #28 머지 후 CI·운영 배포·v1 불변·iOS Safari 실기기 확인 | **PASS** | 머지 `ca1516b`. PR·main push CI(`50672911127`) `secret-scan`·`frontend-tests` SUCCESS, `76ffc19` 대비 코드 diff 0줄, V2 운영 6/6 일치, v1 응답 SHA-256 일치, iOS Safari 실기기(효과음·플레이·`S09` `tel:` 발신 창) 사용자 확인 완료. 아래 절 참조 |
| 2026-12-21 | V2-P3-01 Spring Boot·Gradle·Compose·멀티 스테이지 빌드 (L3) | **로컬 검증 PASS** (R32·CI 실행·주요 버전 승인 대기 → `IN_PROGRESS`) | 기준 `bb851b2`. JUnit 2/2, `.dockerignore` 합성 제외(`70.87kB`), 멀티 스테이지 `503,365,358B` vs JDK 비교 `1,369,790,559B` (**-63.25%**), 무캐시·캐시 각 3회 측정, `api`·`worker` 동일 이미지·비루트 `10001`·named volume·Flyway V1·DB 재시작/재생성 영속성 PASS. 아래 절 참조 |
| 2026-12-22 | V2-P3-02 알림 구독 API·서비스 워커·설정 화면(S10) (L3) | **로컬 검증 PASS** (R32·실기기·CI·정책 결정 대기 → `IN_PROGRESS`) | 기준 `4c629ca`. JUnit+PG17.6 **18/18**(스킵 0, `PushSubscriptionPostgresIT` 3/3 포함), 라이브 HTTP 스모크(`200/201/204/400/401/403/409/429`·CORS·로그 미노출), `node --test` **57/57**, QA21 **745건**(A0·B0, `E01·E02`만), Playwright E2E **124/124**(재시도 0). 아래 절 참조 |
| 2026-12-22 | V2-P3-03 발송 엔진 구현 전 설계 검토 (세션 3A, L3) | **설계 문서·[D-027](../DECISIONS.md) 정책 확정 완료 · 컨테이너/통합 검증 `NOT RUN`** (`IN_PROGRESS`, 세션 3B 구현·R32 대기) | 기준 `caf1f71`(`bb851b2` 이후 `V2-P3-01`·`02`). `docker version` Server 미연결 → 컨테이너 검증 `NOT RUN`. 실제 VHDX `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`(`10,459,545,600 B`, `D-027`로 D-017 충족 확정). 상태 전이·경합·`V3` ERD·검증 표 및 **외부 푸시 수락 불명확 구간(U1·U2) 결정안 A 확정(`D-027`)** 완료. 아래 절 참조 |
| 2026-12-22 | V2-P3-03 정시 발송 엔진 구현 및 QA10·11·16~18 검증 (세션 3B, L3) | **로컬 검증 PASS · R32 독립 검수 대기 (`IN_PROGRESS`)** | 기준 `7e292cf`(`feat/v2-phase3`). 단위·PG17.6 **36/36 PASS**(skip 1 벤치마크, `P3-SEC-02` 복호화 선행/거짓 `U1` 방지 회귀 포함), 클린 3× `QA18` 벤치마크(21/21 런, 누락·중복·모호 0), `EXPLAIN ANALYZE`(10k `enqueue_due` `0.123ms` vs `3.488ms`, **28.4×**), Compose `--scale worker=2`·`docker kill` 복구·로그 미노출 PASS, 이미지 `503,528,609 B`(`+92,292 B`). L3 R32 독립 검수 전 `DONE` 미선언. 아래 절 참조 |
| 2026-12-22 | V2-P3-01·02·03 L3 독립 검수 (R32, 1차) | **REVISE** (`IN_PROGRESS` 유지 · Phase 3 종료/점검선 2 보류) | 대상 `4fd7977`(계획 기준 `bb851b2`, `main` `7aae362`). 프론트 단위 57/57·QA21 745건·Playwright E2E 124/124·v1 불변·비밀값 스캔 0건 PASS. 차단 4건: ① `ci.yml` `backend-docker` 워커 로그 grep 불일치(CI 실패 확정), ② `markDispatchStarted` 임대 미갱신으로 배치 후반 정상 건 거짓 U1 격리 위험, ③ `dispatchBatch` 항목별 예외 미격리(poison-pill 배치 기아), ④ Docker Engine 미연결로 L3 실물 PG17.6·컨테이너 독립 재실행 `NOT RUN`. 아래 절 참조 |
| 2026-12-22 | V2-P3-01·02·03 R32 1차 REVISE 수정 및 재검증 (L3) | **로컬 검증 PASS · R32 2차 독립 재검수 대기 (`IN_PROGRESS`)** | 기준 `ad8e63e`(R32 1차 대상 `4fd7977`). 차단 1~3 및 확정 비차단 정리 완료(V1~V3 스키마 무변경). JUnit+실물 PG17.6 **39/39**(skip 1 벤치마크), 멀티 스테이지 이미지 `503,531,098 B`(`uid=10001`), Compose `--scale worker=2`·Flyway V1~V3·고유 `workerId`·`docker kill` 복구(`defer_pending`)·로그 비밀값 미노출, 단위 **57/57**, QA21 **745건**(A0·B0), E2E **124/124**(재시도 0), `v1` diff 0줄. 아래 절 참조 |
| 2026-12-23 | V2-P3-01·02·03 L3 독립 재검수 (R32, 2차) | **PASS** (`V2-P3-01·02·03` L3 R32 충족 · Phase 3 종료/점검선 2 판단은 `V2-P3-04` 완료 시점으로 유보) | 대상 `5ed71a4125579f01b9cc84aaae22db6c5d9ffafc`(1차 기준 `4fd7977`/보고서 `ad8e63e`). 1차 차단 4건 및 비차단 정리 해소 확인. 검수자 직접 재실행: Docker PG17.6 JUnit **39/39**(skip 1 벤치마크, `CI_XML_CHECK` 2/2 PASS), 이미지 `503,531,098 B`(`uid=10001`, `javac`/`gradle` 미포함), Compose `--scale worker=2`·Flyway V1~V3 `t`·`ci.yml` 로그 패턴 2건·고유 `workerId` 2건·`docker kill` 복구·로그 카나리아 미노출 PASS, 프론트 단위 **57/57**·QA21 **745건**·Playwright E2E **124/124**(재시도 0)·v1 diff 0줄·비밀값 스캔 0건·V3 스키마/의존성 무변경. 아래 2차 절 참조 |
| 2026-12-23 | V2-P3-04 무료 파일럿 설정안·로컬 스모크 (L3) | **설정안·로컬 스모크 PASS · 외부 파일럿/실기기/컨테이너/R32 `NOT RUN`** (`IN_PROGRESS`) | 기준 `5ed71a4`(미커밋 R32 2차 PASS 보존). 외부 리소스 생성·배포 미승인 확인 → [OPERATIONS §11](../OPERATIONS.md#11-v2-p3-04-무료-파일럿-설정안실행-순서관측비활성화-절차)·[`docs/pilot/`](../pilot/) 작성. Cron 스모크 **6/6**, 프론트 단위 **57/57**, QA21 **745건**(A0·B0) PASS. Docker Engine 미연결로 백엔드·컨테이너 `NOT RUN`. 필수 갭 G1~G6·승인 대기 정리. 아래 절 참조 |
| 2026-12-23 | V2-P3-04 파일럿 전 갭 해소 G1~G4 구현 및 검증 ([D-028](../DECISIONS.md), L3) | **로컬 검증 PASS · `V2-P3-04` R32 독립 검수 대기 (`IN_PROGRESS`)** | 기준 `5ed71a4` + 미커밋. JUnit+실물 PG17.6 **54/54**(skip 1 벤치마크, 신규 15건: RFC 8291 부록 A 벡터 바이트 일치 포함), Compose 실경로(Cron 엔드포인트 → DB → `aes128gcm`+VAPID 전송 → 수신측 복호 `{"messageCode":"daily.gentle.1"}`·서명 유효·`SENT|201`), G4 요청 제한 위조 차단, G3 `PORT=10000`·풀 3, fail-closed 기동 4종, `--scale worker=2`·CI 로그 패턴 2건, 로그 비밀값 0건, 프론트 단위 57/57·QA21 745건·`docs/pilot` 8/8. 아래 절 참조 |

## V2-P3-04 파일럿 전 갭 해소 G1~G4 구현 및 검증 (D-028, L3, 2026-12-23)

- **상태:** **`IN_PROGRESS`** — 로컬 검증 PASS. L3이므로 새 세션 R32 독립 검수 전 `DONE` 미표시. 외부 파일럿·실기기는 별도 승인 대상.
- **기준:** `feat/v2-phase3` `5ed71a4` + 미커밋 변경(`D:\dev\wt\call-your-name-phase3`). 결정·대안·문답 근거: [D-028](../DECISIONS.md#v2-p3-04-파일럿-전-갭-해소-d-028).
- **변경 파일:** 신규 `WebPushCrypto.java`·`VapidSigner.java`·`InternalDispatchController.java`, 테스트 `WebPushCryptoTest`(4)·`WebPushTransportTest`(4)·`InternalDispatchControllerTest`(7); 수정 `JdkHttpPushTransport`·`PushTransport`(`permanentLocal`)·`ReminderDispatchService`(영구 실패 로그에 `reason` 코드 추가)·`DispatchProperties`(64자 상한)·`application.properties`·`ReminderScheduleCalculatorTest`; `docker-compose.yml`·`.env.example` 환경변수; `docs/pilot/generate-vapid-keys.mjs`(+테스트). V1~V3 마이그레이션·`build.gradle`·`frontend/`·`.github/`·v1 경로 변경 0줄, 신규 의존성 0.
- **환경:** Docker Desktop 기동(Engine `29.10.2`), `C:\Users\kpsone\.gradle` 미생성(`False`). Gradle 캐시는 Docker named volume `gureum-gradle-cache`(Docker VHDX, D 드라이브) 사용.

| 검증 항목 | 실행 명령 / 방법 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| 백엔드 JUnit + 실물 PG 17.6 | `docker compose up -d --wait db` → `docker run --network call-your-name-phase3_default -e TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev -v backend:/workspace eclipse-temurin:21-jdk-noble ./gradlew --no-daemon test --rerun-tasks` | **PASS (54/54, skip 1)** | `BUILD SUCCESSFUL in 5m 59s`. 기존 39건 회귀 0(`ReminderDispatchPostgresIT` 15/15, `PushSubscriptionPostgresIT` 3/3 등), 신규 `WebPushCryptoTest` 4/4(**RFC 8291 부록 A 헤더·암호문 바이트 일치**, 수신측 복호 왕복, 잘못된 키 거부), `WebPushTransportTest` 4/4(VAPID ES256 서명 검증·`aud` origin·`exp`≤24h, 키 불일치/공개키 단독 기동 실패, `X-Delivery-Id` 미전송, 평문 미노출, 네트워크 전 실패 0회 호출), `InternalDispatchControllerTest` 7/7(기본 404, 짧은 토큰 기동 실패, 401·로그 토큰 미노출, 배치 반복·시간 예산, 503, 409 단일 실행). 벤치마크 IT skip 1(기존과 동일) |
| 이미지 | `docker compose build api` | **PASS** | `503,558,465 B`(이전 `503,531,098 B` 대비 `+27,367 B`) |
| G1·G2 실경로 (Compose) | 합성 VAPID 키(`generate-vapid-keys.mjs`)·토큰으로 `api` 기동 → API 컨테이너 네트워크 안의 합성 수신기(`Receiver.java`, 저장소 밖 `D:\dev\wt\p3-e2e`)에 구독 등록 → 테스트 DB에서 `next_due_at` 도래 처리 → `POST /internal/dispatch/run` | **PASS** | 토큰 없음 `401`, 잘못된 토큰 `401`, 정상 `{"status":"ok","cycles":1,"enqueued":1,"dispatched":1,"durationMs":218}`. 수신기: `rs=4096`, `Content-Encoding: aes128gcm`, `TTL: 3600`, `X-Delivery-Id` 없음, 복호 평문 `{"messageCode":"daily.gentle.1"}`, VAPID 서명 유효, `aud=http://127.0.0.1:9099`, 본문에 평문 없음. DB `SENT|201|attempts=1`. `/internal/**` 프리플라이트에 `Access-Control-Allow-Origin` 없음(`/api/v1/**`에는 있음). Node 생성 키를 Java가 수용(키 형식 상호 호환) |
| G4 요청 제한 (`FORWARD_HEADERS_STRATEGY=native`) | `/api/v1/reminders/config` 35회 × 3가지 `X-Forwarded-For` | **PASS** | 서로 다른 클라이언트 `429` 0회, 같은 클라이언트 `429` 5회(30회 초과분), 왼쪽 위조+같은 오른쪽 주소 `429` 5회(우회 불가) |
| G3 포트·풀 | 이미지 단독 실행 `PORT=10000`, `DB_POOL_MAX_SIZE=3` | **PASS** | `Tomcat started on port 10000`, `/api/health` `200`, PostgreSQL 연결 3개. **발견:** `SERVER_PORT`가 함께 있으면 Spring 완화 바인딩으로 `SERVER_PORT`(9999)가 우선 → 문서·주석 정정, Render에 `SERVER_PORT` 설정 금지 명시 |
| fail-closed 기동 | 이미지 단독 실행 4종 | **PASS** | 공개키 단독 → 종료 1(`VAPID_PRIVATE_KEY is required…`), 짧은 토큰 → 종료 1(토큰 원문 로그 0건), 키 불일치 → 종료 1(`Invalid VAPID key configuration`, 개인키 원문 0건), `DISPATCH_WORKER_ID` 65자 → 종료 1 |
| 다중 워커 회귀·CI 패턴 | `docker compose up -d --wait --scale worker=2 db api worker` | **PASS** | `Worker mode started (bootstrap_marker=v2-p3-01,` 2건, 고유 `workerId` 2개, `worker_cycle_error` 0 |
| 로그 비밀값 | `api`·`worker` 전체 로그에서 VAPID 개인키·Cron 토큰·구독 `p256dh`/`auth`·수신 endpoint·시험 IP 검색 | **PASS** | 모두 0건 |
| 파일럿 템플릿 | `node --test docs/pilot/cron-worker-smoke.test.mjs docs/pilot/generate-vapid-keys.test.mjs` | **PASS (8/8)** | 기존 6 + 키 생성 2(65/32바이트, P1363 서명 짝 검증) |
| 프론트 회귀 | `node --test frontend/tests/*.test.mjs`, `node frontend/tests/qa21Checker.mjs` | **PASS** | 단위 **57/57**, QA21 **745건**(`failures: []`, 종료 0). 프론트 변경 0줄이라 Playwright E2E는 `NOT RUN`(직전 124/124 유지) |
| 범위·비밀값 | `git diff -- frontend index.html supabase docs/archive/v1 .github`, diff·신규 파일 패턴 검색 | **PASS** | 0줄. 패턴 일치 1건은 SECURITY 기존 문장의 `sb_secret_` 접두사 설명(비밀값 아님) |

- **커밋 전 비밀값 검사(gitleaks v8.30.1, CI와 같은 체크섬, 스테이징 파일 대상):** 1건(`generic-api-key`, `WebPushCryptoTest.java` RFC 8291 부록 A 공개 벡터 인증값) → `.gitleaks.toml`에 그 정확한 값만 예외 추가([SECURITY](../SECURITY.md) 근거 기록) → **0건**. 경로 조건을 함께 쓰면 파일 전체가 제외되어 가짜 비밀값을 놓치는 것을 확인해 값 일치 조건만 사용했고, 같은 파일·다른 파일의 가짜 비밀값은 계속 검출됨을 확인했다.
- **정리:** 합성 수신기 컨테이너 삭제, `docker compose down --remove-orphans`(로컬 합성 DB 볼륨 `call-your-name-phase3_postgres_data`는 보존 — `-v` 삭제는 자동 승인 모드에서 차단되어 수행하지 않음), 합성 키 임시 파일 삭제.
- **잔여 `NOT RUN`:** `V2-P3-04` L3 R32 독립 검수(G1~G4 코드), GitHub Actions `backend-docker` 실제 러너(원격 push 필요), 외부 리소스 생성·7일 합성 파일럿·실제 푸시 서비스(FCM·APNs·Mozilla) 수락·실기기 수신, Render 앞단 `X-Forwarded-For` 실제 형태, Phase 3 종료 R32·점검선 2.

## V2-P3-04 무료 파일럿 설정안·로컬 스모크·실행 조건 검토 (L3, 2026-12-23)

- **상태:** **`IN_PROGRESS`** (독립 검수·외부 파일럿·실기기 수신·컨테이너 재검증 전 `DONE` 미표시)
- **기준 커밋 / 워크트리:** `5ed71a4125579f01b9cc84aaae22db6c5d9ffafc` (`feat/v2-phase3`, `D:\dev\wt\call-your-name-phase3`). 기존 미커밋 변경(`docs/testing/TEST_REPORT.md`의 2026-12-23 R32 2차 PASS 절)을 그대로 보존했다. 참고: Orca 기본 워크트리(`C:\Users\kpsone\orca\workspaces\call-your-name\v2-phase3-4`)는 `MyungjuKim0524/v2-phase3-4` @ `7aae362`로 Phase 3 이전 기준이었다.
- **기존 승인 범위 확인:** `DECISIONS.md`·`CURRENT_STATE.md`·`active.md` 확인 결과, 외부 리소스 생성(Render·Cloudflare Workers·별도 V2 Supabase)·원격 push·공개 배포·결제수단 등록·영구 환경 변경에 대한 승인은 **없음**. 따라서 본 세션은 설정안·실행 순서·관측/비활성화 절차·무의존성 Cron 트리거 템플릿·로컬 스모크까지 수행했다.

### 1. 환경·Docker·D-017 실측 (영구 설정 변경 없음)

| 항목 | 명령 / 확인 | 결과 |
| --- | --- | --- |
| `docker version` | Client `29.10.2` (API `1.57`, `windows/amd64`, context `desktop-linux`) | **Server 미연결** (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.`) → 컨테이너·JDK·실물 PG 검증 **`NOT RUN`** |
| Docker VHDX 경로 (D-017) | `Get-Item D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` | **`11,228,151,808 B`** (`LastWriteTime: 2026-12-23 01:35:10`), [D-027](../DECISIONS.md)으로 D-017 충족 확정 |
| 디스크 여유 공간 | `Get-PSDrive C, D` | `C:` Used `155.2 GB` / Free **`64.0 GB`**, `D:` Used `53.2 GB` / Free **`878.3 GB`** |
| C: 캐시·환경변수 | `Test-Path`, `GetEnvironmentVariable(..., 'User')` | `C:\Users\kpsone\.gradle=False`, `C:\Users\kpsone\.m2=True`(기존), `C:\Users\kpsone\AppData\Local\ms-playwright=True`(기존), `FNM_DIR=C:\dev\fnm`, `GRADLE_USER_HOME`/`PLAYWRIGHT_BROWSERS_PATH` 미설정 |
| 호스트 런타임 | `Get-Command java, javac, node, npm, wrangler` | `node` `v24.22.3`, `npm` 존재 / `java`·`javac`·`wrangler` 미설치 |

### 2. 공식 무료 한도·계정 슬롯·과금 조건 및 필수 갭 요약

- 상세 표와 공식 근거 URL은 [OPERATIONS §11](../OPERATIONS.md#11-v2-p3-04-무료-파일럿-설정안실행-순서관측비활성화-절차)에 기록했다.
- 핵심 발견:
  1. **Render Free:** 750h/월 공유(**`* * * * *` 상시 가동 시 31일 기준 744h 소모, 여유 6h뿐**), 5GB 아웃바운드(카드 등록 시 초과 `$0.15/GB`, 미등록 시 정지), 500 빌드 분/월, **아웃바운드 IPv6 미지원(IPv4 전용)**.
  2. **Cloudflare Workers Free:** 100k req/일(매분 = 1,440/일, 1.44%), 10ms CPU, 50 subrequests, Worker당 Cron 3개/계정당 5개.
  3. **Supabase Free:** 활성 프로젝트 **최대 2개**(**v1이 1개 점유 중 → V2 잔여 슬롯 1개, 예비 0개**), 500MB DB, 5GB egress + 5GB cached, 7일 비활동 일시정지, **직접 연결(`5432`) IPv6 전용** → Render에서는 **Supavisor Shared Pooler Session Mode(`pooler.supabase.com:5432`, IPv4)** 사용 필수.
  4. **착수 전 필수 코드·설계 갭 (G1~G6):** G1 `POST /internal/dispatch/run` 인증 트리거 부재, G2 실제 VAPID(RFC 8292)+`aes128gcm`(RFC 8291) 미구현(순수 JDK 21 vs 서드파티 라이브러리 승인 필요), G3 `PORT`·저연결 HikariCP 미설정, G4 프록시 뒤 rate limit, G5 Docker Engine 미연결, G6 Render 750h 여유 6h 위험.

### 3. 실행 명령 및 실제 결과

| 검증 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| Cron 트리거 로컬 스모크 | `node --test docs/pilot/cron-worker-smoke.test.mjs` | **PASS (6/6)** | `756.2ms`. fail-closed, HTTPS 강제/loopback 예외, `fetch()` 404, 인증 POST 빈 본문, `401/409/503`, 타임아웃 및 토큰·URL 로그 미노출 확인 |
| 프론트 단위·정적 보안 | `node --test frontend/tests/*.test.mjs` | **PASS (57/57)** | `434.5ms`. 회귀 없음 |
| QA21 표현 금지 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS (745건)** | `temporaryCount: 0`, `failures: []`, `warnings: []`, 승인 예외 `E01·E02`만 적용 |
| 백엔드 컴파일·JUnit·Compose·이미지 | Docker Engine 미연결 + 호스트 JDK 미설치 | **`NOT RUN`** | `G1~G4` 미구현(`java` 파일 무변경으로 미검증 코드 미유입) |
| 7일 합성 데이터 외부 파일럿 | Render·Cloudflare·V2 Supabase 미승인 | **`NOT RUN`** | 누락·중복·5분 초과·콜드 스타트·복구·무료 사용량 여유 실측 전 |
| 실기기 Web Push 수신·권한 매트릭스 | Android Chrome·iOS Safari(홈 화면 추가/미추가)·데스크톱 Chrome/Firefox/macOS Safari | **`NOT RUN`** | VAPID/RFC 8291 미구현 및 파일럿 환경 미배포 |
| `V2-P3-04` L3 독립 검수 (R32) | 구현과 별도 세션 검수 | **`NOT RUN`** | 파일럿·실기기 완료 전 `DONE` 미표시 |

### 4. 공개 운영 판정 근거 현황 (보류)

| 항목 | 현재 상태 | 판정 |
| --- | --- | --- |
| 정상 예약 누락·중복·5분 초과(7일) | `NOT RUN` (외부 파일럿 미실행) | 보류 |
| 콜드 스타트·중단 복구 시간 | `NOT RUN` (로컬 스모크 타임아웃 처리만 확인) | 보류 |
| 무료 사용량 여유(Render/CF/Supabase) | 이론 한도 확인 완료, 실측 `NOT RUN` (Render 750h 중 744h 위험) | 보류 |
| 플랫폼별 수신·권한·미지원 안내 | 프론트 탐지 단위 검증 PASS, 실기기 수신 `NOT RUN` | 보류 |

### 5. R32 독립 검수 인계 메모

- **기준 커밋:** `5ed71a4125579f01b9cc84aaae22db6c5d9ffafc` (`feat/v2-phase3`, `D:\dev\wt\call-your-name-phase3`) + 미커밋 기존 R32 2차 PASS 절 보존.
- **본 세션 변경 대상:** `docs/pilot/{cloudflare-cron-worker.mjs,wrangler.toml.example,cron-worker-smoke.test.mjs}`, `docs/OPERATIONS.md` §11, `docs/tasks/active.md` (`V2-P3-04` 행), `docs/CURRENT_STATE.md`, `docs/testing/TEST_REPORT.md` (`V2-P3-04` 절). `index.html`, `supabase/`, `docs/archive/v1/`, `frontend/`, `backend/`, `.github/` 변경 0줄.
- **재실행 명령:** `node --test docs/pilot/cron-worker-smoke.test.mjs` / `node --test frontend/tests/*.test.mjs` / `node frontend/tests/qa21Checker.mjs`.
- **미검증 항목:** Docker PG17.6/Compose, G1~G4 구현·테스트, 7일 외부 파일럿, 실기기 Web Push, 공개 운영 판정, 점검선 2.

## V2-P3-01·02·03 L3 독립 재검수 (R32, 2차, 2026-12-23) — PASS

- **판정:** **`PASS`** — `V2-P3-01`, `V2-P3-02`, `V2-P3-03`의 L3 R32 독립 재검수 기준을 충족했다(1차 REVISE 차단 4건 및 비차단 정리 해소 확인).
- **유보 범위 (중요):** **V2 Phase 3 종료 및 [D-014](../DECISIONS.md) 점검선 2 판단은 `V2-P3-04`(무료 파일럿·실기기 Web Push·R32) 완료 시점에 수행하므로 본 재검수에서 종료 선언하지 않는다.** 본 검수 세션은 읽기 전용 검수 원칙(R32)에 따라 제품 코드·상태 문서를 수정하지 않고 본 `TEST_REPORT.md`만 기록했다(`CURRENT_STATE.md`·`active.md`의 `V2-P3-01~03` `DONE` 전환 및 아카이브 갱신은 후속 반영 대상).
- **대상 커밋 / 범위:** `5ed71a4125579f01b9cc84aaae22db6c5d9ffafc` (`feat/v2-phase3`, 워크트리 `D:\dev\wt\call-your-name-phase3`), 비교 기준 1차 REVISE 대상 `4fd7977` / 1차 보고서 `ad8e63e` / `main` `7aae362` / Phase 3 계획 `bb851b2`. `4fd7977..5ed71a4` 변경 15개 파일(`+572/-81`), Flyway `V1~V3` 마이그레이션 및 `backend/build.gradle` 변경 **0줄**, 제품 코드 수정 **0줄**.
- **대조 기준:** [PRD_V2](../planning/PRD_V2.md#49-f16f18--알림)(`NTF-01~12`, `§5.2·5.3`, `NFR-02·06~10`, `QA09~11·16~18·21`, `IP-05`), [D-013·017·025·027](../DECISIONS.md), [active §5](../tasks/active.md#5-v2-phase-3-개발-계획), [ARCHITECTURE](../ARCHITECTURE.md), [ERD](../ERD.md), [SECURITY](../SECURITY.md), [OPERATIONS](../OPERATIONS.md).
- **환경·Docker·D-017 실측 (영구 설정 미변경):**
  - `docker version`: Client `29.10.2` (`windows/amd64`, context `desktop-linux`) / Server Docker Desktop `4.103.0 (249122)` Engine `29.10.2` (`linux/amd64`) 정상 연결.
  - Docker VHDX 실제 경로·크기: **`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`**, **`11,127,488,512 B`**(최종 수정 `2026-12-23 00:21:24`, [D-027](../DECISIONS.md)으로 D-017 충족 확정).
  - 호스트 `C:\Users\kpsone\.gradle`: **`False`**(검증 전·중·후 전 구간 미생성 확인).

### 1. 1차 REVISE 차단 4건 및 비차단 정리 대조 결과

| 항목 | 1차 지적 | 2차 대조 및 실증 결과 | 판정 |
| --- | --- | --- | --- |
| **차단 1** (CI `backend-docker`) | 워커 기동 로그 grep 불일치(`)` 포함), `V1~V3`·PG IT 미연결 | `.github/workflows/ci.yml` L151~211 대조: `db` 선기동·동적 Compose 네트워크·`TEST_DB_URL` 전달·`PushSubscriptionPostgresIT`/`ReminderDispatchPostgresIT` XML(`failures="0"/errors="0"/skipped="0"`) 강제 확인·`flyway_schema_history` V1~V3 `t` 검증·워커 로그 패턴 `"Worker mode started (bootstrap_marker=v2-p3-01,"` 수정(`WorkerLifecycleRunner.java` L48 일치). `secret-scan`·`frontend-tests`·권한(`contents: read`)·액션 SHA 고정 무변경. 로컬 동일 절차 실증 통과 | **해소 (PASS)** |
| **차단 2** (`markDispatchStarted` 임대 연장) | 배치 후반 정상 건이 짧은 잔여 임대로 거짓 U1 격리될 위험 | `ReminderDispatchService.java` L409~484: 단일 `UPDATE` 내 `lease_until = now + leaseDuration` 원자적 연장(추가 DB 쓰기 0, `RETURNING attempts, lease_until`), L331·L499·L513 `finalizeDelivery` 재시도 창에 연장 `leaseUntil` 전달. 초기 임대 이미 만료된 송출 전 건은 `WHERE lease_until > now`로 안전 스킵(중복 0·거짓 U1 0). 신규 PG 통합 회귀 `p3AmbU1_markDispatchStartedExtendsLeasePreventsFalseU1AndAllowsFinalizeRetry` 직접 실행 통과(`0.403s`) | **해소 (PASS)** |
| **차단 3** (`dispatchBatch` 항목 격리·복호화 백오프/종결) | 배치 선두 poison-pill 예외로 후속 정상 건 기아 루프 | `ReminderDispatchService.java` L95~107·L113~124 두 `dispatchBatch` 오버로드 모두 항목별 `try/catch(RuntimeException)` 및 원문·스택 없는 `event=delivery_item_error ... errorType={}` 로그 적용. `PushSecretCrypto.decrypt` 전 실패 경로가 `IllegalStateException`을 던짐을 확인, `handleDecryptFailure`(L339~402)에서 `dispatch_started_at=NULL`·`attempts`/`ambiguousCount` 미증가 유지 및 `retryDeadline` 내 `PENDING`(`next_attempt_at=now+maxBackoff`, `failure_reason=NULL`) 지연 복귀 / 초과 시 `FAILED`(`RETRY_EXHAUSTED`, `completed_at=now`) 종결(`event=delivery_decrypt_failed`). V3 스키마 무변경. PG 통합 `p3Sec02`(`0.068s`)·`p3Sec03`(`0.157s`) 및 Compose `docker kill` 복구 실증 통과 | **해소 (PASS)** |
| **차단 4** (L3 Docker/PG 17.6 독립 재실행) | 1차 검수 시 Docker Engine 미연결로 `NOT RUN` | 검수자가 실물 PostgreSQL 17.6 + JDK 21 컨테이너 Gradle **39/39 PASS**, 멀티 스테이지 이미지 빌드·비루트(`10001`)/도구 미포함·크기(`503,531,098 B`), Compose `--scale worker=2`·Flyway V1~V3·`docker kill` 복구·로그 카나리아 미노출까지 직접 실행 통과 | **해소 (PASS)** |
| **비차단 정리** | 워커 식별자, 미사용 메서드, 노후 문서·`.env.example` | `DispatchProperties.resolveWorkerId`(`worker-<HOSTNAME>`, 최대 64자)·`docker-compose.yml`·`application.properties`·`ReminderScheduleCalculatorTest` 및 라이브 고유 `workerId` 2건 확인; `ReminderDispatchService` L552가 `PushSubscriptionService.deactivateAsExpiredIfUnchanged` 위임(동일 TX `PROPAGATION_REQUIRED`); `.env.example`·`ARCHITECTURE`·`ERD`(앵커 및 `claimed_sub_updated_at` 포함)·`OPERATIONS`·`SECURITY` 동기화 확인 | **반영 확인** |

### 2. 검수자 직접 실행 검증 결과

| 항목 | 실행 명령 / 환경 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| 작업 트리·대상 커밋 | `git -C D:\dev\wt\call-your-name-phase3 status --short --branch`, `rev-parse HEAD`, `log --oneline 4fd7977..HEAD` | **PASS** | `feat/v2-phase3`, `HEAD = 5ed71a4125579f01b9cc84aaae22db6c5d9ffafc` (`ad8e63e` → `5ed71a4`), 검수 전 작업 트리 깨끗함 |
| 환경·D-017 점검 | `docker version`, `Get-Item D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`, `Test-Path C:\Users\kpsone\.gradle` | **PASS** | Server `Docker Desktop 4.103.0` / Engine `29.10.2`, VHDX `11,127,488,512 B`, `C:\Users\kpsone\.gradle=False` |
| 백엔드 JUnit + 실물 PG 17.6 | `docker compose config --quiet` → `POSTGRES_PORT=15432 docker compose up -d --wait db` → `docker run --rm --network call-your-name-phase3_default -e GRADLE_USER_HOME=/tmp/gradle -e TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev ... eclipse-temurin:21-jdk-noble sh ./gradlew --no-daemon test --rerun-tasks` | **PASS (39/39, skip 1)** | `BUILD SUCCESSFUL in 4m 36s` (`GRADLE_EXIT=0`, `HOST_DOT_GRADLE=False`). `HealthControllerTest` 2/2, `PushSecretCryptoTest` 3/3, `PushSubscriptionPostgresIT` 3/3(`skipped=0`), `RateLimitFilterTest` 1/1, `ReminderControllerTest` 5/5, `ReminderDispatchPostgresIT` **15/15**(`skipped=0`, 신규 `p3AmbU1_markDispatchStartedExtendsLeasePreventsFalseU1AndAllowsFinalizeRetry` `0.403s`·`p3Sec03_decryptPoisonPillAndItemErrorDoNotStarveBatch` `0.157s`·`p3Sec02` `0.068s`·`p3Lse01` `2.224s`·`p3Lck01` `7.384s` 포함), `ReminderInputValidatorTest` 4/4, `ReminderScheduleCalculatorTest` **6/6**, `ReminderDispatchBenchmarkIT` `tests=1, skipped=1`. `CI_XML_CHECK` 2/2 (`exists=True, failures="0", errors="0", skipped="0"`) |
| 멀티 스테이지 이미지·격리 | `docker compose build api`, `docker image inspect gureume-gidae-backend:local`, `docker run --rm --entrypoint id/sh gureume-gidae-backend:local` | **PASS** | `BUILD_EXIT=0`(`5.5s`), `IMAGE_ID=sha256:f1eec5644a044fa4acb10c73b29617f9e968d5a3a7dbea9c28f7aff0f75039d9`, `IMAGE_SIZE=503,531,098 B`, `RUNTIME_UID=10001`, `JAVAC=ABSENT`, `GRADLE=ABSENT`, `JAR=PRESENT` |
| Compose `--scale worker=2`·`docker kill` 복구·로그 카나리아 | `POSTGRES_PORT=15432 BACKEND_PORT=18080 docker compose up -d --wait --scale worker=2 db api worker` + 카나리아 `CLAIMED` 행 주입 + `docker kill` + `docker compose down -v --remove-orphans` | **PASS** | `HEALTH_BODY={"status":"ok","mode":"api"}`, `BOOTSTRAP_MARKER=v2-p3-01`, `FLYWAY_V1=t`, `FLYWAY_V2=t`, `FLYWAY_V3=t`, `DB_VOLUME=volume|call-your-name-phase3_postgres_data`, `WORKER_COUNT=2`, `WORKER_IDS=worker-bc6310fd25e1,worker-6624f22d23b2`(`DISTINCT_WORKER_IDS=2`), `CI_GREP_MATCH_COUNT=2`. `worker-bc6310fd25e1` `docker kill` 후 `worker-6624f22d23b2` 재선점(`W2_RECLAIMED=True`)·복호화 실패 지연 복귀(`W2_DECRYPT_DEFERRED=True`, `RECOVERED_ROW=PENDING|0|NULL|NULL|NULL|true`), `WORKER_CYCLE_ERR_COUNT=0`, `COMPOSE_LOG_SECRET_LEAKED=False`(`R32_CANARY` 등 전 패턴 미노출), 정리 후 `HOST_DOT_GRADLE=False` |
| 프론트 단위·정적 보안 | `node --test frontend/tests/*.test.mjs` | **PASS** | **57/57 PASS** (`UNIT_EXIT=0`, `846ms`) |
| QA21 표현 금지 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | **745건 PASS** (`QA21_EXIT=0`, `temporaryCount: 0`, `failures: []`, `warnings: []`, 승인 예외 `E01·E02`만 적용) |
| Playwright E2E 전체 회귀 | `npx playwright test` (`frontend/tests/e2e`) | **PASS** | **124/124 PASS** (`3.4m`, desktop+mobile, 재시도 0, `E2E_EXIT=0`) |
| v1 불변·비밀값·비용·스키마 | `git diff --name-only 7aae362..5ed71a4 -- index.html supabase/ docs/archive/v1/`, `git ls-files` + `git diff bb851b2..5ed71a4` 비밀 패턴 스캔, `backend/build.gradle`·`db/migration/` diff | **PASS** | `V1_DIFF_COUNT=0`, `TRACKED_SECRET_FILES=0`, `SECRET_SCAN_HITS=0`, `V1~V3` 마이그레이션·`build.gradle` `4fd7977..5ed71a4` 변경 0건, 신규 서드파티 의존성 0, 추가 비용 0원 |

### 3. 경미한 비차단 관찰 및 잔여 `NOT RUN`

- **경미한 비차단 관찰 (PASS를 막지 않음, 후속 정리 시 참고):**
  1. `docs/CURRENT_STATE.md` L105에 과거 `V2-P1-08` 항목의 `Docker 디스크 이미지 위치 미확인` 괄호 메모 1줄이 잔존한다(L91은 `D-027` 충족 확정으로 갱신됨).
  2. `DispatchProperties.resolveWorkerId`는 `HOSTNAME` 폴백은 64자(`claimed_by VARCHAR(64)`)로 자르지만, 명시적 `DISPATCH_WORKER_ID` 설정값에는 길이 상한 검증이 없다(운영자 오입력 방어용으로 추후 검증 권장).
- **잔여 `NOT RUN` (보존):**
  - GitHub Actions `backend-docker` 실제 러너 실행(원격 push·PR 생성 후 확인).
  - `QA18` `10k w4_b50` 단일 변수 참고 벤치마크(선택 항목, 기존 세션 3B 클린 3× 21/21 측정 유지).
  - `V2-P3-04` 무료 파일럿(Render Free + Cloudflare Cron + 별도 V2 Supabase DB)·실기기 Web Push·최종 Phase 3 종료 R32 및 [D-014](../DECISIONS.md) 점검선 2 판단.

## V2-P3-01·02·03 R32 1차 REVISE 수정 및 재검증 (L3, 2026-12-22)

- **상태:** 로컬 수정·실물 PostgreSQL 17.6·Compose `--scale worker=2`·프론트 회귀 **PASS** (**`IN_PROGRESS` 유지** — L3 작업이므로 분리 세션 R32 2차 독립 재검수 PASS 전 `DONE` 미표시).
- **기준 / 워크트리:** 브랜치 `feat/v2-phase3`(`D:\dev\wt\call-your-name-phase3`), 기준 커밋 `ad8e63e`(R32 1차 대상 `4fd7977`). Flyway `V1~V3` 무변경(`V4` 미추가), 신규 서드파티 의존성 0, 추가 비용 0원.
- **환경·Docker·D-017 실측:** `docker version` Client `29.10.2` / Server Docker Desktop `4.103.0 (249122)` Engine `29.10.2`(`linux/amd64`) 정상 연결. VHDX `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` **`11,093,934,080 B`**([D-027](../DECISIONS.md)으로 D-017 충족 확정). 호스트 `C:\Users\kpsone\.gradle`=`False`(빌드 캐시는 임시 named volume `gureum_p3_rev_gradle` 사용 후 삭제).
- **이미지:** `gureume-gidae-backend:local` (`sha256:f3237457a631a14edb3ff50f22c5a57d8aa1ae43d14d7cceacc3f6d20fa248d6`) **`503,531,098 B`** (직전 `503,528,609 B` 대비 `+2,489 B`), `uid=10001`, `javac`/`gradle` 미포함, `/app/app.jar` 확인.

### 1. R32 1차 지적 사항 수정 내역

| 구분 | 파일 | 조치 내용 |
| --- | --- | --- |
| **차단 1** (`backend-docker` CI) | `.github/workflows/ci.yml` | 워커 기동 로그 검사를 `"Worker mode started (bootstrap_marker=v2-p3-01,"`로 수정, `flyway_schema_history` V1·V2·V3 모두 `success='t'` 검증, Gradle 테스트 전 `docker compose up -d --wait db` 기동 및 동적 Compose 네트워크 + `TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev` 전달, `PushSubscriptionPostgresIT`·`ReminderDispatchPostgresIT` XML(`failures=0/errors=0/skipped=0`) 강제 확인 추가. `secret-scan`·`frontend-tests` 필수 검사·권한·액션 SHA 고정 무변경 |
| **차단 2** (배치 후반 거짓 U1) | `ReminderDispatchService.java` | `markDispatchStarted` 기존 `UPDATE`에서 `lease_until = now + leaseDuration`을 원자적 연장(추가 DB 쓰기 0, `RETURNING attempts, lease_until`), `StartResult`가 갱신 `leaseUntil`을 반환하고 `processClaimed`·`finalizeDelivery` 재시도 창 검사에 전달 |
| **차단 3** (poison-pill 배치 기아) | `ReminderDispatchService.java` | `dispatchBatch` 루프 항목별 `try/catch`(`event=delivery_item_error ... errorType={}`, 원문·스택 미노출). 복호화 실패(`IllegalStateException`) 시 `dispatch_started_at=NULL`·`attempts`·`ambiguousCount` 미증가 유지, `now + maxBackoff <= scheduled_at + retryMaxWindow`면 `PENDING`(`next_attempt_at=now+maxBackoff`, `failure_reason=NULL`) 지연 복귀, 초과 시 `FAILED`(`RETRY_EXHAUSTED`, `completed_at=now`) 종결(`event=delivery_decrypt_failed`, 암호문·키·스택 미노출) |
| **비차단** (워커 식별자) | `docker-compose.yml`, `application.properties`, `DispatchProperties.java` | `DISPATCH_WORKER_ID` 미설정 시 `HOSTNAME` 기반 `worker-<HOSTNAME>`(최대 64자) 생성(`HOSTNAME` 부재 시 `worker-local`, 명시 값 호환 유지) |
| **비차단** (미사용 메서드) | `ReminderDispatchService.java` | 인라인 R3 SQL을 `PushSubscriptionService.deactivateAsExpiredIfUnchanged` 위임으로 일원화 |
| **비차단** (노후 문서·예시) | `CURRENT_STATE.md`, `ARCHITECTURE.md`, `ERD.md`, `SECURITY.md`, `OPERATIONS.md`, `.env.example` | 세션 3A/3B 노후 문구, `V3 예정` 제거 및 `claimed_sub_updated_at` 추가, 7번째 조건부 키·구현 상태 동기화, `DISPATCH_*` 예시 추가(비밀값 없음) |

### 2. 재검증 실행 명령 및 실제 결과

| 항목 | 실행 명령 / 환경 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| Compose 설정 검증 | `docker compose config --quiet` | **PASS** | 종료 코드 0 |
| 백엔드 JUnit + 실물 PG 17.6 (`ci.yml` 동일 네트워크) | `docker run --rm --network call-your-name-phase3_default -e GRADLE_USER_HOME=/tmp/gradle -e TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev ... sh ./gradlew --no-daemon test --rerun-tasks` | **PASS (39/39, skip 1)** | 1차 시도에서 Docker 컨테이너 일시적 DNS 오류(`repo.maven.apache.org: No address associated with hostname`) 발생 → `getent hosts` 정상 확인 후 재시도 `BUILD SUCCESSFUL in 11m 54s`(`GRADLE_EXIT=0`, `HOST_DOT_GRADLE=False`). `HealthControllerTest` 2/2, `PushSecretCryptoTest` 3/3, `PushSubscriptionPostgresIT` 3/3(`skipped=0`), `RateLimitFilterTest` 1/1, `ReminderControllerTest` 5/5, `ReminderDispatchPostgresIT` **15/15**(`skipped=0`, 신규 `p3AmbU1_markDispatchStartedExtendsLeasePreventsFalseU1AndAllowsFinalizeRetry`·`p3Sec03_decryptPoisonPillAndItemErrorDoNotStarveBatch` 및 갱신 `p3Sec02`·`p3AmbU1` 포함, `[P3-LSE-01] recovery_elapsed_ms=2192`), `ReminderInputValidatorTest` 4/4, `ReminderScheduleCalculatorTest` **6/6**(신규 `resolvesWorkerIdWithHostnameFallbackAndLengthCap`), `ReminderDispatchBenchmarkIT` `tests=1, skipped=1`(벤치마크 제외) |
| 이미지 빌드·격리 점검 | `docker compose build api` + `docker run --rm --entrypoint id/sh gureume-gidae-backend:local` | **PASS** | `503,531,098 B`(`sha256:f3237457a631...`), `RUNTIME_UID=10001`, `JAVAC=ABSENT`, `GRADLE=ABSENT`, `JAR=PRESENT` |
| Compose `--scale worker=2`·`ci.yml` 검사·`docker kill` 복구·로그 점검 | `POSTGRES_PORT=15432 BACKEND_PORT=18080 docker compose up -d --wait --scale worker=2 db api worker` + `docker kill` | **PASS** | `GET /api/health` → `{"status":"ok","mode":"api"}`, `v2_bootstrap_marker=v2-p3-01`, `FLYWAY_V1=t`, `FLYWAY_V2=t`, `FLYWAY_V3=t`, `DB_VOLUME_TYPE=volume`(`call-your-name-phase3_postgres_data`). 고유 `workerId` 2건 확인: `worker-1` `worker-eb4e62392e1e`, `worker-2` `worker-5406044e1487`(기동 로그 패턴 일치 2건). `worker-1` 강제 종료 후 `worker-2`가 송출 전 `CLAIMED` 행(`66666666-...`)을 `event=delivery_reclaimed_presend workerId=worker-5406044e1487`로 재선점하고 `event=delivery_decrypt_failed action=defer_pending` 처리(`RECOVERED_ROW=PENDING|0|NULL|NULL|NULL|true`). **`WORKER_CYCLE_ERR_COUNT=0`**, **`COMPOSE_LOG_SECRET_LEAKED=False`** |
| 정리 | `docker compose down -v --remove-orphans`, `docker volume rm gureum_p3_rev_gradle` | **PASS** | 임시 컨테이너·네트워크·볼륨 삭제 완료, `HOST_DOT_GRADLE=False` |
| 프론트 단위·정적 보안 | `node --test frontend/tests/*.test.mjs` | **PASS** | **57/57 PASS** |
| QA21 표현 금지 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | **745건 PASS**(`temporaryCount: 0`, `failures: []`, `warnings: []`, 승인 예외 `E01·E02`만 적용) |
| Playwright E2E 전체 회귀 | `npx playwright test` (`frontend/tests/e2e`) | **PASS** | **124/124 PASS**(`13.6m`, desktop+mobile, `notifications-settings.spec.mjs` 14건 포함, 재시도 0, `E2E_EXIT=0`, Gradle 병행 실행으로 벽시계 시간 증가) |
| v1 보존(`R18·IP-05`) | `git diff --name-only 7aae362..HEAD -- index.html supabase/ docs/archive/v1/` | **PASS** | `V1_DIFF_COUNT=0` |

### 3. 미실행 (`NOT RUN`) 및 참고 관찰

- **R32 2차 독립 재검수 (`V2-P3-01·02·03`):** 필수 미완료(재검수 PASS 전 `DONE` 미표시).
- **GitHub Actions `backend-docker` 실제 러너 실행:** 원격 push 전이므로 미실행.
- **`10k w4_b50` 참고 벤치마크:** 선택 항목으로 본 수정 세션에서는 미실행(`ReminderDispatchBenchmarkIT` 기본 `configs` 유지).
- **외부 파일럿·실기기 Web Push (`V2-P3-04`):** 미착수.
- **참고:** `ci.yml`처럼 동일 `db`에서 `ReminderDispatchPostgresIT` 실행 직후 `api`·`worker`를 기동하면 마지막 테스트가 남긴 손상 테스트 행이 워커 기동 시 1회 `event=delivery_decrypt_failed action=defer_pending`을 출력한다(무해·비밀값 미노출·`worker_cycle_error=0`).

## V2-P3-01·02·03 L3 독립 검수 (R32, 1차, 2026-12-22) — REVISE

- **판정:** **`REVISE`** — `V2-P3-01`, `V2-P3-02`, `V2-P3-03` 모두 `IN_PROGRESS` 유지(`DONE` 미표시). `V2-P3-04` 미착수 및 R32 미통과 상태이므로 **Phase 3 종료 및 D-014 점검선 2 판단은 보류**한다.
- **대상 커밋 / 범위:** `4fd79772dbdd3f2a76f9474dd53f208cf8fb30e2` (`feat/v2-phase3`, 워크트리 `D:\dev\wt\call-your-name-phase3`), 비교 기준 `bb851b2`(Phase 3 계획) 및 `7aae362`(PR #29 `main`). 제품 코드 수정 **0줄**(읽기 전용 검수, 본 `TEST_REPORT.md`만 기록).
- **대조 기준:** [PRD_V2](../planning/PRD_V2.md#49-f16f18--알림)(`NTF-01~12`, `§5.2·5.3`, `NFR-02·06~10`, `QA09~11·16~18·21`, `IP-05`), [D-013·014·015·017·025·027](../DECISIONS.md), [active §5](../tasks/active.md#5-v2-phase-3-개발-계획), [ARCHITECTURE](../ARCHITECTURE.md), [ERD](../ERD.md), [API](../API.md), [OpenAPI](../openapi/v2-reminders-openapi.yaml), [SECURITY](../SECURITY.md), [OPERATIONS](../OPERATIONS.md), [TEST_PLAN](TEST_PLAN.md#phase-3-검증-계획과-기술적-근거).
- **환경·Docker·D-017 실측 (영구 설정 미변경):**
  - `docker version`: Client `29.10.2` (`windows/amd64`, context `desktop-linux`) 확인, **Docker Engine Server 미연결**(`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`). 호스트 `java`·`gradle` 미설치(`node.exe`·`npm.ps1`·`docker.exe` 확인).
  - Docker 데이터 VHDX 실제 경로: **`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`** (`11,093,934,080 B`, 최종 수정 `2026-12-22 23:06:47`, [D-027](../DECISIONS.md)으로 D-017 충족 확정 — D-017 계획 표 `D:\dev\docker`와 경로·이름 상이).
  - 디스크·캐시: `D:` NTFS 여유 `943.25 GB` / `1000.17 GB`, `C:` NTFS 여유 `70.74 GB` / `235.37 GB`. `C:\Users\kpsone\.gradle`=`False`(미생성 유지), 기존 `C:\Users\kpsone\.m2`=`True`·`C:\Users\kpsone\AppData\Local\ms-playwright`=`True`, `FNM_DIR=C:\dev\fnm`, `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정.

### 1. 검수자 직접 실행 검증 결과

| 항목 | 실행 명령 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| 작업 트리·이력 | `git -C D:/dev/wt/call-your-name-phase3 status --short --branch`, `git log --oneline bb851b2..HEAD` | **PASS** | `feat/v2-phase3`, `HEAD = 4fd7977` (커밋 6건: `4c629ca`→`caf1f71`→`08cb51e`→`7e292cf`→`90fcaf7`→`4fd7977`), 작업 트리 깨끗함 |
| V1 보존(R18·IP-05) | `git -C D:/dev/wt/call-your-name-phase3 diff --name-only 7aae362..4fd7977 -- index.html supabase/ docs/archive/v1/` | **PASS** | 변경 파일 **0건** |
| 비밀값·추적 금지 파일(R13) | `git ls-files` 패턴 점검 + `git diff bb851b2..4fd7977` 비밀 패턴 정규식 스캔 | **PASS** | `.env`/`.pem`/`.key`/`.p12`/`.jks` 추적 **0건**, 비밀 패턴 매치 **0건**(`SECRET_SCAN_HITS=0`) |
| 비용 0원·의존성(R16·D-027) | `backend/build.gradle`·`docker-compose.yml`·`frontend/` 전수 대조 | **PASS** | `D-027` 승인 Spring Boot `4.2.0`/Java 21/Gradle `9.9.4`/PG `17.6-alpine` 최소 스타터 외 신규 서드파티 0, 가짜 푸시·HTTP 클라이언트 JDK 표준 API, 유료 리소스 0 |
| CI 워커 기동 로그 패턴 대조 | `.github/workflows/ci.yml` L185·190 vs `WorkerLifecycleRunner.java` L48 문자열 매칭 | **FAIL** | `MATCHES_SIMULATED_LOG=False` — `ci.yml`은 닫는 괄호 포함 `"Worker mode started (bootstrap_marker=v2-p3-01)"` 검사, 실제 로그는 `"Worker mode started (bootstrap_marker=v2-p3-01, workerId=...)"` 출력 |
| 프론트 단위·정적 보안 테스트 | `node --test frontend/tests/*.test.mjs` (`D:\dev\wt\call-your-name-phase3`) | **PASS** | **57/57 PASS** (`UNIT_EXIT=0`, `fetch` `pushClient.js` 단독·금지 API 0·`sw.js` 주입 무시·S10 수명주기/전체 삭제 포함) |
| QA21 표현 금지 자동 검사 | `node frontend/tests/qa21Checker.mjs` (`D:\dev\wt\call-your-name-phase3`) | **PASS** | **745건 PASS** (`QA21_EXIT=0`, `temporaryCount: 0`, `failures: []`, `warnings: []`, 승인 예외 `E01·E02`만 적용, `sw.js` 포함) |
| Playwright E2E 전체 회귀 | `npx playwright test` (`D:\dev\wt\call-your-name-phase3\frontend\tests\e2e`) | **PASS** | **124/124 PASS** (`1.8m`, desktop+mobile, 재시도 0, `E2E_EXIT=0`, 신규 `notifications-settings.spec.mjs` 및 `font-size`·`resource-release`·`routine-flow`·`mailbox-replies` 포함) |
| Docker Engine 연결 | `docker version` | **FAIL (미실행)** | Client `29.10.2` 확인, Server 파이프 미연결(`dockerDesktopLinuxEngine` 없음) |
| 백엔드 JUnit·PG 17.6 통합·Compose·이미지 빌드 (`QA09~11·16~18`) | — | **`NOT RUN`** | Docker Engine 미실행 및 호스트 `java`/`gradle` 미설치로 검수자 직접 재실행 불가 |

### 2. 발견 사항

#### 차단 사항 (REVISE — 수정 및 재검수 필수)

1. **[차단 1 · V2-P3-01/03 CI 파손] `.github/workflows/ci.yml` `backend-docker` 워커 기동 로그 검사 불일치 (CI 실패 확정):**
   - `WorkerLifecycleRunner.java` L48이 `V2-P3-03`에서 `"Worker mode started (bootstrap_marker={}, workerId={}, ...)"`로 바뀌었으나, `.github/workflows/ci.yml` L185·L190은 여전히 `grep -q "Worker mode started (bootstrap_marker=v2-p3-01)"`(닫는 괄호 포함)을 검사한다(`MATCHES_SIMULATED_LOG=False`). PR/push 시 60초 타임아웃 후 실패가 확정적이다.
   - **조치:** `ci.yml` 워커 로그 매칭을 현재 형식에 맞게 수정하고 `flyway_schema_history` V1~V3 검증을 동기화한다.
2. **[차단 2 · V2-P3-03 동시성·임대 불변식 결함] `markDispatchStarted`의 `lease_until` 미갱신으로 인한 배치 후반 거짓 U1 격리:**
   - `ReminderDispatchService.claimBatch`(L103)는 최대 `batchSize`(기본 50, 벤치마크 200)건을 한 번에 `lease_until = t0 + leaseDuration`(기본 30s)로 선점한 뒤 `dispatchBatch`(L82~85)가 순차 처리한다.
   - 그러나 `markDispatchStarted`(L349~370)는 `WHERE ... AND lease_until > ?`만 확인하고 **`lease_until`을 `now + leaseDuration`으로 연장하지 않는다.** 앞선 항목이 12초 이상(예: 실 푸시 지연·앞선 건 10s 타임아웃)을 소비하면, 배치 후반 건은 남은 임대가 `connect(3s) + request(10s) + margin(5s) = 18s` 미만(최악 0.1s)인 상태에서 `dispatch_started_at`을 커밋하고 HTTP 송출을 시작해 `ARCHITECTURE §4` 임대 불변식이 깨진다.
   - 그 결과 정상 진행 중인 HTTP 요청 도중 임대가 만료되면 타 워커가 `dispatch_started_at IS NOT NULL && lease_until <= now`로 판정해 **거짓 U1 `FAILED(OUTCOME_AMBIGUOUS_NO_RETRY)`로 격리**하고 정상 `201`의 `SENT` 기록을 펜싱 차단한다.
   - **조치:** `markDispatchStarted` TX에서 `lease_until = now + leaseDuration`을 갱신하고 새 `leaseUntil`을 반환해 `finalizeDelivery` 재시도 창 검사(L402)에도 반영한다(또는 배치당 임대 예산 불변식을 강제). 배치 선행 지연 후 후속 건이 거짓 U1 없이 `SENT`되는 PG 통합 회귀 테스트를 추가한다.
3. **[차단 3 · V2-P3-03 장애 격리 결함] `dispatchBatch` 항목별 예외 미격리(Poison-Pill 배치 기아 루프):**
   - `ReminderDispatchService.dispatchBatch`(L82~85, L90~93)가 `processClaimed` 예외(예: `4fd7977` 복호화 실패 `IllegalStateException`, 단건 DB 종결 예외)를 항목별로 격리하지 않아, 배치 앞쪽 1건이 실패하면 이미 `CLAIMED`된 나머지 정상 건(최대 49건)을 전혀 처리하지 않고 중단한다.
   - 임대 만료 후 `claimBatch`가 `ORDER BY lease_until, id`로 동일 poison 건을 반복 선점하면 뒤따르는 정상 건이 매 30초마다 반복 기아 상태에 빠져 `NTF-02` 5분 허용 오차를 초과할 수 있다.
   - **조치:** `dispatchBatch`에서 항목별 예외를 안전 로그(`event=delivery_item_error`, 원문·스택 미노출)로 격리해 배치 잔여 정상 건을 계속 처리하고, 복호화 실패 건이 매 주기 배치 선두를 영구 점유하지 않도록 백오프/격리 정책을 명확히 하고 다건 배치 회귀 테스트를 추가한다.
4. **[차단 4 · L3 필수 독립 실행 `NOT RUN`] Docker Engine 미연결로 실물 PostgreSQL 17.6·컨테이너 검증 미재실행:**
   - 본 검수 시점 Docker Engine Server 미기동·호스트 `java`/`gradle` 부재로 `QA09~11·16~18` 백엔드 JUnit·PG 17.6 통합·멀티 스테이지 이미지·Compose `--scale worker=2` 복구를 검수자가 직접 재실행하지 못했다. 위 차단 1~3 수정 후 재검수 시 Docker Desktop을 기동해 검수자가 직접 재실행해야 `PASS` 판정이 가능하다.

#### 비차단 관찰 사항 (함께 정리 권장)

- **문서 동기화 잔여:** `CURRENT_STATE.md` L90~91(세션 3B 구현·컨테이너 `NOT RUN` 노후 문구)·L103(`측정 전`)·L107(`V2-P0-19·20 확인 전`), `ARCHITECTURE.md` L217·219(`세션 3A` 인계 문구), `ERD.md` L126~154 Mermaid(`V3 예정` 표기·`claimed_sub_updated_at` 누락), `SECURITY.md` L20·38·54(`6종`/`세션 3B 적용 필수`), `.env.example`(`V2-P3-03` `DISPATCH_*` 변수 예시 누락).
- **다중 워커 식별자:** `docker-compose.yml` L72 `DISPATCH_WORKER_ID:-worker-compose` 고정으로 `--scale worker=2` 시 두 컨테이너가 동일 `workerId`·`claimed_by`를 기록(펜싱은 `UUID lease_token` 기반이라 정합성 결함은 아니나 컨테이너 `HOSTNAME` 결합 권장).
- **미사용 메서드:** `PushSubscriptionService.deactivateAsExpiredIfUnchanged`는 `ReminderDispatchService`(L441~458)가 동일 SQL을 인라인하여 미사용 상태.
- **QA18 `10k` 2변수 동시 변경:** `ReminderDispatchBenchmarkIT` `10k`는 `w1_b50`→`w4_b200`으로 `workers`와 `batchSize`를 동시에 변경(`1k`는 1변수 원칙 준수).

### 3. 검증 통과(적합) 확인 영역

- **보안·프라이버시·로그 최소화(`R19`, `NTF-05`, `QA11`):** `push_subscriptions`·`reminder_deliveries`·`ReminderDtos`·`OpenAPI`·`sw.js`·`pushClient.js`에 이름·고민·감정·편지·활동 필드 0건, `fail-on-unknown-properties=true`, AES-256-GCM(12B 랜덤 IV), SHA-256 + `MessageDigest.isEqual`, `JdkHttpPushTransport`의 `HttpConnectTimeoutException`→`HttpTimeoutException` 구분 및 예외 원문/URL 로그 배제 확인.
- **SQL 제약·경합 구조(`NTF-03·04·08·10`):** `V1`~`V3` 마이그레이션(`VARCHAR(n)` + `CHECK` + `UNIQUE(subscription_id, kind, local_date)` + 부분 인덱스 4종), `V3` 백필 SQL, `FOR UPDATE OF d SKIP LOCKED` 잠금 대상 분리, `R1`(`DELETE` TX 내 `PENDING` 즉시 `EXPIRED`), `R2`(`markDispatchStarted` `FOR SHARE` 활성 재확인), `R3`(`updated_at <= claimedSubUpdatedAt` 조건부 404/410 만료), `R4`(`PATCH`/`POST` 당일 기발송 시 익일 예약) 정적 대조 적합.

## V2-P3-03 구현 및 QA10·11·16~18 검증 (세션 3B, L3, 2026-12-22)

- **상태:** 구현·로컬 실물 PostgreSQL 17.6·부하 비교·Compose 다중 워커 스모크 **PASS** (**`IN_PROGRESS`**, L3 작업이므로 분리 세션 R32 독립 검수 전 `DONE` 미선언).
- **기준 커밋 / 워크트리:** `7e292cf` (`feat/v2-phase3`, `D:\dev\wt\call-your-name-phase3`, Phase 3 계획 기준 `bb851b2`).
- **실행 환경 / D-017 실측:** Windows 11, 12th Gen Intel Core i5-1240P (12C/16T) / RAM 15.69 GB, Docker Desktop `4.103.0` / Engine `29.10.2` (`desktop-linux`, `linux/amd64`), Java `21.0.13.1` (`eclipse-temurin:21-jdk-noble`), Gradle `9.9.4`, PostgreSQL `17.6-alpine`. 실제 VHDX **`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`** (`10,459,545,600 B`, `D-027`로 D-017 충족 확정). `C:\Users\kpsone\.gradle` 미생성(`False`), 빌드 캐시는 Docker named volume `gureum_p3_03_gradle` 사용 후 삭제. 호스트 `5432`는 PID `6372` 점유 중 → Compose `POSTGRES_PORT=15432`, `BACKEND_PORT=18080`.
- **이미지 크기:** `gureume-gidae-backend:local` (`sha256:12dea2028006ef171018ce782bb0aa0f77d8329d4c6a95f4f393c561d4fa228a`) **`503,528,609 B`** (`V2-P3-02` `503,436,317 B` 대비 **`+92,292 B`**, 신규 서드파티 의존성 0).

### 1. 단위 · 실물 PostgreSQL 17.6 통합 · Compose 다중 워커 스모크 결과

| 검증 항목 | 실행 명령 / 환경 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| 전체 단위 + PG 17.6 통합 (`QA09~11, QA16~17`) | `docker run --rm --network call-your-name-phase3_default ... eclipse-temurin:21-jdk-noble sh -c "./gradlew --no-daemon test"` (`TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev`) | **PASS (35/35, skip 1)** | `HealthControllerTest` 2/2, `PushSecretCryptoTest` 3/3, `PushSubscriptionPostgresIT` 3/3, `RateLimitFilterTest` 1/1, `ReminderControllerTest` 5/5, `ReminderInputValidatorTest` 4/4, `ReminderScheduleCalculatorTest` 5/5, `ReminderDispatchPostgresIT` **12/12**(`P3-TZ-01`·`02`, `P3-WIN-01`+나노초 회귀, `P3-UNQ-01`, `P3-LCK-01` 200건 4워커, `P3-LSE-01` **`recovery_elapsed_ms=2196`**, `P3-LSE-02`, `P3-AMB-U1`, `P3-AMB-U2`, `P3-RSP-01`, `P3-RAC-01`, `P3-SEC-01`). `ReminderDispatchBenchmarkIT` 1건은 기본 실행에서 env 미설정으로 skip. `BUILD SUCCESSFUL in 3m 18s` |
| 구현 중 발견·수정 (버그) | `RUN_DISPATCH_BENCHMARK=true` 1차 예비 실행 | **수정·회귀 PASS** | Java `Instant.now()`(나노초) vs PG `TIMESTAMPTZ`(마이크로초) 반올림 오차로 `now.isBefore(nextDueAt)`가 `WINDOW_MISSED`로 오분류되던 실제 버그 발견. `ReminderEnqueueService`에 `truncatedTo(ChronoUnit.MICROS)` + `if (effectiveNow.isBefore(sub.nextDueAt())) continue;` 가드 적용 및 `p3Win01` 회귀 통과. `ReminderDispatchService`에 테스트 시계 일관성 오버로드(`dispatchBatch(workerId, now, batchSize)`) 추가 |
| Compose 다중 워커 스모크·강제 종료 복구·로그 점검 | `POSTGRES_PORT=15432 BACKEND_PORT=18080 docker compose up -d --build --wait --scale worker=2 db api worker` + `docker kill` | **PASS** | `flyway_schema_history` V1(`init baseline`)·V2(`create push subscriptions`)·V3(`create reminder deliveries`) 모두 `success=t`. `GET /api/health` → `200` (`{"status":"ok","mode":"api"}`). `worker-1` 강제 종료 후 `worker-2`가 송출 전 `CLAIMED` 행(`66666666-...`, `lease_until = NOW()+2s`)을 `event=delivery_reclaimed_presend`로 재선점(`claimed_by=worker-compose`, `attempts=1`, `started=t`). 의도적 비암호문(`v1:placeholder:ep`)에 대한 `IllegalStateException`도 스택·원문 없이 `event=worker_cycle_error errorType=IllegalStateException`만 기록. **`COMPOSE_LOG_SECRET_LEAKED=False`** |
| 정리 | `docker compose down -v --remove-orphans`, `docker volume rm gureum_p3_03_gradle` | **PASS** | 임시 컨테이너·네트워크·볼륨 전부 삭제 완료(`CLEANUP_DONE=true`), `C:\Users\kpsone\.gradle`=`False` |

### 2. 인덱스 전후 `EXPLAIN (ANALYZE, BUFFERS)` (`P3-IDX-01`, 로컬 합성 데이터 `seed=20261222`)

> 조건: 선택도 5% 현재 도래 + 서울 21~23시 60% / 외 40% 편향 분포(`N=1,000`·`10,000`), `ANALYZE` 후 트랜잭션 롤백 하 실행. 로컬 합성 데이터 기준이며 운영 성능 보장이 아니다(`NFR-09`).

| 규모 | 쿼리 | 조건 | 실행 계획 | Buffers (`shared hit`) | Planning (ms) | Execution (ms) | 비교 |
| --- | --- | --- | --- | --- | ---: | ---: | --- |
| `N=1,000` | `enqueue_due` | **Index ON** | `Bitmap Index Scan (idx_push_subscriptions_active_next_due)` → `Bitmap Heap Scan` → `Sort` | scan `6` / total `69` | `0.743` | **`0.200`** | 기준 |
| `N=1,000` | `enqueue_due` | Index OFF | `Seq Scan` (`Rows Removed by Filter: 950`) → `Sort` | scan `72` / total `122` | `0.467` | `0.380` | **1.9× 느림** |
| `N=1,000` | `claim_pending` | **Index ON** | `Index Scan (idx_reminder_deliveries_pending_due)` | scan `2` / total `57, read=1` | `0.746` | **`0.117`** | 기준 |
| `N=1,000` | `claim_pending` | Index OFF | `Bitmap Heap Scan (idx_reminder_deliveries_sub_pending 폴백)` → `Sort` | scan `2` / total `52` | `0.271` | `0.144` | 1.2× 느림 |
| `N=10,000` | `enqueue_due` | **Index ON** | `Index Scan (idx_push_subscriptions_active_next_due)` (정렬 제거) | scan `52` / total `102` | `0.621` | **`0.123`** | 기준 |
| `N=10,000` | `enqueue_due` | Index OFF | `Seq Scan` (`Rows Removed by Filter: 9,500`) → `Sort` (95kB) | scan `715` / total `765` | `0.478` | `3.488` | **28.4× 느림** |
| `N=10,000` | `claim_pending` | **Index ON** | `Index Scan (idx_reminder_deliveries_pending_due)` (정렬 제거) | scan `47` / total `97, read=1` | `0.548` | **`0.111`** | 기준 |
| `N=10,000` | `claim_pending` | Index OFF | `Bitmap Heap Scan (idx_reminder_deliveries_sub_pending 폴백)` → `Sort` (56kB) | scan `13` / total `63` | `0.335` | `0.580` | **5.2× 느림** |

### 3. 클린 3× 부하 비교 (`P3-LOAD-01` / `QA18`, 단일 분 집중·가짜 푸시 10ms 지연)

> 명령: `RUN_DISPATCH_BENCHMARK=true ./gradlew --no-daemon test --tests com.gureumegidae.notification.ReminderDispatchBenchmarkIT --info` (`BUILD SUCCESSFUL in 19m 26s`, `seed=20261222`, 전 설정 `missing=0`, `duplicates=0`, `ambiguous=0`, `windowMissed=0`).
> 지연 지표는 `first_attempted_at - scheduled_at`(ms) 기준. HTTP 시도 횟수와 푸시 수락 횟수는 별도 집계. 실제 푸시 서비스 미사용.

| 설정 | 런 | 소요(s) | 처리량(tps) | p50(ms) | p95(ms) | p99(ms) | max(ms) | SENT | FAILED | EXPIRED | 누락 | 중복 | HTTP 시도 | 푸시 수락 | 재시도 | 모호(U1·U2) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `1k_baseline_w1_b50_idxON` | 1 | 24.517 | 40.8 | 14,312 | 23,379 | 24,315 | 24,564 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_baseline_w1_b50_idxON` | 2 | 22.211 | 45.0 | 11,658 | 21,184 | 22,026 | 22,249 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_baseline_w1_b50_idxON` | 3 | 22.813 | 43.8 | 12,216 | 21,757 | 22,635 | 22,849 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| **`1k_baseline_w1_b50_idxON`** | **중앙값** | **22.813** | **43.8** | **12,216** | **21,757** | **22,635** | **22,849** | - | - | - | - | - | - | - | - | - |
| `1k_w4_b50_idxON` | 1 | 6.085 | 164.3 | 3,774 | 5,851 | 6,049 | 6,123 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b50_idxON` | 2 | 6.145 | 162.7 | 3,699 | 5,870 | 6,093 | 6,177 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b50_idxON` | 3 | 5.666 | 176.5 | 3,364 | 5,410 | 5,615 | 5,696 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| **`1k_w4_b50_idxON`** | **중앙값** | **6.085** | **164.3** | **3,699** | **5,851** | **6,049** | **6,123** | - | - | - | - | - | - | - | - | - |
| `1k_w4_b200_idxON` | 1 | 9.085 | 110.1 | 3,539 | 8,104 | 8,927 | 9,115 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b200_idxON` | 2 | 9.229 | 108.4 | 3,872 | 8,272 | 9,062 | 9,278 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b200_idxON` | 3 | 9.172 | 109.0 | 3,466 | 8,173 | 8,997 | 9,209 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| **`1k_w4_b200_idxON`** | **중앙값** | **9.172** | **109.0** | **3,539** | **8,173** | **8,997** | **9,209** | - | - | - | - | - | - | - | - | - |
| `1k_w4_b50_idxOFF` | 1 | 6.038 | 165.6 | 3,508 | 5,823 | 6,025 | 6,068 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b50_idxOFF` | 2 | 5.640 | 177.3 | 3,376 | 5,445 | 5,607 | 5,672 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| `1k_w4_b50_idxOFF` | 3 | 5.564 | 179.7 | 3,527 | 5,361 | 5,547 | 5,591 | 1,000 | 0 | 0 | 0 | 0 | 1,000 | 1,000 | 0 | 0 |
| **`1k_w4_b50_idxOFF`** | **중앙값** | **5.640** | **177.3** | **3,508** | **5,445** | **5,607** | **5,672** | - | - | - | - | - | - | - | - | - |
| `1k_w4_b50_idxON_faults` *(2% 429→201, 2% 410)* | 1 | 6.264 | 156.4 | 3,588 | 5,679 | 5,880 | 5,984 | 980 | 0 | 20 | 0 | 0 | 1,020 | 980 | 20 | 0 |
| `1k_w4_b50_idxON_faults` | 2 | 6.423 | 152.6 | 3,721 | 5,899 | 6,066 | 6,129 | 980 | 0 | 20 | 0 | 0 | 1,020 | 980 | 20 | 0 |
| `1k_w4_b50_idxON_faults` | 3 | 6.461 | 151.7 | 3,761 | 5,940 | 6,123 | 6,197 | 980 | 0 | 20 | 0 | 0 | 1,020 | 980 | 20 | 0 |
| **`1k_w4_b50_idxON_faults`** | **중앙값** | **6.423** | **152.6** | **3,721** | **5,899** | **6,066** | **6,129** | - | - | - | - | - | - | - | - | - |
| `10k_baseline_w1_b50_idxON` | 1 | 214.197 | 46.7 | 112,991 | 205,507 | 212,878 | 214,642 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| `10k_baseline_w1_b50_idxON` | 2 | 208.379 | 48.0 | 110,302 | 199,455 | 207,073 | 208,830 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| `10k_baseline_w1_b50_idxON` | 3 | 214.214 | 46.7 | 104,417 | 203,923 | 212,837 | 214,653 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| **`10k_baseline_w1_b50_idxON`** | **중앙값** | **214.197** | **46.7** | **110,302** | **203,923** | **212,837** | **214,642** | - | - | - | - | - | - | - | - | - |
| `10k_w4_b200_idxON` | 1 | 62.639 | 159.6 | 37,368 | 59,194 | 62,249 | 63,200 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| `10k_w4_b200_idxON` | 2 | 61.785 | 161.9 | 36,689 | 58,246 | 61,402 | 62,325 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| `10k_w4_b200_idxON` | 3 | 86.457 | 115.7 | 45,957 | 80,732 | 85,712 | 87,139 | 10,000 | 0 | 0 | 0 | 0 | 10,000 | 10,000 | 0 | 0 |
| **`10k_w4_b200_idxON`** | **중앙값** | **62.639** | **159.6** | **37,368** | **59,194** | **62,249** | **63,200** | - | - | - | - | - | - | - | - | - |

- **관찰 및 설계 근거:**
  - 단일 워커 기준선 대비 4워커 `SKIP LOCKED`는 `1k`에서 **3.75×** (`43.8→164.3 tps`), `10k`에서 **3.42×** (`46.7→159.6 tps`) 처리량 향상(전 건 `5분 = 300s` 허용 오차 이내, 누락·중복 0).
  - `1k`에서 `batchSize=200`(`109.0 tps`)은 `batchSize=50`(`164.3 tps`)보다 느렸는데, 4워커 × 200건 = 800건을 첫 웨이브에서 선점해 마지막 200건이 불균형 분배되며 꼬리 지연(`p95=8,173ms`)이 증가하기 때문이다.
  - `1k` 단분 전량 도래 버스트에서는 테이블이 ~72페이지라 `idxOFF`와 `idxON` 처리량 차이가 미미하나, 선택도 5% 편향 분포(`N=10,000`) `EXPLAIN ANALYZE`에서는 부분 인덱스가 `enqueue_due` **28.4×**, `claim_pending` **5.2×** 빨랐다.
  - **후속 개선 반영 (2026-12-22):** Compose 스모크 중 발견한 `crypto.decrypt` 순서 이슈를 수정해 복호화를 `markDispatchStarted` 이전(DB 트랜잭션 밖)으로 이동하고 `event=delivery_decrypt_failed`(암호문·스택 미포함) 안전 로그를 추가했다. 신규 회귀 `p3Sec02_decryptFailureKeepsPreSendStateWithoutFalseAmbiguous` 포함 전체 단위·PG17.6 **36/36 PASS** (`ReminderDispatchPostgresIT` **13/13**, skip 1 벤치마크, `C:\Users\kpsone\.gradle`=`False`, `BUILD SUCCESSFUL in 4m 9s`). 복호화 실패 시 `dispatch_started_at=NULL`·`attempts=0`·`ambiguousCount=0`이 유지되며, 정상 키/암호문 복구 후 임대 만료 재선점으로 정상 발송(`SENT`, 중복 0·거짓 `U1` 0)된다. *(단, 이 개선 반영분은 재실행하지 않은 `QA18` 벤치마크 및 Compose 스모크 수치에 쿼리/스키마 변경이 없어 기존 측정을 그대로 유지한다.)*
- **미실행(`NOT RUN`):** 분리 세션 **R32 독립 검수**(`V2-P3-01·02·03`), GitHub Actions `backend-docker` 실제 러너 실행, 외부 파일럿·실기기 Web Push(`V2-P3-04`).

## V2-P3-03 구현 전 설계 검토 (세션 3A, L3 설계 단계, 2026-12-22)

- **상태:** 구현 전 설계 완료(**`IN_PROGRESS`**, 제품 코드·Flyway `V3`·실물 PostgreSQL 통합·부하 비교는 **세션 3B**에 인계, L3 작업이므로 구현·통합 검증·R32 독립 검수 완료 전 `DONE` 미선언).
- **기준 커밋 / 워크트리:** `caf1f71` (`feat/v2-phase3`, `D:\dev\wt\call-your-name-phase3`, Phase 3 계획 기준 `bb851b2` → `V2-P3-01` `4c629ca` → `V2-P3-02` `caf1f71`).
- **대조 범위:** [PRD_V2](../planning/PRD_V2.md#49-f16f18--알림)(`NTF-02·03·04·05·08~12`, `§5.2·5.3`, `NFR-02·06·09`, `QA10·11·16~18`), [D-013](../DECISIONS.md)·[V2-P0-20](../DECISIONS.md#v2-p0-20-무료-docker-호스팅예약-발송-조사), [TEST_PLAN V2-P0-26](TEST_PLAN.md#발송-엔진-비교-v2-p0-26), [API](../API.md)·[OpenAPI](../openapi/v2-reminders-openapi.yaml), [ERD](../ERD.md)·`V2__create_push_subscriptions.sql`, `PushSubscriptionService.java`·`PushSubscriptionEntity.java`·`PushSubscriptionPostgresIT.java`·`WorkerLifecycleRunner.java`·`frontend/sw.js`.

### 환경 · Docker · D-017 점검 결과

| 항목 | 실행 명령 | 결과 | 실제 관측값 |
| --- | --- | --- | --- |
| 작업 트리·이력 | `git -C D:\dev\wt\call-your-name-phase3 status --short --branch`, `git log --oneline bb851b2..HEAD` | **PASS** | 브랜치 `feat/v2-phase3`, `HEAD = caf1f71`, 시작 시 작업 트리 깨끗함. 직전 커밋 `4c629ca`(`V2-P3-01`), `caf1f71`(`V2-P3-02`) 확인 |
| Docker Engine 연결 | `docker version` | **FAIL (Daemon 미실행)** | Client `29.10.2` (`windows/amd64`, context `desktop-linux`) 확인, Server 연결 실패(`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`). 컨테이너 검증은 **`NOT RUN`** 처리 |
| D-017 Docker VHDX 경로 | `Test-Path` / `Get-Item "D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx"` | **확인 (표와 상이)** | 존재(`True`), 크기 **`10,459,545,600 B`**. [D-017](../DECISIONS.md#개발-환경-저장-위치-d-017) 계획 표(`D:\dev\docker`)와 경로·이름 다름. 영구 설정 변경 없음 |
| D-017 C: 캐시·환경변수·디스크 | `Get-ChildItem Env:`, `Test-Path`, `Get-Volume C,D` | **PASS (읽기 전용 확인)** | `C:\Users\kpsone\.gradle`=`NONE`, 기존 `C:\Users\kpsone\.m2`(1항목)·`C:\Users\kpsone\AppData\Local\ms-playwright`(5항목) 잔존(본 세션 미생성). `FNM_DIR=C:\dev\fnm`, `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정. `D:` NTFS `931.48 GB`(여유 `879.57 GB`), `C:` NTFS `219.21 GB`(여유 `66.19 GB`). 영구 환경 설정 미변경 |
| 컨테이너·DB 통합·부하 검증 (`QA10·11·16~18`) | — | **`NOT RUN`** | Docker Engine 미기동 및 세션 3A 범위가 구현 전 설계로 제한됨. 세션 3B에서 실행 |

### 설계 대조에서 식별한 핵심 쟁점 및 세션 3B 인계 주의사항

1. **외부 푸시 수락 불명확 구간(`U1`·`U2`) 및 Phase 3 미결정 5건 일괄 확정 ([D-027](../DECISIONS.md), 2026-12-22 사용자 승인):**
   - `U1`(푸시 `201` 수락 후 DB `SENT` 커밋 전 프로세스 종료) 및 `U2`(HTTP 송출 후 응답 읽기 타임아웃·소켓 리셋)는 **결정안 A(At-Most-Once, 송출 직전 `dispatch_started_at` 커밋 + 비재시도 `FAILED`/`OUTCOME_AMBIGUOUS_NO_RETRY` 격리 + `ambiguous_count` 별도 계측)**로 확정했다(일방적 `SENT` 기각, `PRD_V2 NTF-09`·`QA17` 반영, [ARCHITECTURE §6](../ARCHITECTURE.md#6-외부-푸시-수락-불명확-구간-분석-및-확정-정책-d-027-2026-12-22-사용자-승인)).
   - 동시에 `D-025` 유지·`NTF-05` 이름 없는 고정 문구 개정, `gureum_v2_notification` 7번째 조건부 키 승인, `V2-P3-01` 백엔드 주요 버전 확정, D-017 Docker VHDX 현재 D NTFS 경로 충족 확정을 `D-027`로 마감했다.
2. **구독 API ↔ 워커 경합 보강(`V2-P3-02` 코드 대조 결과):**
   - `PushSubscriptionService.deactivateAsExpired(id, reason)`는 현재 `updated_at` 조건 없이 비활성화한다. 세션 3B에서 워커의 `404`/`410` 만료 처리가 동시 `POST` 재등록을 덮어쓰지 않도록 `updated_at <= claimedSubUpdatedAt` 조건부 만료 가드를 추가해야 한다([ARCHITECTURE §5 R3](../ARCHITECTURE.md#5-해지만료변경-경합-처리-ntf-04-ntf-10)).
   - `DELETE /api/v1/reminders/{id}`는 구독 비활성화와 동일 트랜잭션에서 `reminder_deliveries`의 `PENDING` 행을 즉시 `EXPIRED`(`UNSUBSCRIBED`)로 전환해야 한다(R1).
3. **보안·로그 누출 예방 (`QA11`, R19):**
   - JDK `java.net.http.HttpClient` 예외의 `getMessage()`에 요청 `endpoint` URL 원문이 포함될 수 있으므로 워커는 예외 원문을 로그/DB에 남기지 않고 고정 사유 코드와 `endpointHashPrefix`(앞 8자리)만 기록해야 한다([SECURITY](../SECURITY.md)).
4. **`V3` 마이그레이션과 기존 통합 테스트(`PushSubscriptionPostgresIT`) 영향:**
   - `V3`에서 `push_subscriptions`에 `next_due_at`·`next_due_local_date`와 CHECK 제약, `reminder_deliveries` FK를 추가하므로, 세션 3B는 `V3` 백필 SQL·`PushSubscriptionService` 스케줄 갱신과 함께 `PushSubscriptionPostgresIT`의 `cleanTable()`(`DELETE FROM reminder_deliveries` 선행) 및 raw SQL 제약 테스트 컬럼을 동기화해야 한다.
   - Hibernate 7.4 `ddl-auto=validate` 호환을 위해 `V3` DDL에도 `CHAR(n)` 대신 `VARCHAR(n)`만 사용한다.

### `NOT RUN` (세션 3B·후속 단계 인계)

- Flyway `V3` 적용, `ReminderEnqueueService`·`ReminderDispatchService`·`PushTransport`·가짜 푸시 서버 구현
- `TEST_PLAN` 검증 표 `P3-TZ-01`~`P3-LOAD-01` 실물 PostgreSQL 17.6 + 다중 워커 통합 실행 (`QA10·11·16~18`)
- `EXPLAIN (ANALYZE, BUFFERS)` 인덱스 전후 비교 및 1,000·10,000건 기준선 대비 단계별 부하 측정(각 3회)
- `V2-P3-01`·`02`·`03` L3 **R32 독립 검수** 및 외부 파일럿/실기기(`V2-P3-04`)

## V2-P3-02 구현 및 QA09~11 검증 (L3, 2026-12-22)

- **상태:** 구현·로컬 검증 완료(**`IN_PROGRESS`**, L3 작업이므로 R32 독립 검수·실기기·정책 결정 확인 전 `DONE` 미선언).
- **기준 커밋 / 워크트리:** `4c629ca` 기반(`bb851b2` → `V2-P3-01` `4c629ca`), `D:\dev\wt\call-your-name-phase3` (`feat/v2-phase3`).
- **Docker / D-017 확인:** Docker Desktop `4.103.0` / Engine `29.10.2` (`desktop-linux`, `linux/amd64`) 정상 연결. 실제 VHDX 경로 **`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`** (`10,485,760,000 B`, 검증 시작 `10,418,651,136 B` — D-017 계획 표 `D:\dev\docker`와 경로·이름 상이). `C:\Users\kpsone\.gradle` 미생성(`False`). 호스트 PID `6372`가 `5432`를 점유 중이라 Compose 검증은 `POSTGRES_PORT=15432`, `BACKEND_PORT=18080` 사용.
- **이미지 크기:** `gureume-gidae-backend:local` (`sha256:2a35b1b38dd4...`) **`503,436,317 B`** (`V2-P3-01` 대비 `+70,959 B`, 신규 서드파티 의존성 0).

### 구현 중 발견·수정 사항

1. **Hibernate 7.4 `ddl-auto=validate` 타입 불일치:** 초기 `V2__create_push_subscriptions.sql`에서 `CHAR(64)` 사용 시 PostgreSQL `bpchar`와 기대 `VARCHAR` 불일치로 `api` 기동 실패 → `VARCHAR(64)` + 소문자 hex 64자 `CHECK`로 통일(`PushSubscriptionEntity.java`, `docs/ERD.md` 동기화) 후 재기동 `healthy` 확인.
2. **QA21 단위 테스트 격리:** `qa21Checker.mjs`에 `sw.js`를 무조건 포함시켜 `includeIndexHtml: false` 단위 테스트가 실패 → `includeServiceWorker = includeIndexHtml` 옵션으로 수정 후 `57/57 PASS`.

### 실행 명령 및 실제 결과

| 구분 | 실행 명령 / 방법 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| Compose 설정 | `docker compose config --quiet` | **PASS** | 종료 코드 0 |
| Flyway V1·V2 & 기동 | `POSTGRES_PORT=15432 BACKEND_PORT=18080 docker compose up -d --wait db api worker` + `psql` | **PASS** | `db`·`api` healthy, `worker` running (`Worker mode started (bootstrap_marker=v2-p3-01)`), `flyway_schema_history` V1·V2 `success=t` |
| 백엔드 JUnit + PG 17.6 (`QA09~11`) | `docker run --rm --network call-your-name-phase3_default -e TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev ... sh ./gradlew --no-daemon test --rerun-tasks` | **PASS** | 총 **18/18** (`failures=0, errors=0, skipped=0`): `HealthControllerTest` 2/2, `PushSecretCryptoTest` 3/3, `PushSubscriptionPostgresIT` 3/3(암호화 저장·토큰 회전·만료 `EXPIRED_410`→`409`·해지/멱등·DB UNIQUE/CHECK·4스레드 동시 중복 등록·로그 미노출), `RateLimitFilterTest` 1/1, `ReminderControllerTest` 5/5(알 수 없는 `name` 필드 `400`·CORS 허용/거부·로그 미노출), `ReminderInputValidatorTest` 4/4 |
| 라이브 HTTP 스모크·CORS·제한·로그 | `http://127.0.0.1:18080` 대상 PowerShell `Invoke-WebRequest` + `docker compose logs api` | **PASS** | `GET /api/health` `200`, `GET /api/v1/reminders/config` `200`, 미승인 `name` 필드 `400`(`leaked=False`), `POST` 신규 `201`·재등록 `200`(동일 ID·토큰 회전), `PATCH` `401`/`403`/`200`, CORS 허용 `200`·비허용 `403`, `DELETE` `204`·멱등 `204`, 해지 후 `PATCH` `409`, 요청 제한 `429`(`Retry-After: 58`), `API_LOG_LEAKED=False` |
| 프론트 단위·정적 보안·QA21 | `node --test frontend/tests/*.test.mjs`, `node frontend/tests/qa21Checker.mjs` | **PASS** | **57/57 PASS**(신규 `pushNotifications.test.mjs` 6건 포함: 지원 분기·최소 페이로드·S10 수명주기/409/삭제·`sw.js` 주입 무시·`fetch` 단독 모듈/금지 API 차단). QA21 **745건**(임시 0, `A0·B0`, 승인 예외 `E01·E02`만 적용, `sw.js` 포함) |
| Playwright E2E 전체 회귀 | `cd frontend/tests/e2e && npm ci --offline --ignore-scripts --no-audit --no-fund --cache D:\dev\npm-cache && npx playwright test` | **PASS** | **124/124 PASS** (`2.2m`, desktop+mobile, 재시도 0). 신규 `notifications-settings.spec.mjs` 포함(미연결·iOS 홈 화면 미추가·권한 거절·미지원 브라우저 안내 + 루틴 완주·320/360/390px 가로 넘침/44px). 기존 `font-size`·`resource-release`·`routine-flow`·`mailbox-replies`·`first-visit`·`cabin-background`·`ui-overhaul` 전원 통과 |
| 정리 | `docker compose down -v --remove-orphans`, `docker volume rm gureum_p3_02_gradle` | **PASS** | 임시 컨테이너·네트워크·볼륨 제거 완료 |

### `NOT RUN` (미실행·대기)

- **R32 독립 검수** (L3 필수, 구현 세션과 분리된 새 세션)
- **실기기 Web Push 검증** (iOS/iPadOS 16.4+ 홈 화면 추가/미추가, Android Chrome, 데스크톱 Chrome/Firefox/macOS Safari 실제 수신·권한 철회·브라우저 종료 상태) — `V2-P3-04`
- **실제 VAPID 키·HTTPS 외부 푸시 서버 연동** 및 예약 발송·다중 워커·임대·재시도·부하 비교 (`V2-P3-03`)
- **GitHub Actions `backend-docker` 실제 러너 실행** (`ubuntu-24.04`, 원격 push 전)
- **수동 확인 HTML 4종 재실행** (`tests/manual/*.html`, Phase 2 종료본 이후 UI 변경 범위는 S10 한정)
- **정책/결정 대기:** ① `NTF-05`(SW 이름 표시) vs `D-025`(IndexedDB 금지), ② `gureum_v2_notification` 저장 키 승인, ③ `V2-P3-01` 백엔드 주요 버전 확정

## V2-P3-01 구현 및 로컬 컨테이너 검증 (L3, 2026-12-21)

- **상태:** 구현·로컬 검증 완료(**`IN_PROGRESS`**, L3 작업이므로 R32 독립 검수·주요 버전 승인·CI 실제 러너 실행 전까지 `DONE` 미선언).
- **기준 커밋 / 워크트리:** `bb851b2` 기반, `D:\dev\wt\call-your-name-phase3` (`feat/v2-phase3`).

### 실행 환경 및 베이스 이미지

| 항목 | 실측값 |
| --- | --- |
| 호스트 CPU / RAM | 12th Gen Intel Core i5-1240P (12C/16T) / 15.69 GB |
| Docker Desktop / Engine / Buildx / Compose | `4.103.0` (249122) / `29.10.2` / `v0.39.0` / `v5.8.1`, `desktop-linux`, `overlayfs`, `linux/amd64` (WSL2 16 CPU / 7.6 GiB) |
| Docker 데이터 VHDX 실제 경로 | `D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` (4,289,724,416 B), `main\ext4.vhdx` (109,051,904 B) — D-017 표(`D:\dev\docker`)와 경로·이름 상이 |
| 캐시·도구 상태 | 호스트 `java`·`gradle` 미설치, `GRADLE_USER_HOME`·`JAVA_HOME` 미설정, `FNM_DIR=C:\dev\fnm`, `C:\Users\kpsone\.gradle` 미생성(`False`), 검증 전후 여유 `C:` `66.59→66.52 GB`, `D:` `885.38→879.63 GB` |
| 빌더 베이스 이미지 | `eclipse-temurin:21-jdk-noble` (`sha256:94b1944cddd1829ecf6adec6f7b0dd9eb8727320d91309cf053ee9429baf5630`, `676,618,495 B`) |
| 런타임 베이스 이미지 | `eclipse-temurin:21-jre-noble` (`sha256:24993b031606539deb2743c4623a63285995177fcabbf8f99378a241dddab5f7`, `403,219,082 B`) |
| DB 이미지 | `postgres:17.6-alpine` (`sha256:ef257d85f76e48da1c64832459b59fcaba1a4dac97bf5d7450c77753542eee94`, `397,621,977 B`) |

### 컨테이너 이미지 크기 및 빌드 시간 측정 (3회 반복)

- 측정 조건: 베이스 이미지 사전 pull 완료, 동일 커밋 워킹트리(`bb851b2`+`V2-P3-01` 구현), 동일 머신·Docker Engine(`linux/amd64`), 외부 네트워크(Maven Central / Gradle CDN) 연결. 단일 스테이지 JDK 비교 Dockerfile은 로컬 스크래치 전용(저장소 미커밋).
- `docker image inspect`의 `.Size`는 로컬 이미지 크기(바이트)이며 레지스트리 전송 크기와 혼용하지 않는다.

| 구분 | `docker image inspect` 크기 | JAR 크기 | 무캐시 빌드 3회 (중앙값) | 캐시 재빌드 3회 (중앙값) | 컨텍스트 전송 | 실행 사용자 / 도구 |
| --- | ---: | ---: | --- | --- | --- | --- |
| 멀티 스테이지 (`backend/Dockerfile`) | **`503,365,358 B`** (480.05 MiB) | `52,659,028 B` | `88.07s`, `133.39s`, `102.05s` (**`102.05s`**) | `4.05s`, `2.73s`, `2.74s` (**`2.74s`**) | `568B`(`.dockerignore`), `1.03kB`(증분) | `10001:10001`, `javac`·`gradle`·`/workspace` 없음 |
| 단일 스테이지 JDK 비교 (로컬 전용) | `1,369,790,559 B` (1,306.33 MiB) | `52,659,028 B` | `95.80s`, `119.62s`, `96.18s` (**`96.18s`**) | `4.20s`, `2.72s`, `2.74s` (**`2.74s`**) | `568B`, `1.03kB`(증분) | `0:0`(root), `javac`·`/workspace` 존재 |

- 크기 절감: **`-866,425,201 B` (`-63.25%`)**.

### 기능·보안·영속성 검증 결과

| 항목 | 실행 명령 / 방법 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| Gradle Wrapper 생성 | Docker `eclipse-temurin:21-jdk-noble`에서 Gradle `9.9.4` SHA-256(`b2e94884...de9f9b`) 검증 후 `wrapper` 생성 | **PASS** | `gradle-wrapper.properties`에 `distributionSha256Sum`·`validateDistributionUrl=true` 포함 |
| 단위 테스트 (JUnit) | Docker 컨테이너 `sh ./gradlew --no-daemon test` (`GRADLE_USER_HOME=/tmp/gradle`) | **PASS** | `HealthControllerTest` `tests=2, failures=0, errors=0, skipped=0` (200 OK 응답·503 DB 예외 미노출) |
| `.dockerignore` 제외 | `backend/`에 합성 파일(`.env.synthetic-test`, `synthetic-secret.pem`, `synthetic.log`, `local.properties`, `build/synthetic-artifact.tmp`) 생성 후 `alpine:3.20` 컨텍스트 덤프, 검증 후 삭제 | **PASS** | `transferring context: 70.87kB`, 합성 파일·`src/test/` 모두 미포함 확인 후 삭제(`Test-Path` 전원 `False`) |
| Compose 문법 | `docker compose config --quiet` | **PASS** | 종료 코드 0 |
| 이미지 공유·비루트·named volume | `POSTGRES_PORT=15432 BACKEND_PORT=18080 docker compose up -d --wait db api worker` + `docker inspect` | **PASS** | `api`·`worker` 동일 이미지(`sha256:46f6a14a...`), 양쪽 `User=10001:10001`, `db` 마운트 `Type=volume` (`call-your-name-phase3_postgres_data`, `/var/lib/postgresql/data`) |
| 헬스·Flyway V1·워커 기동/종료 | `Invoke-WebRequest http://127.0.0.1:18080/api/health`, `psql`, `docker compose logs worker`, `docker compose stop worker` | **PASS** | HTTP `200` `{"mode":"api","status":"ok"}`, `flyway_schema_history` `version=1, success=t`, `v2_bootstrap_marker` `baseline=v2-p3-01`, `worker` 4.336s 기동 및 `Worker mode started (bootstrap_marker=v2-p3-01)`, SIGTERM 시 `Worker mode stopping` |
| DB 재시작·재생성 영속성 | `restart_check` 행 삽입 → `docker compose restart db` → `docker compose down` + `up -d --wait db api worker` | **PASS** | 재시작·재생성 후에도 `restart_check=ok-v2-p3-01` 유지, `flyway_rows=1`, 헬스 HTTP `200` |
| 정리 | `docker compose down -v --remove-orphans`, `docker rmi gureume-gidae-backend:jdk-compare-local`, `docker volume rm gureum_tmp_gradle` | **PASS** | 로컬 테스트 리소스 정리 완료(기존 타 프로젝트 컨테이너·이미지·볼륨 미변경) |
| 기본 포트 `5432` 바인딩 | `docker compose up` (기본 포트) | **환경 충돌** | 호스트 PID `6372`가 `0.0.0.0:5432`·`[::]:5432` 점유 중(`bind: forbidden by access permissions`). `POSTGRES_PORT=15432`·`BACKEND_PORT=18080`으로 검증 완료 |

### `NOT RUN` (미실행·대기)

- **GitHub Actions `backend-docker` 실제 러너 실행** (`ubuntu-24.04`, PR push 전)
- **R32 독립 검수** (L3 필수, 구현 세션과 분리된 새 세션)
- **주요 버전 선택 사용자 확정** (`Spring Boot 4.2.0`, `Java 21`, `Gradle 9.9.4`, `PostgreSQL 17.6-alpine`)
- 운영 배포, 외부 호스팅, 알림 구독 API(`V2-P3-02`), 발송 엔진·부하 비교(`V2-P3-03`), 외부 파일럿·실기기(`V2-P3-04`)

## V2-P0-20 무료 호스팅 공식 문서 검토 (L2)

- 2026-12-21 공식 요금표·제한·스케줄러 문서를 읽고 컨테이너, 예약 실행, 결제수단·초과 과금, 정지 정책을 NTF-02·NFR-07과 대조했다. 5개 컨테이너 호스팅과 조합형 파일럿의 비교 근거는 [DECISIONS](../DECISIONS.md#v2-p0-20-무료-docker-호스팅예약-발송-조사)에 있다.
- NOT RUN — 계정별 무료 슬롯·한도 확인, 외부 리소스 생성, 이미지 빌드·배포, 예약 발송 시간·중복·복구·사용량 측정.

## V2 Phase 3 착수 전 계획 검토

- 공식 문서의 Web Push 조건과 무료 호스팅 제약을 검토했다. 호스팅 후보, NTF-02 허용 오차 5분, 새 부하 도구 없이 JUnit·JDK로 실행하는 방식을 [개발 계획](../tasks/active.md#5-v2-phase-3-개발-계획)과 [검증 계획](TEST_PLAN.md#phase-3-검증-계획과-기술적-근거)에 연결했다.
- NOT RUN — 실제 구독·수신, Docker 빌드·기동, 이미지 크기·빌드 시간 측정, PostgreSQL 통합·부하, 파일럿·R32. 이 항목은 Phase 3 실행 결과와 함께 갱신한다.

## PR #28 머지 후 CI·운영 반영·실기기 확인 (2026-12-21) — PASS

- **머지 커밋:** `ca1516b440be5f12d4306de11a3ccfce6bb21383` (`main`, PR #28, `2026-12-20T19:59:55Z` = `2026-12-21 04:59:55 KST`).
- **PR #28 체크리스트:** `gh pr edit 28`로 3개 항목 모두 `[x]` 반영 완료(서식 깨짐도 함께 수정).

| 항목 | 확인 방법 / 대상 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| PR #28 필수 CI | `gh pr view 28 --json statusCheckRollup` | **PASS** | `secret-scan` SUCCESS, `frontend-tests` SUCCESS, Vercel 프리뷰(`call-your-name`·`gureume-gidae`) SUCCESS |
| `main` push CI | `gh run view 50672911127` (`ca1516b`) | **PASS** | `secret-scan` SUCCESS, `frontend-tests` SUCCESS (단위 테스트·Playwright E2E 전체 통과) |
| 머지 코드 일치 | `git diff --stat 76ffc19 origin/main -- frontend/ index.html supabase/ docs/archive/v1/ .github/` | **PASS** | 출력 **0줄** (R32 2차 PASS 대상 `76ffc19`과 동일, 재대조 불필요) |
| v1 운영 응답 불변 | `GET https://call-your-name.vercel.app/` | **PASS** | HTTP `200`, `99,913` bytes, SHA-256 `f86b6b2ebf070653c20356955b651153a1956779914059e48c1ae0732535564e` (기준값 일치) |
| V2 운영 배포 파일 일치 | `GET https://gureume-gidae.vercel.app/` 핵심 6파일(`index.html`, `routineContent.js`, `letterFarewell.js`, `safetyGuide.js`, `mailbox.js`, `placeholderScreen.js`) | **PASS** | **6/6 HTTP 200**, 개행 정규화 후 저장소와 완전 일치 |
| iOS Safari 실기기 스모크 | 사용자 휴대폰(iOS Safari) 직접 실행 | **PASS (사용자 확인)** | 효과음 정상 재생, 루틴 플레이 정상 동작, `S09 도움받을 곳` 클릭 시 각 도움처 발신 창(`tel:`) 정상 표시 |
| D 드라이브 교체(`V2-P1-08`) | `Get-Volume C,D` + 사용자 환경변수/`npm config get cache` | **PARTIAL** | `D:\` **NTFS 931.5GB(여유 885.9GB)** 교체 완료, `npm` 캐시 **`D:\dev\npm-cache`**, `D:\dev\{call-your-name,fnm,npm-cache,npm-global}` 존재, `docker` 설치 확인. **미설정/미확인:** `FNM_DIR`=`C:\dev\fnm`, `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 미설정, Docker 디스크 이미지 위치 미확인 |

- **잔여 `NOT RUN`:** 개발자 도구 Network 탭 수동 확인, Android 실기기·Firefox·스크린리더(VoiceOver/TalkBack)·실제 OS 모션 줄임 설정, iOS Safari 320~390px 실측.

## V2 Phase 2 종료·점검선 1 독립 재검수 (R32, 2차, 2026-12-21) — PASS

- **대상 커밋 및 범위:** `76ffc19b4d99b81b432471e00e8c25d27307abfd` (`MyungjuKim0524/phase2-2nd-dev`, 로컬 커밋·미푸시). 제품·테스트 변경은 `29e152e`에 있고 `76ffc19`는 문서 2개(`CURRENT_STATE.md`·`TEST_REPORT.md`, ±4줄)만 바꾼다. 1차 대상 `298adef` 대비 `git diff 298adef..76ffc19`(29개 파일, +495/-164)를 직접 대조했다.
- **대조 기준:** 아래 1차 절의 차단 발견 1~4·재검수 범위, [PRD_V2](../planning/PRD_V2.md) §4·§7(`QA06·QA07·QA21`, `LTR-07·LTR-08`, `SCN-01`)·§8(Phase 2 산출물·점검선 1), [DECISIONS](../DECISIONS.md) `D-014·D-019·D-024·D-025·D-026`, [SECURITY](../SECURITY.md) 기기 내 데이터 정책, [RIGHTS §1](../assets/RIGHTS.md#1-그래픽), [SCENARIO](../design/SCENARIO.md) "V2 루틴 콘텐츠".
- **검수 원칙:** 구현·수정 세션 및 1차 검수 세션과 분리된 새 세션(`phase2-2nd-dev-check` 워크트리, `1847c06`에서 `git merge --ff-only 76ffc19`로 대상 일치)에서 수행했다. 구현 자체 검증 결과에 의존하지 않고 모든 명령을 다시 실행했으며, 재현 스크립트는 저장소 밖 scratch에 두었다. 구현 코드·테스트 소스는 수정하지 않았다(결함 주입 3종은 실행 후 `git checkout --`으로 원복, 작업 트리 깨끗함 확인).
- **실행 환경:** Windows 11 Home / Node `v24.22.3` / Google Chrome `159.0.8154.108`(Playwright `channel: "chrome"`) / Playwright `1.65.2`(`frontend/tests/e2e`에서 `npm ci --offline --ignore-scripts --no-audit --no-fund --cache D:/dev/npm-cache`, 3패키지, 신규 의존성 0).
- **판정: `PASS`** — 1차 차단 발견 1~4 모두 해소, 회귀 없음. Phase 2 종료 R32와 D-014 공식 점검선 1(최소 흐름 이름 → 상황 → 장면 → 편지 → 안전 경로)의 로컬 검증 조건을 충족한다. 단 아래 잔여 NOT RUN은 점검선 1 통과로 해소되지 않는다.

### 직접 실행 결과

| 항목 | 재현 명령 / 방법 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| 경계 파일 무변경 | `git diff --stat 1847c06 76ffc19 -- index.html supabase/ docs/archive/v1/ .github/ frontend/tests/e2e/package.json frontend/tests/e2e/package-lock.json` | **PASS** | 출력 0줄(`298adef..76ffc19` 범위도 같은 경로 0줄) |
| diff 위생 | `git diff --check 298adef 76ffc19` | **PASS** | exit 0 |
| QA21 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 700건(루틴 381 + 샘플/캐릭터 33 + 소스 286), `temporaryCount: 0`, 적용 예외 `A13`(`E02`)·`A11`(`E01`) 2건뿐, failures 0·warnings 0 |
| 단위·통합 | `node --test frontend/tests/*.test.mjs` | **PASS** | **51/51**, 실패 0 |
| Playwright E2E 전체 | `cd frontend/tests/e2e; CI=1 node node_modules/@playwright/test/cli.js test --reporter=line` | **PASS** | **110/110 passed (1.9m)**, desktop + Pixel 7, 워커 3, `retries: 0`, exit 0 |
| 수동 확인 HTML 4종 | `E2E_PORT=4291 node frontend/tests/e2e/server.mjs`(이 세션에서 기동·종료) + 독립 스크립트로 Chrome에서 각 페이지 `document.title === "DONE"` 대기 후 `#out` 판독(`narrow-check`는 320×568 창) | **4/4 PASS** | `browser-check` PASS 28줄, `character-check` 38줄, `narrow-check` 3줄(390·360·320px, `S07` 2/2 포함), `onboarding-cabin-check` 36줄. 모두 `RESULT: PASS (실패 0건)`, 페이지 오류 0, 종료 후 `gureum_v2_*` 잔존 0. `29e152e` 이후 콘텐츠 문구 수정(사용자 결정 반영분)이 들어간 트리에서 실행했으므로 수정 세션의 NOT RUN(문구 수정 후 수동 HTML 미재실행)도 이것으로 해소 |
| 임시 ID 잔존 | `grep -rn "temp-1\|-temp\|emo-medium\|sit-career\|start-sample\|medium" frontend/src frontend/tests/manual` | **PASS** | 0건 |

### 1차 차단 발견별 재대조

| 1차 발견 | 판정 | 독립 확인 근거 |
| --- | --- | --- |
| 1 `S08` 안내 문구가 D-025 영속 저장과 모순 | **해소** | 독립 Chrome(1280×800·320×568·390×844)에서 실제 루틴 완주 후 `S08` `[data-role="mailbox-notice"]` = `"편지와 다음 날 답장은 이 기기에만 보관돼요. 서버로 보내지 않고, 설정에서 언제든 모두 지울 수 있어요."`(14.72px). 새로고침 후에도 같은 문구와 `해냈어 · 2026-12-22` 기록 유지. `S10` 안내(`저장된 이름, 편지, 답장, 기록이 모두 지워져요`)·SECURITY 기기 내 저장 정책과 모순 없음. 구 문구(`이번 방문 동안`·`준비하고 있어요`)는 소스 0건. 회귀 검사: 구 문구를 되돌려 주입하면 `mailbox-replies.spec.mjs`가 `Expected substring: "이 기기에만 보관"`으로 FAIL |
| 2 `S10` 삭제 직후 `reducedMotion`·전역 바 잔류 | **해소** | 독립 Chrome에서 S01 이름 기억 → 루틴 완주 → 다음 날 답장 열람·`[해냈어]` → 모션 토글·소리 켬으로 **`gureum_v2_*` 6키 전부 + v1 키** 상태를 만든 뒤 `[정말 지우기]`. **새로고침 전 즉시:** 키는 `["call_your_name_guestbook_v1"]`만(값 보존), `#motion-toggle-btn` `aria-pressed`·`aria-label`, `html[data-reduced-motion]`, `#sound-toggle-btn`(`false`/`소리 꺼짐`)이 OS 기본값으로 복원. OS 모션 보통(1280·320: `reducedMotion: true` 저장 → 삭제 직후 `false`/`모션 보통`)과 **OS 모션 줄임 에뮬레이션**(390: `reducedMotion: false` 저장 → 삭제 직후 `true`/`모션 줄임`) 둘 다 PASS. 같은 탭에서 S01을 계속 진행해도 `gureum_v2_prefs`·`userName` 재생성 없음, 새로고침 후 상태 일치, 페이지 오류·외부 요청 0. 코드 대조: `placeholderScreen.js`가 `clearAll()` 뒤 `audio.setEnabled(false)`·`stopAll()`·`soundEnabled: false`·`reducedMotion: defaults.reducedMotion`을 설정하고, `main.js` `state.subscribe`가 값 변화 시 `syncGlobalControls()` 호출(삭제 시 `savePrefs` 미호출이라 키 재생성 없음). 결함 주입: ⓐ `reducedMotion` 복원 제거 → 단위 2건 FAIL + E2E `Expected "false" / Received "true"` FAIL, ⓑ `main.js` 구독 동기화 무력화 → 단위 2건 FAIL + E2E 같은 단계 FAIL |
| 3 수동 확인 HTML 4종 FAIL·임시 ID 잔존 | **해소** | 위 표 4/4 PASS, 임시 ID 0건. 갱신 diff를 읽어 검사 완화 여부를 확인: 기대값을 D-024 인사말·`line-1~4`·`emotion-choice`·`S07` 2화면(`letter-next`·`letter-enc`)으로 바꾸고, "저장 키는 `firstVisitDone`만" 검사를 D-025 허용 키 검사 + 이름 미기억 시 `userName` 부재 검사로 대체했으며, `S10` 취소·확정 삭제 검사를 추가했다(삭제된 검사 없음) |
| 4(a) RIGHTS 미등록 | **해소** | [RIGHTS §1](../assets/RIGHTS.md#1-그래픽)에 `DELIVERY_LETTER_SVG` 행(자체, `letterFarewell.js`, 둥근 봉투·접힘선·하트 봉인)이 있고 소스(`letterFarewell.js:10-16`, path 3개·외부 참조 없음)와 일치. 1행은 `별둥·버몽·잎콩(구 가칭 …)`으로 정리. `frontend/src`의 `<svg`는 `characterSvg.js`·`svgDom.js`·`uiIcons.js`·`letterFarewell.js`뿐이며 모두 §1에 등록됨. 외부 URL·`@import`·이미지 참조 0건 |
| 4(b) SCENARIO ↔ `routineContent.js` 불일치 | **해소** | 독립 스크립트(`collectRoutineContentTexts()` 381건을 `SCENARIO.md` 본문과 공백 정규화 후 부분 문자열 대조): **330건 정확 일치, 미일치 51건은 전부 상단 배지 `이야기 · {축 이름}`**(6종)이며 SCENARIO 373행에 패턴으로 명시됨. 배지 외 미일치 0건. 이모지는 `🌙2·🌿1·☕4·✨4·💛5·💌4`로 허용 6종 밖 0건, L209 구 "이모지 미사용" 규칙은 D-026 개정 문구로 교체됨, `🐾`는 코드·DECISIONS·CHARACTERS·RIGHTS에서 제외로 일치 |
| 4(c) QA06·QA21 사람 점검표 | **해소(조건 기재)** | 아래 수정 절의 점검표가 D-024 + D-026 최종본(6축×12장면·편지·답장·배웅)을 대상으로 PLANNING_V2 §4.4 항목별 판정·근거·관찰을 남겼고, 점검 주체가 구현 에이전트라는 한계를 스스로 명시했다. 표본 대조: 이행 확인·의무형·`잘될 거야`·`완료율`·`오지 못한` 패턴 0건(`꼭` 3건은 `꼭 필요한`(주석)·`꼭꼭 담아서`·`꼭 챙겨 뒀어`로 의무형 아님), 관찰 반영 3건(`ltr.emo.2` `라고`, `enc.light.3` `될 수 있어`, `reply.body.1`)이 코드·SCENARIO에 같은 문자열로 들어감. PRD QA21의 "사람이 읽는 점검표(SCENARIO)"는 SCENARIO §7 자체 점검 + 이 표로 충족 |

### 비차단 관찰 (판정에 영향 없음, 후속 정리 권장)

1. 관찰 반영 문구 3건(`ltr.emo.2`·`enc.light.3`·`reply.body.1`)과 배웅 `사랑해 💛`·맺음 `잊지 않고 기억할게` 유지의 **사용자 결정 근거는 이 문서(구현 세션 기록)에만 있다.** D-026 승인 범위의 문구 다듬기라 DECISIONS 기록 대상은 아니라고 보지만, 검수자는 사용자 승인 자체를 독립 확인하지 못했다(기록 의존).
2. 상단 요약 표 "R32 1차 REVISE 수정 … 후 로컬 재검증" 행의 비고에 `미커밋`이 남아 있다(실제로는 `29e152e`로 커밋됨, 아래 수정 절 본문은 갱신됨). 구현 세션이 닫을 때 정리.
3. SCENARIO·`routineContent.js` `reply.body.3`의 `힘 들면`은 표준 띄어쓰기로 `힘들면`이 맞다(두 문서가 같은 문자열이라 SCN-01 불일치는 아님). 다음 문구 다듬기(V2-P0-05 후속)에서 사용자 확인.
4. `frontend/tests/manual/*.html`은 종료 시 같은 출처의 `gureum_v2_*` 키를 모두 지운다. 로컬 테스트 서버 출처에서만 실행하도록 이미 안내되어 있어 영향은 없으나, 운영 주소에서 열지 않는다는 점은 OPERATIONS의 `frontend/tests/` 공개 노출 결정(미결)과 함께 보면 된다.

### 구현 세션의 종료 처리에 필요한 근거와 잔여 NOT RUN

- **근거:** 이 절(R32 2차 PASS, 대상 `76ffc19`)과 1차 절(`298adef`)의 안전 경로·미전송·날짜 경계·6축×12장면 320px PASS(대상 코드 변경 없는 범위라 재사용). 이를 근거로 구현 세션이 `CURRENT_STATE.md`·`active.md`·`archive/v2/phase-02.md`에 Phase 2 종료와 D-014 공식 점검선 1 통과를 기록할 수 있다. 이 검수 세션은 그 문서들을 수정하지 않았다.
- **원격 반영 전 조건:** 대상 커밋은 **미푸시**다. push 전 R13 비밀값 검사, PR의 필수 검사 `secret-scan`·`frontend-tests`(D-022) 통과를 확인해야 한다. 머지 후 코드가 `76ffc19`와 다르면 그 차이만 재대조한다.
- **NOT RUN(이번 검수 기준):** GitHub Actions CI(미푸시), `S09` `tel:` 링크 실기기 발신, 개발자 도구 Network 탭 수동 확인(대신 Playwright·독립 스크립트의 요청 기록으로 외부 요청 0 확인), Safari·Firefox·실기기·스크린리더·실제 OS 모션 줄임 설정(Playwright `reducedMotion` 에뮬레이션만 확인), 운영 배포 및 배포 후 스모크·v1 응답 불변 확인, 수동 HTML의 사람 육안 확인(자동 판독만).

## V2 Phase 2 종료·점검선 1 독립 검수 (R32, 1차, 2026-12-21) — REVISE

- **대상 커밋 및 범위:** `298adef65c46337b0cef490c6c5b836b6252a5e4` (`MyungjuKim0524/v2-phase2-planning`, 로컬 커밋). Phase 1 종료·D-022 기준 커밋 `1847c062325e37d8dbc22768644b67004d83ea17`(`origin/main`) 대비 `git diff 1847c06..298adef`(62개 파일, +7018/-414) 전체를 검수했다.
- **대조 기준:** [PRD_V2](../planning/PRD_V2.md) §4·§6·§7·§8(`QA02~04·06~08·14·21`, `RTN-01~05`, `SCN-01~05`, `LTR-01~08·10`, `SAFE-01~04`, `COMMON-01~03`, `NFR-01~06·10`), [DECISIONS](../DECISIONS.md) `D-014·D-019·D-020·D-021·D-022·D-023·D-024·D-025·D-026`, [SCENARIO](../design/SCENARIO.md), [SECURITY](../SECURITY.md), [RIGHTS](../assets/RIGHTS.md), [SCREEN_DESIGN §6.4](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통).
- **검수 원칙:** 구현 세션과 분리된 새 세션(`Phase2-check` 워크트리, `git merge --ff-only 298adef`로 대상 커밋 일치)에서 수행했으며 구현 코드와 테스트 소스는 수정하지 않았다.
- **실행 환경:** Windows / Node `v24.22.3` / Google Chrome(Playwright `channel: "chrome"`) / Playwright `1.65.2`(`D:\dev\npm-cache` 오프라인 `npm ci --offline --ignore-scripts --no-audit --no-fund`, 신규 의존성 없음).
- **판정: `REVISE` (Phase 2 종료 및 D-014 공식 점검선 1 통과 보류).**

### 직접 실행 및 합성 재현 결과

| 항목 | 재현 명령 / 방법 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| 경계·diff 위생 | `git diff --stat 1847c06..298adef -- index.html supabase/ docs/archive/v1/ .github/ frontend/tests/e2e/package*.json` / `git diff --check 1847c06..298adef` | **PASS** | v1·CI·`package*.json` diff 0줄, 공백·충돌 오류 0건 |
| 정적 보안·금지 API·잔존어 검사 | `Select-String` (`frontend/src`, `frontend/index.html`) + Node 이모지 전수 스캔 | **PASS** | `fetch`·`XMLHttpRequest`·`sendBeacon`·`WebSocket`·`EventSource`·`document.cookie`·`sessionStorage`·`indexedDB`·`innerHTML` 코드 0건(`localStorage`는 `localStore.js` 전용). 런타임 구 캐릭터명·`1388`·`"안전 안내"`·`isTemporary: true` 0건. 이모지는 `routineContent.js`의 D-026 허용 6종(`🌙 🌿 ☕ ✨ 💛 💌`)만 존재(`safetyGuide.js`·위기 문장 0건) |
| QA21 표현 금지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 **700건**(루틴 381 + 샘플/캐릭터 33 + 소스 286), `contentStatus: "v2-confirmed-2"`, `temporaryCount: 0`, 승인 예외 **`E01·E02`만 적용**, A0·B0 |
| 단위·통합·QA06·QA07·QA14·QA21 | `node --test frontend/tests/*.test.mjs` | **PASS** | **48/48 PASS** (272.5ms) |
| Playwright E2E 전체 (Phase 1 회귀 + Phase 2) | `Push-Location frontend\tests\e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test; Pop-Location` | **PASS** | **110/110 PASS**(desktop + Pixel 7 mobile, 워커 3, 재시도 0, 1.7m) |
| 합성 재현 ① — 안전 경로·중단 미저장 (`QA04·QA08`) | 독립 Chrome 스크립트(저장소 밖 scratch): `S03→S04→S05→S06` 중단 후 저장소, `S03` 위기 선택지(`crisis-support`) → `S09(crisis)` → `S02` → `S08` 확인 | **PASS** | `S06` 중단·위기 선택 모두 `gureum_v2_firstVisitDone` 외 키 0건(편지·답장·활동 0건), `S08` 빈 우편함, `S09(crisis)` 이름 미치환·이모지 0건·`109/마들랜/1577-0199/119` 확인(`1388` 0건). *(참고: `S07` 진입 시점에 편지·답장이 즉시 저장되므로 `S07`에서 `Escape` 중단 시 편지 1건이 남고 `visitCount`는 0 유지 — SECURITY §기기 내 데이터 정책 "S07 편지 조합 시 저장"과 합치)* |
| 합성 재현 ② — 연말 자정 날짜 경계·시계 역행 (`QA14`) | 독립 Chrome `page.clock`: `2026-12-31T23:59:30` 루틴 완료 → `23:59:59` `reload` → `2027-01-01T00:00:01` `reload` → 열람 → `2026-12-30` 역행 `reload` | **PASS** | `23:59:59` 배지 숨김, `00:00:01` `새 답장 1` 노출, 열람 후 과거 시계 역행·새로고침에도 `"답장 읽음"`·본문 유지(오류 0건) |
| 합성 재현 ③ — 6축×12장면 320px 전수 (`QA02·QA03`) | 독립 Chrome 320×568에서 6개 축·12개 상황 전부 진입·감정 선택 노드 측정 | **PASS** | 12/12 장면 `scrollWidth === 320`(넘침 0건), 감정 단어 최소 3개(3~4개), 페이지 오류 0건 |
| 합성 재현 ④ — `S10` 삭제 확인 다이얼로그 320px·6키 삭제 (`QA07`) | 독립 Chrome 320×568·390×844에서 6키 전부 채운 뒤 `S10` 확인 열기·글자 크기·버튼 44px·`Escape` 취소·`[정말 지우기]` 직후/새로고침 후 상태 확인 | **부분 FAIL** | 320px 넘침 0건·14px 미만 0건·모든 버튼 >=44px·`Escape` 취소 후 `S10` 유지·`localStorage` 6키 전체 삭제 및 v1 키 보존 PASS. **결함:** 삭제 직후(새로고침 전) `data-reduced-motion="true"`·`#motion-toggle-btn[aria-pressed="true"]` 잔류(아래 발견 2) |
| 합성 재현 ⑤ — `S08` 우편함 안내 문구 확인 (`QA07`) | 독립 Chrome `S08` `[data-role="mailbox-notice"]` 실측 | **FAIL** | 영속 저장(D-025) 완료 상태인데 `"편지와 다음 날 답장은 이번 방문 동안 여기 모아 두어요. 오래 보관하는 저장 방식은 차근차근 준비하고 있어요."` 노출(아래 발견 1) |
| 기존 수동 확인 HTML 4종 (`frontend/tests/manual/`) | 로컬 정적 서버 + 독립 Chrome으로 4페이지 실행 후 `#out` 확인 | **4/4 FAIL** | `browser-check.html`(실패 2건: 구 인사말 기대값·임시 ID `sit-career-temp-1`), `character-check.html`(실패 1건: `start-sample` 누락), `narrow-check.html`(실패 1건: `sit-career-temp-1` null 클릭), `onboarding-cabin-check.html`(실패 1건: `sit-career-temp-1` 누락) — 아래 발견 3 |

### 발견 사항

1. **종료 차단 — `S08` 우편함 안내 문구가 실제 영속 저장(D-025·V2-P0-15)과 모순됨 (`LTR-07·LTR-08`).**
   - 위치: [mailbox.js](../../frontend/src/features/mailbox.js#L58-L59) (및 상단 주석 L9~L11)
   - 재현 근거: `V2-P2-04`(D-025)에서 편지·답장·활동·모션 설정 6종을 `localStorage`에 영속 저장하고 `S10`은 `"저장된 이름, 편지, 답장, 기록이 모두 지워져요"`라고 안내하지만, 실제 브라우저에서 `S08`에 들어가면 `[data-role="mailbox-notice"]`에 `"편지와 다음 날 답장은 이번 방문 동안 여기 모아 두어요. 오래 보관하는 저장 방식은 차근차근 준비하고 있어요."`가 그대로 표시된다.
   - 영향: 사용자 화면에서 실제 기기 영속 저장(새로고침 유지·200통 보관·`S10` 전체 삭제)과 상반되는 잘못된 안내를 제공한다.
   - 수정 항목: `S08` 안내 문구(및 주석)를 D-025 기기 내 저장 정책(기기 저장·서버 미전송·설정에서 삭제 가능)에 맞게 고치고 회귀 테스트를 추가한다.

2. **종료 차단 — `S10` 전체 삭제 직후 `reducedMotion` 메모리 상태와 전역 바 UI가 초기화되지 않음 (`LTR-08·US10·SECURITY`).**
   - 위치: [placeholderScreen.js](../../frontend/src/features/placeholderScreen.js#L130-L145), [main.js](../../frontend/src/main.js#L85-L125)
   - 재현 근거: 6종 키 전부(`gureum_v2_prefs: {"reducedMotion":true}` 포함)가 저장된 상태에서 `S10` `[정말 지우기]`를 누르면 `localStorage`에서 `gureum_v2_*` 6개 키는 모두 삭제되지만(`call_your_name_guestbook_v1` 보존), 직후 이동한 `S01` 화면에서는 `document.documentElement.dataset.reducedMotion === "true"`, `#motion-toggle-btn[aria-pressed="true"]`로 남고 새로고침을 해야 `"false"`로 돌아온다. `placeholderScreen.js`가 `reducedMotion`을 초기값(`prefersReducedMotion`)으로 리셋하지 않으며 `main.js`의 `syncGlobalControls()`도 `state` 변경을 구독하지 않는다.
   - 영향: 전체 삭제 직후 같은 탭에서 계속 사용할 때 저장소(`gureum_v2_prefs` 없음)와 화면·메모리 상태(`reducedMotion: true`)가 어긋난다.
   - 수정 항목: `S10` 전체 삭제 시 `reducedMotion`을 OS 기본값(`prefersReducedMotion`)으로 복원하고 전역 바 UI·`data-reduced-motion`을 즉시 동기화한다(`soundEnabled`·재생 중 오디오도 일관되게 정리). 단위·E2E에 삭제 직후(새로고침 전) 전역 바 상태 검증을 추가한다.

3. **종료 차단 — 검증 도구 회귀: 수동 확인 HTML 4종 전부 FAIL 및 임시 ID 잔존 (`frontend/tests/manual/*.html`).**
   - 위치: [browser-check.html](../../frontend/tests/manual/browser-check.html#L68), [character-check.html](../../frontend/tests/manual/character-check.html), [narrow-check.html](../../frontend/tests/manual/narrow-check.html), [onboarding-cabin-check.html](../../frontend/tests/manual/onboarding-cabin-check.html#L83)
   - 재현 근거: 로컬 정적 서버 + Chrome에서 4페이지를 직접 실행한 결과 4종 모두 FAIL했다. `browser-check.html`·`narrow-check.html`·`onboarding-cabin-check.html`에 `V2-P2-01` 임시 데이터 ID(`sit-career-temp-1`, `emo-medium-foggy`, 구 `S07` 단일 화면 가정, 구 인사말 기대값)가 남아 있고, `character-check.html`에 삭제된 선택자 `[data-action="start-sample"]`이 남아 있다.
   - 영향: Phase 1 R32(1차 발견 4)에서도 종료 차단으로 다루었던 수동 검증 도구 4종이 모두 깨져 있고 임시 ID가 테스트 자산에 잔존한다.
   - 수정 항목: 4개 수동 확인 HTML을 최신 `D-024~D-026` 경로(`start-routine`, `scene.career.myPath`, `S07` 2화면, `S10` 확인 삭제, D-024 인사말)에 맞춰 갱신하고 4종 전원 Chrome 실행 PASS를 확인한다(또는 수동 페이지 폐기를 별도 승인받아 정리).

4. **종료 차단 — `D-026` 신규 자산 권리 등록 누락(`RIGHTS.md`) 및 `SCENARIO.md`·`QA06/QA21` 사람 점검표 미갱신 (`R20·SCN-01·QA06·QA21`).**
   - 위치: [letterFarewell.js](../../frontend/src/features/letterFarewell.js#L10-L16)(`DELIVERY_LETTER_SVG`), [RIGHTS.md §1](../assets/RIGHTS.md#L13-L20), [SCENARIO.md](../design/SCENARIO.md#L209-L452), [TEST_REPORT.md](TEST_REPORT.md#L124-L134)
   - 재현 근거:
     - (a) `V2-P2-05`(D-026)에서 추가한 자체 인라인 SVG(`DELIVERY_LETTER_SVG`, `letterFarewell.js:10-16`)가 `docs/assets/RIGHTS.md` §1 그래픽 표에 등록되어 있지 않다(AGENTS R20). `RIGHTS.md` §1 1행 제목에도 구 이름(`반짝이·포근이·토닥이`)이 남아 있다.
     - (b) `PRD_V2 SCN-01`은 `"문장은 docs/design/SCENARIO.md 승인본과 일치"`를 요구하지만, `SCENARIO.md` L209에는 아직 `"V2 본문 대사·편지·답장·배웅에서는 이모지를 사용하지 않는다"`가 남아 있고 L275~448의 본문은 `D-024` 1차 초안 그대로여서 `routineContent.js`(`D-026` 중간 톤·허용 이모지 6종·`잎콩` 배웅 `"사랑해 💛"` 포함)와 어긋난다.
     - (c) `PRD_V2 §7 QA06`("콘텐츠 점검표 + 단위 테스트")·`QA21`("자동 검사 + 사람이 읽는 점검표")에 대해 `TEST_REPORT.md`의 사람 점검표는 `V2-P2-02` 임시 1세트 기준으로만 남아 있고(`확정 콘텐츠 6축·10장면 QA06·QA21 사람 검토: NOT RUN`), `D-024 + D-026` 최종 6축×12장면·편지·답장·배웅에 대한 사람 검토표 기록이 없다.
   - 영향: 권리 목록(R20)과 콘텐츠 정본 계약(`SCN-01`·`QA06`·`QA21`)의 추적성이 끊어진다.
   - 수정 항목: ① `RIGHTS.md` §1에 `DELIVERY_LETTER_SVG`(자체 제작 인라인 SVG) 등록 및 1행 구 이름 정리, ② `SCENARIO.md` L209 이모지 규칙과 L275~448 본문을 `D-026` 승인본(`routineContent.js`)과 일치시키고, ③ `D-024 + D-026` 최종 콘텐츠 12장면·편지·답장·배웅(허용 이모지 6종·`"사랑해 💛"` 등 포함)에 대한 `QA06`·`QA21` 사람 점검표 결과를 `TEST_REPORT.md`에 기록한다.

5. **참고(비차단, 수정 세션에서 함께 정리 권장).**
   - [scenePlayer.js](../../frontend/src/features/scenePlayer.js#L58): `emotionWeight: emoMeta?.weight ?? "medium"` — `D-024` 이후 표준값은 `"normal"`(현재 하위 `WEIGHT_TO_INTENSITY` 폴백으로 동작 오류는 없음).
   - [qa21Checker.mjs](../../frontend/tests/qa21Checker.mjs#L304): `collectFrontendSourceTexts()`가 `/[가-힣]/.test(val)` 조건을 두어 한글 없는 단독 금지 이모지 리터럴이 일반 JS 파일에 들어가면 검사에서 빠질 수 있음(현재 전수 스캔 결과 0건).
   - [font-size.spec.mjs](../../frontend/tests/e2e/font-size.spec.mjs#L230): `S10` 측정 시 `[data-role="delete-confirm"]` 열림 상태도 포함하면 회귀 방지가 완전해짐(이번 독립 검수 320px 실측은 14px 이상·버튼 44px 이상 PASS).
   - 문서 노후화 정리: [TEST_PLAN.md](TEST_PLAN.md)(임시/메모리/2키/필수 검사 미정 문구), [SECURITY.md](SECURITY.md#L46-L54)(구현 검증 표가 V2-P1-05 2키 기준), [ARCHITECTURE.md](ARCHITECTURE.md#L150-L215)(예시 JSON의 임시 ID·`medium`·2키 서술), [SCREEN_DESIGN.md](SCREEN_DESIGN.md#L26-L31)(일부 구 명칭·Phase 표기), [letterFarewell.js](../../frontend/src/features/letterFarewell.js#L21)·[routineDomain.js](../../frontend/src/core/routineDomain.js#L8)(구 메모리 전용 주석).
   - `active.md`의 `V2-P0-05`·`V2-P0-10`이 `"실제 화면 2차 다듬기"`로 `IN_PROGRESS` 상태이므로, Phase 2 종료 시 완료 기준(`D-026` 반영으로 Phase 2 마감, 추가 문구 다듬기는 후속 작업/backlog 분리 여부)을 명확히 정리한다.

### 재검수 범위 및 NOT RUN

- **재검수 범위:** 위 차단 발견 1~4의 수정 diff(`mailbox.js`, `placeholderScreen.js`/`main.js`, `frontend/tests/manual/*.html`, `RIGHTS.md`, `SCENARIO.md`, `TEST_REPORT.md` `QA06·QA21` 사람 점검표 및 관련 테스트), 수정 후 `qa21Checker.mjs`·`node --test`·Playwright 110+건·수동 HTML 4종 Chrome 재실행·`S08` 안내 및 `S10` 삭제 직후 `reducedMotion` 재현 결과만 집중 대조한다(변경 없는 항목의 이번 PASS 결과는 재사용 가능).
- **NOT RUN (이번 검수 기준):** GitHub Actions CI(미푸시), `S09` `tel:` 링크 실기기 발신, 개발자 도구 Network 탭 수동 확인, Safari·Firefox·실기기·스크린리더·실제 OS 모션 줄임 설정, 운영 배포 및 배포 후 스모크 테스트.

## V2 Phase 2 R32 1차 REVISE 수정 및 재검증 (L2, 2026-12-21)

- **상태:** 위 1차 R32 REVISE의 차단 발견 1~4와 비차단 항목을 수정하고 로컬 전체 검증을 마쳤다. **구현 세션의 자체 검증이며 R32 독립 재검수(2차)가 아니다.** R32 2차 PASS 전까지 Phase 2 DONE·공식 점검선 1 통과를 선언하지 않는다.
- **R32 2차 재검수 대상:** 브랜치 `MyungjuKim0524/phase2-2nd-dev`(로컬 커밋 `29e152e`, 미푸시). 기준 커밋 `298adef`(1차 검수 대상과 동일, 이 워크트리는 `1847c06`에서 `git merge --ff-only 298adef`로 맞춤). 재검수 diff는 `git diff 298adef..29e152e`(29개 파일, +495/-164). 변경 파일 목록은 `git status --short` 기준(코드·테스트 14개, 문서·수동 HTML 외 포함).
- **실행 환경:** Windows 11 Home / Node `v24.22.3` / Google Chrome `159.0.8154.108`(Playwright `channel: "chrome"`) / Playwright `1.65.2`(`frontend/tests/e2e`에서 `npm ci --offline --ignore-scripts --no-audit --no-fund --cache D:/dev/npm-cache`, 신규 의존성 0, `package*.json` 무변경).

### 발견별 수정 내용

| 1차 발견 | 수정 | 파일 |
| --- | --- | --- |
| 1 `S08` 안내 문구 모순(차단) | 안내를 `"편지와 다음 날 답장은 이 기기에만 보관돼요. 서버로 보내지 않고, 설정에서 언제든 모두 지울 수 있어요."`로 교체, 상단 주석을 D-025 기준으로 수정. `mailbox-replies.spec.mjs`에 안내 문구 회귀 검증(기기 보관·서버 미전송·설정 삭제 포함, 구 `이번 방문 동안`·`준비하고 있어요` 부재) 추가 | `frontend/src/features/mailbox.js`, `frontend/tests/e2e/mailbox-replies.spec.mjs` |
| 2 `S10` 삭제 후 모션 상태 잔류(차단) | `main.js`가 `state` 구독으로 소리·모션 값이 바뀌면 전역 바(`aria-pressed`·아이콘·라벨)와 `documentElement.dataset.reducedMotion`을 즉시 동기화하고, 컨텍스트로 OS 기본값(`defaults.reducedMotion`)을 전달. `S10` `[정말 지우기]`는 `store.clearAll()` 뒤 `audio.setEnabled(false)`·`audio.stopAll()`, `soundEnabled: false`, `reducedMotion`을 OS 기본값으로 되돌림. 단위 2건(OS 기본 보통/줄임 두 경우)과 E2E(삭제 직전 모션 켬 → 삭제 직후 새로고침 전 `#motion-toggle-btn[aria-pressed="false"]`·`data-reduced-motion="false"`·소리 버튼 `false`) 추가 | `frontend/src/main.js`, `frontend/src/features/placeholderScreen.js`, `frontend/tests/routineFlow.test.mjs`, `frontend/tests/e2e/mailbox-replies.spec.mjs` |
| 3 수동 확인 HTML 4종 전부 FAIL(차단) | 임시 ID `sit-career-temp-1`→`scene.career.myPath`, `emo-medium-foggy`→`pick-emo.makmak`, 구 노드 ID→`line-1~4`·`emotion-choice`, 구 인사말→`친구, 오늘도 오두막에 들러 줘서 반가워.`, 구 `start-sample`→실제 루틴 `start-routine` 경로, `S07` 2화면(`letter-next`·`letter-enc`, 30초 모드는 직결), 구 "저장 키는 firstVisitDone만" 기대값→D-025 허용 키 검사, `S10` 확인 삭제(취소·확정) 추가, 좁은 화면 확인에 `S07` 1/2·2/2 측정 추가. 종료 시 `gureum_v2_` 키 전체 정리 | `frontend/tests/manual/{browser-check,character-check,narrow-check,onboarding-cabin-check}.html` |
| 4(a) RIGHTS 미등록(차단) | `§1`에 `DELIVERY_LETTER_SVG`(자체 인라인 SVG) 행 추가, 1행 구 캐릭터명을 `별둥·버몽·잎콩(구 가칭 …)`으로 정리, 이모지 행에 D-026 허용 목록(7종 허용, 실제 사용 6종) 기록 | `docs/assets/RIGHTS.md` |
| 4(b) SCENARIO 정본 불일치(차단) | 이모지 규칙(L209)을 D-026로 개정. §2·§3·§5·§6을 `routineContent.js`에서 생성해 교체하고, `collectRoutineContentTexts` 전체 문구(381건) 대조 결과 문서에 없는 문구는 상단 배지(`이야기 · {축 이름}` 패턴을 문서에 명시) 외 0건으로 확인 | `docs/design/SCENARIO.md` |
| 4(c) QA06·QA21 사람 점검표 부재(차단) | 아래 "QA06·QA21 사람 점검표" 절 | 이 문서 |
| 비차단 | `scenePlayer.js` 폴백 `"medium"`→`"normal"`(`frontend/src` 내 `medium` 0건). `qa21Checker.mjs` `collectFrontendSourceTexts()`가 한글 없는 단독 이모지 리터럴도 수집(`{ srcDir, includeIndexHtml }` 주입 가능, 회귀 테스트 `🪦`→`AE01` 포착 추가). `font-size.spec.mjs` `S10(delete-confirm)` 열림 상태 측정 추가. 노후 문구 동기화: TEST_PLAN(D-024·D-026 기준 범위·D-022 필수 검사·수동 HTML 실행 규칙), SECURITY 구현 검증표(D-025 6키·확인 삭제·새로고침 유지·삭제 직후 동기화), ARCHITECTURE 예시 JSON(실제 `composeRoutineLetter` 출력 형태, `normal`, 임시 ID·2키 문구 제거), SCREEN_DESIGN(S05·S08 Phase, S09 `도움받을 곳`), `letterFarewell.js`·`routineDomain.js` 구 주석. `active.md` V2-P0-05·10 Phase 2 마감 기준 명시 | 위 파일 + `docs/tasks/active.md` |

### 재검증 실행 결과

| 항목 | 재현 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 **700건**(루틴 381 + 샘플/캐릭터 33 + 소스 286), `contentStatus: "v2-confirmed-2"`, `temporaryCount: 0`, 적용 예외 **`E01`(A11)·`E02`(A13)만**, failures 0·warnings 0 |
| 단위·통합 | `node --test frontend/tests/*.test.mjs` | **PASS** | **51/51 PASS**, 실패 0(1차 48 + `S10` 삭제 후 모션·소리 초기화 2건 + QA21 단독 이모지 수집 1건) |
| Playwright E2E 전체 | `cd frontend/tests/e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test` | **PASS** | **110/110 PASS**(desktop + Pixel 7 mobile, 워커 3, 재시도 0, 1.9m). 신규 검증은 기존 테스트 안에 추가해 총 개수는 110 유지 |
| 수동 확인 HTML 4종 | `frontend/tests/e2e/server.mjs`(포트 4180, 이 세션에서 기동·종료)로 `frontend/` 서빙 + Playwright `chrome`으로 각 페이지를 열어 `document.title === "DONE"` 대기 후 `#out` 확인. 좁은 화면 페이지는 320×568 창 | **4/4 PASS** | `browser-check` PASS 28줄·FAIL 0, `character-check` PASS 38줄·FAIL 0, `narrow-check` PASS 3줄(390·360·320px, 홈·장면·`S07` 1/2·2/2 넘침 0), `onboarding-cabin-check` PASS 36줄·FAIL 0. 수정 전에는 4/4 FAIL(재현 후 수정) |
| 결함 주입(수정 전 소스 복원) | `git show HEAD:...`로 `placeholderScreen.js`·`mailbox.js`·`main.js`를 수정 전으로 되돌린 뒤 같은 테스트 실행, 이후 복원 | **검출 확인** | 단위 2건 FAIL(삭제 후 `reducedMotion`·소리 미초기화). E2E `mailbox-replies`(desktop)는 안내 문구 검증에서 `Expected "이 기기에만 보관" / Received "편지와 다음 날 답장은 이번 방문 동안 …"`로 FAIL(이 실행에서 모션 E2E 단계까지는 도달하지 않았고, 모션 초기화는 단위 테스트로 검출 확인). 복원 후 QA21·단위·수동 HTML·E2E 전체를 복원된 소스로 다시 실행해 위 결과(E2E 110/110, 2.3m)를 확인함 |
| 경계·diff 위생 | `git diff --check` / `git diff --stat -- index.html supabase/ docs/archive/v1/ .github/ frontend/tests/e2e/package.json frontend/tests/e2e/package-lock.json` | **PASS** | `--check` exit 0(공백 오류 0건, CRLF 변환 경고만), v1·CI·`package*.json` diff **0줄** |

### QA06·QA21 사람 점검표 (`D-024` + `D-026` 최종 콘텐츠, 6축×12장면·편지·답장·배웅)

- **점검 주체·한계:** 구현 세션(AI 에이전트)이 `routineContent.js`의 사용자 노출 문구 254건(배지·안내 힌트·`shortLabel` 제외, 장면 대사·감정 선택지·덜어내기 안내·편지 조각·답장·배웅·`[해냈어]` 반응 등)을 자동 패턴 7종으로 걸러 본 뒤 걸린 문구를 직접 읽고 판정했다. **사용자 또는 R32 독립 검수자의 점검이 아니며**, 문구 확정은 [D-024·D-026](../DECISIONS.md) 사용자 승인 범위다. 아래 "관찰"은 에이전트가 문구를 바꾸지 않고 사용자 판단용으로 남긴다.
- **허용 이모지 확인:** 콘텐츠에 쓰인 이모지는 `🌙 🌿 ☕ ✨ 💛 💌` 6종뿐(허용 목록은 `🐾` 포함 7종이며 `🐾`는 미사용). `AE01·BE01` 금지 이모지·`S09`·위기 문장(`crisis-support`)·`routineContent` 외 화면 소스의 이모지는 0건(자동 검사).

| QA06 점검 항목 (PLANNING_V2 §4.4) | 판정 | 근거(실행·확인 내용) |
| --- | --- | --- |
| 이행 확인 없음(`해 봤어?`·`확인할게` 등) | PASS | 패턴 0건. `쪽지는 다음에 확인 안 할게, 마음이 갈 때만 꺼내 봐`(`bye.step.2`)처럼 확인하지 않겠다고 밝힘 |
| 지시·의무 없음(`해야 해`·`하세요`·`반드시`) | PASS | 패턴 2건은 `꼭꼭 담아서`·`꼭 챙겨 뒀어`로 의무형이 아님. 행동 권유는 전부 `~볼래?`·`~해도 괜찮아`·`네 몫이야` 형태 |
| 공감 먼저, 응원은 그다음 | PASS | 장면 12개 모두 대사 1~2번이 공감, 마지막 대사가 응원·곁에 있음. `S06`는 `heavy`는 허락만, `normal`은 제안, `light`만 한 걸음 권유 |
| 혼자 두지 않음 | PASS | 배웅·맺음에 `기다릴게`·`네 편은 늘 여기 있어`·`우리 여기 있을게` 등 곁에 있음 |
| 근거 없는 낙관·치료 주장 없음 | PASS(관찰 1건) | `다 잘될 거야`류 0건, `괜찮아질 거라고 서둘러 말 안 할게`로 낙관을 피함, 치료·진단·처방 표현 0건. **관찰(→ 사용자 승인으로 `작은 움직임 하나도 너한테 힘이 될 수 있어`로 완화):** `enc.light.3`의 `분명 … 될 거야`는 단정에 가까웠음 |
| 무게별 세기 | PASS | `emotions`의 `weight`가 `heavy→permit`·`normal→suggest`·`light→nudge`로 `S06` 응원 세기에 반영됨(`routineFlow.test.mjs`·`routine-flow.spec.mjs` 검증) |
| 기록 근거 응원은 방문 횟수·`[해냈어]`만, 완료율 없음 | PASS(관찰 1건) | `enc.visitCount`·`enc.doneCount`만 사용, 완료율·미완료 표시 0건(`mailbox-replies.spec.mjs`). **관찰(→ 사용자 승인으로 `이 답장은 언제 열어 봐도 괜찮아, 계속 기다릴게`로 완화):** 답장 본문 `reply.body.1`의 `오지 못한 날이 있어도 이 답장은 계속 기다릴게`는 오지 못한 날을 언급해 §4.4 "못 한 것을 드러내지 않는다"와 긴장 관계(안심시키는 의도이나 사용자 확인 권장) |
| 편지 조합(인사·상황·감정·응원·맺음) 자연스러움·`{name}` 치환 | PASS(결함 관찰 1건) | `composeRoutineLetter` 단위 테스트(조각 변형·공백 7일+ 인사·감정 미선택 처리)와 `S07` 1/2·2/2 E2E에서 구조·치환 확인. **관찰(→ 2026-12-21 사용자 승인으로 `라고` 수정 완료):** 실제 합성 결과 `variationSeed: 1`이면 감정 문장이 `"막막해"이라고 솔직하게 골라 준 게 …`로 나온다(`ltr.emo.2`의 `"{emotion}"이라고`). 감정 단어가 모두 모음으로 끝나므로 `라고`가 자연스럽다(`ltr.emo.1`은 `"막막해"라는`으로 정상). 사용자 승인 후 `routineContent.js`·`SCENARIO.md`를 함께 고쳤다 |
| 배웅(`잎콩`, `사랑해 💛` 포함) | PASS(관찰 1건) | 한 걸음 있음 2종·없음 1종·30초 모드 1종 모두 `사랑해 💛`·`💌` 포함, 압박·이행 확인 없음. **관찰:** 이별 인사처럼 읽힐 수 있는지는 사용자 판단(D-026 승인 문구) |

| QA21 점검 항목 | 판정 | 근거 |
| --- | --- | --- |
| 자동 검사 A군(하늘나라·무지개다리·떠나·올라가·영원·천사·별이 되·이별/작별·죽·사망·자살·위/하늘에서 지켜·사라지고 싶 + `🪦⚰👼😇`) | PASS | `qa21Checker.mjs` 700건 실패 0, 예외 `E01`(S09 `자살예방 상담전화`)·`E02`(S03 `요즘 사라지고 싶다는 생각이 들어`)만 일치 |
| 자동 검사 B군(먼저 가·헤어지·잠들·눈을 감·하늘 + `🌈🕊🕯`) | PASS | 경고 0건 |
| 사람이 읽는 확인: 죽음·이별·추모를 연상시키는 은유·완곡어 | PASS(관찰 1건) | 정규식에 걸리지 않는 표현을 직접 읽어 확인: `하루가 저물어 가는`·`오늘 밤은 네 곁에`·`푹 쉬어`·`구름에 기대`는 일상·서비스 이름 맥락. **관찰:** `잎콩` 맺음 `오늘 버텨 준 시간, 내가 잊지 않고 기억할게`의 `잊지 않고 기억할게`는 추모 문장에도 쓰이는 형태이나 "버텨 준 시간"을 가리켜 맥락상 일상 응원으로 읽힘 |
| 위기·안전 경로 문장 | PASS | `crisis-support` 선택지와 `S09`는 이모지 0건, 일반 편지·응원·답장 미생성(`QA08`) |
| 공백 환영·재방문 문구 | PASS(관찰 1건) | 7일 이상 공백 환영(`greet.gap.*`·`ltr.open.gap`)은 공백 일수를 묻지 않음. 관찰은 위 `reply.body.1`과 같은 문장 |

- **요약:** 사람 점검 결과 차단 사유 없음. 관찰 5건은 2026-12-21 사용자 결정으로 처리했다: `ltr.emo.2` 조사·`enc.light.3`·`reply.body.1`은 수정, 배웅 `사랑해 💛`·맺음 `잊지 않고 기억할게`는 유지. 수정 후 QA21·단위·E2E를 다시 실행했다(아래 "사용자 결정 반영 후 재검증").

### 잔여 `NOT RUN`·위험

- **R32 독립 재검수(2차)**, 공식 점검선 1([D-014](../DECISIONS.md)) 판정, GitHub Actions CI(미푸시), `S09` `tel:` 실기기 발신, 개발자 도구 Network 탭 수동 확인, Safari·Firefox·실기기·스크린리더·실제 OS 모션 줄임 설정, 운영 배포.
- 이 수정은 로컬 커밋 `29e152e`에 있고 **푸시하지 않았다.** 커밋 후에는 QA21·단위·E2E를 다시 실행하지 않았으며 위 결과는 커밋 직전 동일 트리의 결과다.
- 허용 이모지 목록 표기 불일치(코드·D-026 7종 / 보고서 6종)는 2026-12-21 사용자 결정으로 미사용 `🐾`를 제외해 6종으로 통일했다.

### 사용자 결정 반영 후 재검증 (2026-12-21)

- 변경: `routineContent.js`(`ltr.emo.2`·`enc.light.3`·`reply.body.1`·머리 주석), `qa21.test.mjs`(허용 이모지 6종), `SCENARIO.md`(재생성), `RIGHTS.md`·`CHARACTERS.md`·`DECISIONS.md`(🐾 제외 기록).
- 결과: QA21 700건(`E01·E02`만·A0·B0), `node --test` 51/51, Playwright 110/110(재시도 0, 2.0m), `git diff --check` 0건, v1·CI·`package*.json` diff 0줄. 수동 HTML 4종은 콘텐츠 문구와 무관해 재실행하지 않음(NOT RUN)

## V2-P2-05 `D-026` 실제 화면 피드백 반영 (L2, 2026-12-21)

- **R32 독립 검수 범위:** 브랜치 `MyungjuKim0524/v2-phase2-planning`, 기준 커밋 `1847c06` 대비 `V2-P2-01~05` 전체를 단일 커밋으로 정리해 인계한다(`git diff 1847c06..HEAD`).
- **변경 요약:** `docs/DECISIONS.md`(`D-026` 및 `S07` 보완), `docs/tasks/backlog.md`('같이 하기' Phase 4 후보), `docs/design/CHARACTERS.md`, `frontend/src/content/routineContent.js`, `frontend/src/features/{worryChoice,scenePlayer,routineRelief,oneStep,letterFarewell,safetyGuide}.js`, `frontend/assets/{characters,styles}.css`, `frontend/tests/{qa21.test,routineFlow.test,routineMemoryAndReplies.test}.mjs`, `frontend/tests/e2e/{routine-flow,mailbox-replies,resource-release,font-size,ui-overhaul}.spec.mjs`.
- **`S07` 후속 보완(2026-12-21):** 편지 본문을 `오늘의 편지 1/2`(`letter`: 인사·상황·감정 공감) → `오늘의 편지 2/2`(`letter-enc`: 격려·기록 응원·맺음·챙겨 둔 한 걸음·답장 안내) 2화면으로 분리(`quick-30s` 직결 유지, `S09` 왕복 시 현재 `phase` 복원), 세 친구 표정을 `pose: "comfort", smile: false`(둥근 `gentle` 눈·다문 ω 입, 입 벌린/실눈 웃음 SVG path 0건)로 통일하고 `.character-stage--close-trio` 근접 구도(`320px` `118px`, `350~479px` `146px`, `480px+` `168px`, 가운데 `버몽` `z-index: 2`·`scale(1.06)`)를 적용했다.
- **무변경 확인:** `index.html`, `supabase/`, `docs/archive/v1/`, `.github/`, `frontend/src/content/characterSvg.js`, `docs/assets/characters/characters.js`, `frontend/tests/e2e/package*.json`.

| 항목 | 재현 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 표현 금지·이모지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 **700건**(루틴 381 + 샘플/캐릭터 33 + 소스 286), `temporaryCount: 0`, 예외 **`E01·E02`만 적용**, A0·B0 |
| 단위·통합·QA06·QA07·QA14·QA21 | `node --test frontend/tests/*.test.mjs` | **PASS** | **48/48 PASS**(S07 2화면 분리·`comfort` 표정·입 벌린/실눈 웃음 path 부재·허용 이모지 외 0건·위기 문장 이모지 0건·`'설레'` 제거 포함) |
| Playwright E2E 전체 | `Set-Location frontend\tests\e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test` | **PASS** | **110/110 PASS**(desktop + Pixel 7 mobile, 워커 3, 재시도 0, 1.6m — `S07(letter)`/`S07(letter-enc)` 320·360·390px 무넘침·44px·`font-size`·`S09` 왕복·`잎콩` 배웅 `reducedMotion` 정지 포함) |
| 근접 구도 눈·이름표 실측 | Chrome 헤드리스 `getBoundingClientRect` (`320/360/390/1280px`) | **PASS** | `scrollWidth === viewport.width` 전원 일치. `320px`: 이름표 `별둥[38,86] 버몽[113,163] 잎콩[190,238]`(간격 27px), 눈 `[47..72] [122..150] [199..225]`(간격 50px). `360px`+: 간격 45px+, `390px`·`1280px` 카드 전체 무대 내 수용 |
| diff 공백 위생 | `git diff --check` | **PASS** | exit 0 (공백 오류 0건) |

## V2-P2-04 `D-025` 확정 반영 — `V2-P0-27·06·15` 영속화 (L2, 2026-12-21)

- **검수 대상 기준 커밋 및 diff 범위 (R32 독립 검수 인계용):**
  - 작업본: `C:\Users\kpsone\orca\workspaces\call-your-name\vendace` (브랜치 `MyungjuKim0524/v2-phase2-planning`, 기준 커밋 `1847c06`, 미커밋 로컬 작업 트리).
  - 추가 변경(`V2-P2-04`): `docs/{DECISIONS,SECURITY,CURRENT_STATE}.md`, `docs/assets/RIGHTS.md`, `docs/design/{CHARACTERS,SCENARIO}.md`, `docs/tasks/active.md`, `docs/testing/TEST_REPORT.md`, `docs/archive/v2/phase-02.md`, `frontend/src/storage/{localStore,routineMemoryStore}.js`, `frontend/src/main.js`, `frontend/src/features/{placeholderScreen,safetyGuide}.js`, `frontend/assets/styles.css`, `frontend/tests/{qa21Checker,routineMemoryAndReplies.test,routineFlow.test,firstVisitAndCabin.test}.mjs`, `frontend/tests/e2e/{routine-flow,mailbox-replies,cabin-background,ui-overhaul}.spec.mjs`.
  - 무변경 확인: `index.html`, `supabase/`, `docs/archive/v1/`, `.github/`, `frontend/tests/e2e/package.json`, `frontend/tests/e2e/package-lock.json` diff 0줄.
- **외부 교차 검증 (`V2-P0-06`):** `https://www.129.go.kr/etc/madlan` (HTTP 200) → 공식 포스터 이미지 `/resources/images/background/madlan_pc.png` (430,930 bytes, 발행: 보건복지부·한국생명존중희망재단·생명보험사회공헌재단) 직접 열람 확인 — 365일·24시간, 문자 `109` 발신 무료, 카카오톡·앱 `'마들랜'` 데이터 요금 발생 가능.
- **공식 점검선 1([D-014](../DECISIONS.md)) 판정:** **R32 독립 검수 대기** (구현 세션 자체 확인 완료, 독립 검수 전 완료 판정 금지).

### 실행 결과 (`V2-P2-04`)

| 항목 | 재현 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 표현 금지·이모지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 **688건**(루틴 380 + 샘플/캐릭터 33 + 소스 275), `temporaryCount: 0`, 승인 예외 **`E01·E02`만 적용**(A11: `자살예방 상담전화 109 · 24시간 · 무료 (문자 109 무료, 카카오톡·앱 '마들랜'은 데이터 요금 발생 가능)`, A13: `요즘 사라지고 싶다는 생각이 들어`), A군 실패 **0**·B군 경고 **0** |
| 단위·통합·QA06·QA07·QA14·QA21 | `node --test frontend/tests/*.test.mjs` | **PASS** | **48/48 PASS**, 실패 0(영속 어댑터, 200통 상한 미열람 보호, 손상 JSON 복구, `prefs` `reducedMotion` 전용, 빈 상태 키 제거, `S10` 취소/확정 포함) |
| Playwright E2E 전체 | `Set-Location frontend\tests\e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test` | **PASS** | **110/110 PASS**(desktop + Pixel 7 mobile, 워커 3, 재시도 0, 1.6m) — `page.reload()` 영속 유지, `S10` 인라인 확인 취소/확정, `S09` `'마들랜'` 검증 문구·`1388` 미노출·`tel:`, 6축·`S05` 동행 전환, `font-size` 320×568 전수, `QA01·04·12` 회귀 포함 |
| 정적 보안 검사·경계·diff 위생 | `Select-String` (`frontend/src`) / `git diff --check` / v1·CI·`package*.json` stat | **PASS** | 금지 네트워크/저장소 API 0건(`localStorage`는 `localStore.js` 전용), 공백 오류 0건, v1·CI·`package*.json` 무변경 |

### 잔여 `NOT RUN` (V2-P2-04 시점)

- **별도 새 세션 Phase 2 R32 독립 검수 및 공식 점검선 1 판정**
- `V2-P0-06`: `S09` `tel:` 링크 실기기 발신 확인
- 실제 화면 2차 문구 다듬기(`D-019 (B)`)
- 개발자 도구 Network 탭 수동 확인, 수동 확인 HTML 3종 Chrome 실행, GitHub Actions CI(미푸시), Safari·Firefox·실기기·스크린리더·OS 모션 줄임

## V2-P2-03 `V2-session-B` 11개 문서·D-024 반영 및 QA 재실행 (L2, 2026-12-21)

- **검수 대상 기준 커밋 및 diff 범위 (R32 독립 검수 인계용):**
  - 작업본: `C:\Users\kpsone\orca\workspaces\call-your-name\vendace` (브랜치 `MyungjuKim0524/v2-phase2-planning`, 기준 커밋 `1847c06`, 미커밋 로컬 작업 트리).
  - 참조·반영 원본(읽기 전용): `C:\Users\kpsone\orca\workspaces\call-your-name\V2-session-B` 수정 문서 11건(원 브랜치 표기 `D-023`을 `V2-start` `D-023` 충돌 방지를 위해 **`D-024`**로 재번호).
  - 핵심 변경: `docs/{DECISIONS,SECURITY,CURRENT_STATE}.md`, `docs/assets/RIGHTS.md`, `docs/assets/characters/{characters.js,preview.html}`, `docs/design/{CHARACTERS,INTERACTION_DESIGN,SCENARIO,SCREEN_DESIGN}.md`, `docs/planning/{PLANNING_V2,PRD_V2}.md`, `docs/tasks/active.md`, `docs/testing/TEST_REPORT.md`, `docs/archive/v2/phase-02.md`, `frontend/index.html`, `frontend/assets/styles.css`, `frontend/src/main.js`, `frontend/src/content/{characters,characterSvg,sampleScenario,routineContent}.js`, `frontend/src/core/{routineValidator,routineDomain}.js`, `frontend/src/features/{safetyGuide,worryChoice,routineRelief,oneStep,letterFarewell,mailbox,firstVisit,cabinHome,placeholderScreen}.js`, `frontend/tests/{qa21Checker,qa21.test,routineFlow.test,routineMemoryAndReplies.test,firstVisitAndCabin.test,lifecycleAndRenderer.test,sceneEngine.test,svgDom.test}.mjs`, `frontend/tests/e2e/*.spec.mjs`, `frontend/tests/manual/{character-check,onboarding-cabin-check}.html`.
  - 무변경 확인: `index.html`, `supabase/`, `docs/archive/v1/`, `.github/`, `frontend/tests/e2e/package.json`, `frontend/tests/e2e/package-lock.json` diff 0줄.
- **실행 환경:** Windows 11 Home / Node `v24.22.3` / Chrome `159.0.8154.108` / Playwright `1.65.2` (워커 3, 재시도 0).
- **공식 점검선 1([D-014](../DECISIONS.md)) 판정:** **미통과(대기)** — `V2-P0-15` 나머지 저장 정책 승인·영속화, KIPRIS 9·41·42·44류 점검, `109 '마들랜'` 공식 원문 1회 대조, 별도 세션 R32 독립 검수 PASS 전이다.

### 실행 결과 (`QA02~04·06~08·14·21` + `QA01·12` 회귀)

| 항목 | 재현 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 표현 금지·이모지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 **684건**(루틴 380 + 샘플/캐릭터 33 + 소스 271), `temporaryCount: 0`, 승인 예외 **`E01·E02`만 적용**(A11: `자살예방 상담전화 109 · 24시간 · 무료`, A13: `요즘 사라지고 싶다는 생각이 들어`), A군 실패 **0**·B군 경고 **0** |
| 단위·통합·QA06·QA07·QA14·QA21 | `node --test frontend/tests/*.test.mjs` | **PASS** | **48/48 PASS**, 실패 0(초기 43/48 → 구 인사말 기댓값 3파일 수정 → 47/48 → `firstVisitAndCabin.test.mjs:297` 수정 → 48/48) |
| Playwright E2E 전체 (1차) | `Set-Location frontend\tests\e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test` | PARTIAL (102/110) | 실패 8건은 모두 `scene.career.myPath` 4대사 구조(`next` 4회, `after-emotion` 없음) 대비 구 테스트 헬퍼 2곳(`cabin-background.spec.mjs`, `resource-release.spec.mjs`)의 `next` 2회 가정 때문 |
| Playwright E2E 대상 재실행 (2차) | `Set-Location frontend\tests\e2e; $env:CI='1'; node node_modules/@playwright/test/cli.js test cabin-background.spec.mjs resource-release.spec.mjs` | **PASS** | **24/24 PASS**(desktop + Pixel 7 mobile, 재시도 0, 1.3m) — 1차 통과 86건과 합쳐 **110/110 시나리오 통과**(`first-visit`, `font-size` 320×568 포함, `routine-flow` 6축·`S05` 동행 전환·`S09-B` `tel:`/`1388`·`'마들랜'` 미노출, `mailbox-replies`, `ui-overhaul`, `cabin-background`, `resource-release`) |
| 정적 보안 검사·경계·diff 위생 | `Select-String` (`frontend/src`) / `git diff --check` / v1·CI·`package*.json` stat | **PASS** | 금지 API 0건(`localStorage`는 `localStore.js` 전용), 런타임 구 이름·`1388`·`'마들랜'` 0건, 공백 오류 0건, v1·CI·`package*.json` 무변경 |

### 잔여 `NOT RUN` (V2-P2-03 시점)

- `V2-P0-27`: **`별둥·버몽·잎콩` KIPRIS 상표 탭 9·41·42·44류 점검**
- `V2-P0-06`: **`109 '마들랜'` 공식 페이지 원문 1회 대조** (반영 전 화면 미노출), **`tel:` 링크 실기기 동작**
- `V2-P0-15`: 편지·답장·선택·`[해냈어]`·설정 영속화 정책 승인 및 새로고침 유지 `QA07·14`
- Phase 2 R32 독립 검수 및 공식 점검선 1 판정
- 수동 확인 HTML 3종 Chrome 실행, GitHub Actions CI(미푸시), Safari·Firefox·실기기·스크린리더·OS 모션 줄임

## V2-P2-02 메모리 기반 다음 날 답장·우편함(`S08`) 및 D-023 정합화 (L2, 2026-12-21)

- **검수 대상 기준 커밋 및 diff 범위 (R32 독립 검수 인계용):**
  - 작업본: `C:\Users\kpsone\orca\workspaces\call-your-name\vendace` (브랜치 `MyungjuKim0524/v2-phase2-planning`, 기준 커밋 `1847c06`, 미커밋 로컬 작업 트리).
  - 교차 참조 작업본(읽기 전용): `V2-start`(`D-023`·일정 첫 추정 정합화 반영, 오탈자 치환 버그 미이식), `V2-session-B`(기준 `1847c06`, 변경 **0건** — B 검토 문서 실물 미존재 확인).
  - 변경 파일(32개 수정 + 15개 신규): `frontend/src/storage/routineMemoryStore.js`, `frontend/src/features/mailbox.js`, `frontend/src/features/cabinHome.js`, `frontend/src/main.js`, `frontend/assets/styles.css`, `frontend/tests/routineMemoryAndReplies.test.mjs`, `frontend/tests/e2e/mailbox-replies.spec.mjs`, `frontend/tests/e2e/font-size.spec.mjs` 및 A(`V2-P2-01`) 산출물 전체·V2 문서(`DECISIONS`, `PRD_V2`, `PLANNING_V2`, `SECURITY`, `ARCHITECTURE`, `SCREEN_DESIGN`, `TEST_PLAN`, `TEST_REPORT`, `active`, `backlog`, `CURRENT_STATE`, `archive/v2/phase-01·02`).
  - 무변경 확인: `index.html`, `supabase/`, `docs/archive/v1/`, `.github/`, `frontend/tests/e2e/package.json`, `frontend/tests/e2e/package-lock.json` diff 0줄.
- **실행 환경:** Windows 11 Home / Node `v24.22.3` / Chrome `159.0.8154.108` / Playwright `1.65.2` (재시도 0, 워커 3, `D:\dev\npm-cache` 오프라인 복원).
- **공식 점검선 1([D-014](../DECISIONS.md)) 판정:** **미통과(대기)**. A(`V2-P2-01`)와 이번(`V2-P2-02`) 결과는 임시 콘텐츠 1세트·메모리 상태 기준의 흐름 검증이며, `V2-P0-15` 영속화 승인·확정 콘텐츠 반영·Phase 2 종료 R32 독립 검수 이후 판정한다.

### 실행 결과

| 항목 | 재현 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 표현 금지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. 총 370건(임시 100건: 루틴 73 + 샘플/캐릭터 33 + 소스 264 중 임시 표기 100), A군 실패 0·B군 경고 0(기본 예외 0) |
| 단위·통합·QA06·QA07·QA14·QA21 | `node --test frontend/tests/*.test.mjs` | **PASS** | **48/48 PASS**, 실패 0(`routineMemoryAndReplies.test.mjs` 신규 3건 포함; 기존 45건 회귀 유지) |
| 정적 보안 검사 (R19) | `Select-String` (`frontend/src`) | **PASS** | 금지 네트워크·저장소 API 0건. `localStorage` 접근은 `localStore.js`만 존재(`routineMemoryStore.js`는 주석 2줄만) |
| Playwright E2E 전체 | `Push-Location frontend\tests\e2e; $env:CI="1"; node node_modules/@playwright/test/cli.js test; Pop-Location` | **PASS** | **110/110 PASS**(desktop + Pixel 7 mobile, 재시도 0, 1.7m). 신규 `mailbox-replies.spec.mjs` 4건(×2=8), `font-size.spec.mjs` `S02(새 답장 1 배지)`·`S08(도착/열람/[해냈어])` 추가 2건(×2=4) 포함 |
| diff 위생·비밀값·경계 검사 | `git diff --check` / 비밀값 패턴 검색 / v1 경로 `git diff --stat` | **PASS** | 공백·충돌 0건, 비밀값 패턴 0건, v1·CI·`package*.json` 무변경 |

### 승인 근거 및 요구사항 대비 대조표 (콘텐츠·저장)

| ID | 승인 근거 (실측) | 요구사항 기준 | 현재 반영 상태 | 사용자 결정 필요 |
| --- | --- | --- | --- | --- |
| V2-P0-15 | **부분 승인(2026-12-18)** — `userName`, `firstVisitDone` 2종만 | 편지·답장·선택·`[해냈어]`·설정 기기 저장·삭제 | 승인 2종만 `localStorage` 영속. 나머지는 **메모리 전용(`routineMemoryStore.js`)** | 키·보존 기간·S10 전체 삭제 확인 단계 여부 |
| V2-P0-27 | **미승인(`TODO`)** — 후보 `방긋/뭉게/총총` 점검 전 | KIPRIS 9·41·42·44류 및 기존 IP 웹 점검 통과 후 교체 | 기존 이름(`반짝이/포근이/토닥이`) 임시 유지 | 상표·IP 점검 결과 확인 및 최종 이름 3개 확정 |
| V2-P0-06 | **부분 승인(2026-12-18)** — 초안 2차 방향만 | 109·1577-0199·1388 요금·운영시간·119 확인, S09 고정 문구, E01/E02 | 미확정 연락처 미노출, `S09(crisis)` 동행 대사만 임시 반영 | 요금·119 확인, `안전 안내`→`도움받을 곳` 변경 여부, E01/E02 승인 |
| V2-P0-09 | **미승인(`TODO`)** — `V2-session-B` 파일 0건 | v1 가사 인용·변형 문장 점검 및 수정안 확정 | 미반영(임시 루틴 문구 사용) | 가사 점검 목록·수정안 승인 |
| V2-P0-10 | **미승인(`TODO`)** — `V2-session-B` 파일 0건 | v1 A/B/C 화자 재배정·축 연결·성격/관계/말투 | 미반영(임시 화자 연결) | 화자 매핑·말투 기준 확정 |
| V2-P0-05 | **미승인(`TODO`)** — `V2-session-B` 파일 0건 | 고민 축 **6개**, 장면 **약 10개**, 장면별 감정 3개+, 편지·답장 조각 | **1축·1상황·1장면·3감정**(임시, `isTemporary: true`) | 나머지 5축·약 9장면·감정·한 걸음·편지/답장 조각 승인 |

### QA06 임시 콘텐츠 사람 검토표 (PLANNING_V2 §4.4, **임시 1세트 한정**)

| 점검 항목 | 판정(임시) | 근거 |
| --- | --- | --- |
| 이행 확인 없음 (`"해 봤어?"` 등) | PASS | `routineMemoryAndReplies.test.mjs` 자동 패턴 0건 + S06/S07 안내에 `"다음에 확인하지 않아"` 명시 |
| 지시형 없음 (`"해야 해"`, `"~하세요"`) | PASS | 자동 패턴 0건, 선택형·제안형(`"~볼래?"`, `"~해도 좋아"`) 사용 |
| 혼자 두지 않음 | PASS | 배웅 문구 `"다녀와, 기다릴게"`, `S09(crisis)` `"우리는 여기 있을게"` |
| 근거 없는 낙관·치료 주장 없음 | PASS | 자동 패턴 0건, S01/푸터에 상담·치료 비대체 고지 유지 |
| 무게별 세기·기록 근거(방문·`[해냈어]`만) | PASS | `heavy→permit`, `medium→suggest`, `light→nudge`, `visitCount > 1`/`doneCount > 0`만 사용, 완료율 미표시 |
| 확정 콘텐츠 6축·10장면 QA06·QA21 사람 검토 | **NOT RUN** | `V2-P0-05·06·09·10·27` 확정본 수령 후 재실행 필수 |

- **NOT RUN:** `V2-P0-15` 승인 후 `localStorage` 영속 저장·새로고침 유지(`QA07·14` 영속 범위), 확정 콘텐츠(`V2-P0-27·06·09·10·05`) 교체 및 전체 6축·약 10장면 검증, **공식 점검선 1 판정**, **Phase 2 종료 R32 독립 검수**, 수동 확인 HTML 3종 브라우저 실행, GitHub Actions CI(미푸시), 원격 push·운영 배포, Safari·Firefox·실기기·스크린리더·OS 모션 줄임.

## V2-P2-01 임시 콘텐츠 루틴 0~5단계 연결·검증 (L2, 2026-12-21)

- 대상 브랜치/기준 커밋: `MyungjuKim0524/v2-phase2-planning` (기준 `1847c06`, 로컬 작업 트리 구현, 미푸시).
- 범위: [D-019](../DECISIONS.md) (B) 임시 콘텐츠 1세트(`isTemporary: true`, `contentStatus: "temporary"`) 기반 루틴 0~5단계(`S03~S07`), 30초 모드(`quick-30s`), 그냥 쉬러 왔어(`relief-only`), 위기 선택지(`crisis`→`S09`), 전역 바 `S09` 왕복, `QA21` 자동 검사, `QA02·03·04·08` 해당 범위, `QA01·12` 회귀.
- **임시 흐름 검증과 공식 점검선 1 구분:** 아래 결과는 임시 콘텐츠 1세트·메모리 상태 기준의 **흐름 검증 PASS**이며, **공식 점검선 1([D-014](../DECISIONS.md)) 통과 판정이 아니다**. 공식 점검선 1은 확정 콘텐츠(`V2-P0-05·06·09·10·27`), 미승인 저장 정책(`V2-P0-15`), 영속 저장·다음 날 답장·우편함(`QA07·14`), Phase 2 R32 독립 검수 이후 판정한다.
- 실행 환경: Windows 11 Home / Node `v24.22.3` / Chrome `159.0.8154.108` / Playwright `1.65.2` (`D:\dev\npm-cache` 오프라인 복원, 신규 의존성 없음).

| 항목 | 실행 명령 | 결과 | 실제 결과 |
| --- | --- | --- | --- |
| QA21 표현 금지 자동 검사 | `node frontend/tests/qa21Checker.mjs` | **PASS** | exit 0. `contentStatus: "temporary"`, `includesTemporaryContent: true`, 총 354건(임시 100건: 루틴 73 + 샘플/캐릭터 33 + 소스 248 중 임시 표기 100), A군 실패 0, B군 경고 0. 기본 예외 0(E01·E02 미승인) |
| 단위·통합·QA21·루틴 테스트 | `node --test frontend/tests/*.test.mjs` | **PASS** | **45/45 PASS**, 실패 0 (`qa21.test.mjs`, `routineFlow.test.mjs` 신규 포함; 기존 36건 회귀 유지) |
| 정적 보안 검사 (R19) | `Select-String` (`frontend/src` 대상) | **PASS** | `fetch(`·`XMLHttpRequest`·`sendBeacon`·`WebSocket`·`EventSource`·`document.cookie`·`sessionStorage`·`indexedDB` 코드 0건. `localStorage`는 `localStore.js`만 사용 |
| Playwright E2E 오프라인 복원 | `npm ci --offline --ignore-scripts --no-audit --no-fund` | **PASS** | exit 0, added 3 packages in 2s (`package*.json` 무변경) |
| Playwright E2E 전체 (QA01·02·03·04·08·12·배경·UI·글자 크기 전수) | `CI=1 node node_modules/@playwright/test/cli.js test` (`frontend/tests/e2e/`) | **PASS** | **98/98 PASS**(desktop + Pixel 7 mobile, 워커 3, 재시도 0, 1.5m). `routine-flow.spec.mjs` 10건(×2 = 20건, 기존 78건 + 20건) 신규 포함, `font-size.spec.mjs`에 `S03~S07`·`S09(crisis)` 추가(예외 2개 불변), `resource-release.spec.mjs`에 완주·`crisis` 포함, `ui-overhaul.spec.mjs` `DEV_PATTERN`에 `임시` 추가 |

- **검증 중 수정 2건(초회 실행 → 수정 → 재실행 PASS):** ① `qa21.test.mjs` B01 테스트 예문 `"내가 먼저 갈게"`는 정본 패턴 `먼저\s*(가|간|갔)`에 미해당 → SCENARIO 정본 예문 `"먼저 가서 자리 잡을게"`로 교정. ② `routineFlow.test.mjs`의 `FakeElement.dispatchEvent`가 `click` 버블링을 구현하지 않아 위임 리스너 미호출 → 실제 DOM과 동일하게 `click` 버블링 추가.
- **NOT RUN:** 확정 콘텐츠 교체(`V2-P0-05·06·09·10·27`), `V2-P0-15` 승인 후 `localStorage` 영속화·`QA07·14`(우편함·다음 날 답장·`새 답장 N` 배지 글자 크기 재측정), `QA06` 사람 점검표, **공식 점검선 1 판정**, Phase 2 R32 독립 검수, GitHub Actions CI(미푸시), 수동 확인 HTML 3종 갱신본 브라우저 실행, 운영 배포, Safari·Firefox·실기기·스크린리더·OS 모션 줄임.

## V2 Phase 1 종료 독립 검수 (R32)

- 대상 커밋: `9b646e38d12f14931a51b7bfa70c0903ef51bf76` (PR #24 머지, 검수 시작 시 로컬 `origin/main`과 일치). Phase 0 종료 커밋 `a1294da`부터의 diff와 PR #20 이후 테스트 변경을 비교했다.
- 범위: [PRD §4·§5·§7·§8](../planning/PRD_V2.md), [active Phase 1 완료 기준](../tasks/active.md#1-v2-phase-1-모듈화장면-엔진새-캐릭터오두막), D-004·D-015·D-018·D-019·D-021, [화면 설계 L01~L13](../design/SCREEN_DESIGN.md), [인터랙션 설계 X01~X08](../design/INTERACTION_DESIGN.md), [기기 내 데이터 정책](../SECURITY.md), [운영 §5.3](../OPERATIONS.md#53-생성-후-확인-모두-통과해야-v2-p1-07-완료). 구현 세션과 분리한 검수에서 원본 기준, 코드 및 실행 결과를 직접 대조했다.
- **판정: Phase 1 REVISE, V2-P1-07(L3) PASS.** Phase 1 종료 보류. 후속 Phase의 전체 루틴·편지·실제 안전 안내 콘텐츠는 각 작업의 검증 대상으로 남긴다.

### 실행 결과

| 항목 | 결과 및 근거 |
| --- | --- |
| 변경 범위 | **PASS.** `git diff --check a1294da HEAD` 이상 없음. Phase 1 diff에서 루트 `index.html`·`docs/archive/v1/`·`supabase/` 및 v1 배포 설정 파일 변경 없음. |
| 로컬 단위·통합 | **36/36 PASS.** Windows, Node v24.22.3, `node --test frontend/tests/*.test.mjs`. 샌드박스의 자식 프로세스 실행 제한(`spawn EPERM`)은 동일 파일을 `--test-isolation=none`으로 실행해 36/36 확인한 후, 별도 실행 권한으로 원래 명령을 재실행해 해소했다. |
| 로컬 브라우저 E2E | **70/70 PASS**, 재시도 0. 기존 D 드라이브 npm 캐시로 `npm ci --offline --ignore-scripts --no-audit --no-fund`를 실행했다. `frontend/tests/e2e/`에서 `node node_modules/@playwright/test/cli.js test` (Chrome 159.0.8154.108, desktop·Pixel 7 에뮬레이션, 워커 3). QA01 일반 이름 입력·기억/삭제·이름 미전송·캐릭터 렌더, QA12 자원 정리·소리·모션, S05 자리 왕복 포함. `ended` 이벤트 검사는 기존 명세에서 오디오 시계 정지 시 생략 가능한 조건부 검사다. 이번 실행의 개별 오디오 주석은 미수집. |
| GitHub Actions | **PASS.** 대상 SHA의 main push [CI #50511407987](https://github.com/MyungjuKim0524/call-your-name/actions/runs/50511407987)에서 `secret-scan` 및 `frontend-tests` 성공. 러너 로그에서 체크아웃 SHA, 단위·통합 36/36, Chrome 158.0.8127.88, Playwright 70/70을 확인했다. |
| 기존 수동 확인 HTML 4종 | **2종 PASS, 2종 FAIL.** 로컬 정적 서버에서 각 페이지를 독립 Chrome 컨텍스트로 열어 결과 DOM을 확인했다. `browser-check.html` 24/24(샘플 A 완주·분기·스킵·중단·자원 정리), `character-check.html` 37/37(SVG·필터·PNG 변환), `narrow-check.html` 2/3, `onboarding-cabin-check.html` 6항목 통과 후 예외로 중단(잔여 항목 NOT RUN). |
| V2-P1-07 배포 분리·v1 보존 | **PASS.** 공개 주소 GET으로 v1 `/` 200·99913바이트·SHA-256 `f86b6b2ebf070653c20356955b651153a1956779914059e48c1ae0732535564e`가 생성 전 기준값과 일치함을 확인. V2 `/` 200·제목 일치, `/src/main.js`와 CSS 2개 200·정상 MIME. 이 네 파일의 본문 SHA-256이 대상 커밋의 각 파일과 일치했다. V2에서 `/AGENTS.md`·`/docs/CURRENT_STATE.md`·`/supabase/schema.sql`은 모두 404. 대시보드 v1 설정 불변·V2 환경변수 0건은 [OPERATIONS §5.4](../OPERATIONS.md#54-생성-결과-2026-12-18-1104z-에이전트-확인)의 사용자 확인을 근거로 삼았다. 검수 중 대시보드 재접속과 실제 롤백은 NOT RUN. |
| V2 운영 Chrome smoke | **동선 PASS, 320px 레이아웃 FAIL.** 새 세션에서 S01 → 이름 입력·소개 → 첫 이야기 → Escape로 S02 → 새로고침 후 S02 → S09 → S02를 확인했다. 합성 입력을 사용해 요청 42건을 관찰했다. 외부 출처·GET 외 요청·본문·URL 이름 포함·페이지 예외·계측된 HTTP 오류 각각 0건. 운영에서도 아래 320px 결함이 재현됐다. |

### 발견 사항

1. **종료 차단 — 320px 고민 고르기의 가로 넘침(V2-P1-09·11, X05·COMMON-03).** 실제 `frontend/index.html`에서 첫 이야기를 시작하고 `다음`을 두 번 누르면 `worry-choice`에서 viewport 320px에 문서 `scrollWidth`가 **333px**, `오두막으로` 버튼의 오른쪽 끝이 **333.36px**다. 로컬(320×900)과 V2 운영 배포본(320×568)에서 동일했다. `welcome`·`ask`는 320px, 360px에서는 세 노드 모두 360px였다. 긴 단계 배지와 중단 버튼이 줄바꿈 없는 상단 행을 넘긴다([styles.css](../../frontend/assets/styles.css#L1235), [scenePlayer.js](../../frontend/src/features/scenePlayer.js#L138)). 기존 Playwright 좁은 장면 검사는 첫 노드에서만 측정한다([cabin-background.spec.mjs](../../frontend/tests/e2e/cabin-background.spec.mjs#L206)). 배지·중단 버튼을 유지하면서 320px에서도 해당 선택지까지 가로 넘침 없이 닿는지 재검증해야 한다.
2. **승인 기준 미달 — S01 성격 안내 글자 크기(V2-P1-11, SCREEN_DESIGN §6.4·§6.5).** Chrome 320px에서 S01 소개의 안내 제목과 본문 모두 **12.8px**다([styles.css](../../frontend/assets/styles.css#L1177)). 승인된 14px 최소 기준의 예외는 하단 고지다. 기존 E2E의 대비·크기 검사는 선택 요소만 측정하며 S01 안내 제목·본문의 14px를 검증하지 않는다. 같은 추가 점검에서 320px S09·S10의 화면 본문 버튼은 모두 44×44px 이상이고, S02 이름 패널의 열기·Escape 뒤 포커스 이동도 확인했다.
3. **기기 저장 계약 불일치 — 사용자가 직접 입력한 `친구`(V2-P1-05, SECURITY 기기 내 데이터 정책).** S01에서 `친구`를 직접 입력하고 기억을 선택해 첫 방문을 마쳐도 이름 키는 `null`이다. S02에서 일반 이름으로 저장된 상태에서 같은 입력으로 바꾸면 기존 이름 키가 삭제된다. S01·S02가 입력값과 기본 호칭을 구분하지 않고 정규화 결과만 비교한다([firstVisit.js](../../frontend/src/features/firstVisit.js#L73), [cabinHome.js](../../frontend/src/features/cabinHome.js#L311)). 이름을 비워 둔 경우의 미저장 동작과 명시 입력의 기억 선택을 구분해 검증해야 한다.
4. **검증 도구 회귀 — 온보딩 수동 확인 페이지(V2-P1-11).** `onboarding-cabin-check.html`에서 S01 인라인 `[data-action="open-safety"]`를 찾아 중단된다. 해당 입구는 전역 바로 통합됐으며, 뒤의 S02 메뉴 6개 기대값과 S02 직접 S05 경로도 최신 D-021과 다르다([수동 확인 페이지](../../frontend/tests/manual/onboarding-cabin-check.html#L82)). 최신 동선에 맞춰 확인을 갱신하고 끝까지 실행해야 한다.

### 범위와 잔여 확인

- V2-P1-03·04의 데이터 주도 흐름, 노드 참조 검사, 화면 정리, 확정 SVG 및 RIGHTS 등록을 대조했다. V2-P1-06은 PR #20 머지와 대상 SHA의 CI를 확인했다. `frontend-tests` 필수 검사 지정은 사용자 결정 사항이다.
- V2-P1-09·11의 오두막 배경과 아이콘은 CSS·자체 SVG를 사용하며 [RIGHTS §1](../assets/RIGHTS.md#1-그래픽)에 근거가 있다. V2-P1-11의 육안 승인은 기록되어 있다. V2-P1-09의 별도 사용자 연상 점검 결과와 PR 미리보기 확인 기록은 찾지 못했다. 최종 운영 배포본의 브라우저 확인 결과는 위 표에 기록했다.
- Safari·Firefox·실기기·스크린리더·실제 OS 설정 변경은 **NOT RUN**. Chrome의 `prefers-reduced-motion` 에뮬레이션은 확인했다. 검수에서 운영 설정·운영 데이터베이스·제품 코드·테스트 소스를 수정하지 않았다.

### 지적 사항 수정 후 로컬 재검증

- 범위는 `9b646e3` 기준 작업 트리의 V2-P1-05·09·11 수정이다. 장면의 긴 배지는 좁은 폭에서 줄바꿈하고 중단 버튼은 같은 행에 둔다. S01 서비스 성격 안내 제목·본문을 14px로 조정했다. S01·S02는 공백을 제외한 실제 입력 여부로 이름 저장을 판단한다. 수동 온보딩 페이지는 제품의 전역 바를 사용하고 최신 5개 메뉴·S05 진입 경로를 확인한다.
- Windows / Node v24.22.3 / Chrome 159.0.8154.108. `node --test frontend/tests/*.test.mjs` **36/36 PASS**. 로컬 정적 서버와 Chrome에서 수동 확인 HTML 4종 **PASS**. 브라우저 24/24, 캐릭터 37/37, 온보딩 31/31, 좁은 화면 3/3.
- `frontend/tests/e2e/`에서 `node node_modules/@playwright/test/cli.js test` **74/74 PASS**(데스크톱·Pixel 7 에뮬레이션, 재시도 0). 기존 좁은 화면 검증을 실제 고민 선택 노드까지 확장했다. 320px의 S01 안내 글자 크기와 S01·S02에서 명시적으로 입력한 `친구`의 저장·공백 입력 시 삭제를 검증했다.
- 이 절은 수정 세션의 검증 기록이다. 수정본의 R32 독립 재검수와 운영 배포는 **NOT RUN**.

### 수정본 독립 재검수 (R32, 2026-12-20) — REVISE

- 대상 커밋 `bcd9eba`(브랜치 `MyungjuKim0524/Check3`, 미푸시). 수정 코드는 `04049d3`이며 `Phase1-check` 워크트리의 미커밋 수정본을 바이트 단위로 같게(패치 SHA-256 일치) 옮겨 커밋했다. `bcd9eba`는 `Phase1-Check-2` 세션에 기록된 V2-P1-09 배경 연상 여부 사용자 확인(2026-12-20)을 RIGHTS §1로 옮긴 문서 커밋이다. 다른 병렬 수정본(`Phase1-Check-2`의 코드·테스트)은 대상이 아니다.
- 수정 세션·1차 검수 세션과 분리된 세션에서 수행했다. 대조 기준: 1차 발견 사항 4건, [SECURITY 기기 내 데이터 정책](../SECURITY.md)의 이름 항목, [SCREEN_DESIGN §6.4·§6.5](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통)(최소 14px은 사용자 확정, 예외는 사용자 요청의 하단 고지 0.78rem), [INTERACTION_DESIGN X05](../design/INTERACTION_DESIGN.md), `git diff 9b646e3 bcd9eba`. 검수 중 제품 코드·테스트 소스는 수정하지 않았다(결함 주입은 실행 후 원복, 작업 트리 깨끗함 확인).
- 환경: Windows 11 / Node v24.22.3 / Chrome 159.0.8154.108 / Playwright 1.65.2(D 드라이브 npm 캐시에서 `npm ci --offline --ignore-scripts`).

| 확인 | 결과 | 재현 및 근거 |
| --- | --- | --- |
| 변경 범위 | **PASS** | `git diff --check 9b646e3 bcd9eba` 이상 없음. 변경은 `frontend/assets/styles.css`, `frontend/src/features/{firstVisit,cabinHome}.js`, E2E 2개·수동 페이지 1개와 문서뿐이며 루트 `index.html`·`docs/archive/v1/`·`supabase/`·배포 설정 변경 없음. |
| 단위·통합 | **36/36 PASS** | `node --test frontend/tests/*.test.mjs`(기본 격리 설정). |
| Playwright E2E | **74/74 PASS** | `frontend/tests/e2e/`에서 `CI=1 node node_modules/@playwright/test/cli.js test`, desktop·Pixel 7, 재시도 0, 1.1분. |
| 결함 주입 | **PASS(테스트가 결함을 잡음)** | ① 배지 줄바꿈 규칙(`.scene-player .scene-badge`) 제거 시 `cabin-background.spec.mjs`의 320px 검사 2건이 `scrollWidth=333`으로 실패. ② `firstVisit.js`·`cabinHome.js`를 `9b646e3` 판으로 되돌리면 `친구` 저장 검사 2건이 `Received: null`로 실패. 둘 다 원복 후 트리 깨끗함. |
| 1차 발견 1 — 320px 고민 고르기 넘침 | **해소** | 저장소 밖 일회성 스크립트(구현 측 테스트 미사용)로 desktop 320×568·320×900, Pixel 7 320×568, 360×740에서 S01 2단계, S02, 장면 전 노드(welcome·ask·worry-choice·A 격려 1·2·마무리, 말하기 어려움 → 마무리), S05·S08·S09·S10·S11, 이름 패널을 순회: 모든 화면 `scrollWidth ≤ innerWidth`, 화면 밖 요소 0. `worry-choice`의 `오두막으로` 버튼은 화면 안이며 44×44px 이상. 페이지 예외 0. |
| 1차 발견 2 — S01 서비스 성격 안내 12.8px | **해소** | `[data-role="service-notice"] p` 제목·본문 모두 14px. |
| 1차 발견 3 — 직접 입력한 `친구` 저장 | **해소, 계약 일치** | SECURITY의 "기억하기를 선택하고 이름을 입력한 경우에만 저장, 비워 두면 기본 호칭 미저장"과 대조. 경계 사례 8건 PASS: S01 `친구`+기억 → 저장, `  친구  `+기억 → `친구`로 다듬어 저장, 빈 값·공백만+기억 → 미저장, `친구`/`지민`+기억 안 함 → 미저장, S02 재방문 시 기억된 `친구`가 입력칸·체크로 복원되고 기억 해제 적용 시 키 삭제, 이름을 비웠던 재방문은 입력칸 비움. 저장 판단의 `trim()`과 `normalizeUserName`의 빈 값 판단이 같다. |
| 1차 발견 4 — 온보딩 수동 확인 페이지 | **해소** | 로컬 서버(`E2E_PORT=4199 node frontend/tests/e2e/server.mjs`)에서 `#out` 확인: 장면 24/24, 캐릭터 37/37, 좁은 화면 3/3, 첫 방문 31/31 PASS, 페이지 예외 0. |
| S01~S11 14px 미만 글자 전수 검사(하단 고지·스크린리더 전용 제외) | **FAIL** | 위 스크립트로 보이는 모든 텍스트 요소의 계산된 글자 크기를 측정. S01 2단계 소개 단락 2개(`.first-visit .intro-box p`, "이 오두막은 하루 끝에…", "오두막을 지키는 강아지 친구…")가 모든 폭(320·360px, desktop·mobile)에서 **13.44px**(`0.84rem`, [styles.css](../../frontend/assets/styles.css) `.first-visit .intro-box p`, `5f51ea7`에서 도입). 다른 화면·요소는 모두 14px 이상. |

**발견 사항**

1. **종료 차단 — S01 소개 단락 13.44px(V2-P1-11, SCREEN_DESIGN §6.4·§6.5 최소 14px).** 1차 발견 2와 같은 기준·같은 화면의 다른 요소로, 1차 검수와 수정 세션 모두 놓쳤다. 승인된 예외는 하단 고지뿐이며 S01 3단 위계의 "작은 설명"에 14px 미만을 허용한다는 기록은 찾지 못했다. 기존 X01 E2E와 새 S01 글자 크기 검사는 `service-notice`만 측정해 이 요소를 검증하지 않는다. 수정 방향: `0.84rem`을 `0.875rem` 이상으로 올리거나, 사용자가 예외로 승인하면 SCREEN_DESIGN §6.4에 기록한다. 어느 쪽이든 S01 텍스트 전체를 측정하는 회귀 검사를 함께 둔다.
2. **참고(비차단).** 장면 배지가 320px에서 두 줄이 될 때 기존 `.scene-badge`의 `line-height: 1`을 그대로 써 줄 간격이 좁다. 기준 위반은 아니며 육안 확인 대상이다.

**후속(2026-12-20, 사용자 결정):** 발견 1의 소개 단락 13.44px는 사용자가 **14px 기준의 예외로 승인**했다([SCREEN_DESIGN §6.4](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통) 예외 목록, [DECISIONS D-021 개정](../DECISIONS.md#ui-개편-적용-및-사용자-육안-검수-개정-d-021--v2-p1-11-2026-12-20) 9단계). 이 결정은 결함을 해소한 것이 아니라 기준을 바꾼 것이며, 놓친 원인인 측정 부재는 남아 있다. 조건으로 정한 **화면 전체 글자 크기 전수 E2E(예외 목록만 허용)는 미구현**이라 판정은 REVISE를 유지한다. 구현 후 별도 세션이 그 테스트와 diff만 대조해 재검수한다.

**판정 REVISE.** 1차 지적 4건은 모두 해소됐다. 발견 1로 Phase 1 종료를 보류한다. 다음 재검수는 발견 1의 수정 diff와 S01 전체 글자 크기 검사 결과만 대조하면 되며, 이 절의 나머지 결과는 대상 코드가 바뀌지 않는 한 재사용할 수 있다.

**NOT RUN** 수정본의 운영 배포·운영 스모크(공개 V2 배포본에는 1차 발견 1~3이 남아 있다), GitHub Actions(미푸시), Safari·Firefox·실기기·스크린리더·OS 모션 줄임, V2 일정 첫 추정(D-019의 Phase 1 닫기 항목).

### V2-P1-12 화면 전체 글자 크기 전수 E2E — 구현·로컬 검증 완료, 독립 재검수 대기 (2026-12-20)

- 이 절은 **구현 세션의 로컬 검증 기록이며 R32 독립 검수가 아니다**. R32 독립 재검수 통과 전까지 V2-P1-12를 `DONE`으로 올리지 않고 Phase 1 REVISE 판정을 유지한다.
- 구현 파일: `frontend/tests/e2e/font-size.spec.mjs` (`frontend/src/`·`frontend/assets/styles.css`·의존성·CI 설정·예외 문서 무변경). 기존 `ui-overhaul.spec.mjs`(X01·X02)를 대체하지 않고 보완한다.
- 검사 기준과 예외:
  - 최소 글자 크기: **정확히 14px 이상**(`MIN_FONT_SIZE_PX = 14`, 13.9 같은 완화 금지).
  - 승인 예외 목록(`FONT_SIZE_EXCEPTIONS`, 요소 단위 `el.matches`): ① `.app-footer` (`0.78rem`, 하단 고지), ② `.first-visit .intro-box p` (`0.84rem` = 13.44px, S01 2단계 소개 단락) — [SCREEN_DESIGN §6.4](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통)·[DECISIONS D-021 개정](../DECISIONS.md#ui-개편-적용-및-사용자-육안-검수-개정-d-021--v2-p1-11-2026-12-20) 9단계와 일치하는 2개만 허용.
  - 최소 제외 규칙 4종: ① `display:none`·`visibility:hidden`·크기 0 요소(비가시), ② `.sr-only` 및 그 하위(스크린리더 전용 시각 숨김), ③ SVG 내부 `el.closest("svg")`(그래픽·접근성 `<title>` 메타데이터), ④ `FONT_SIZE_EXCEPTIONS` 2개.
  - 측정 대상: `S01(name)`, `S01(intro)`(이름 20자 입력), `S04-sample` 전 노드(`welcome`·`ask`·`worry-choice`·`a-encourage-1`·`a-encourage-2`·`outro`·`hard-to-say->outro`), `S02`(복귀 배너 포함), `S02(name-panel)`, `S05`, `S08`, `S09`, `S10`, `S11`. 폭 `320×568`·`390×844` × `desktop`·`mobile` 프로젝트(총 4건).
  - 실패 메시지: 화면 ID, 폭, 요소 선택자(태그·클래스), 실측 크기(px), 글자 앞 14자를 모두 출력.
- 환경: Windows 11 / Node `v24.22.3` / Chrome `159.0.8154.108` / Playwright `1.65.2` (D 드라이브 캐시 `D:\dev\npm-cache`에서 `npm ci --offline --ignore-scripts --no-audit --no-fund`).

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 단위·통합 | `node --test frontend/tests/*.test.mjs` | **36/36 PASS** | 기존 단위·통합 회귀 이상 없음(원복 후 재실행 36/36 PASS 포함). |
| 신규 글자 크기 전수 E2E | `frontend/tests/e2e/`에서 `CI=1 node node_modules/@playwright/test/cli.js test font-size.spec.mjs` | **4/4 PASS** | desktop·mobile × 320×568·390×844, 재시도 0 (10.3s, 원복 후 재실행 12.4s). |
| 전체 Playwright E2E 회귀 | `frontend/tests/e2e/`에서 `CI=1 node node_modules/@playwright/test/cli.js test` | **78/78 PASS** | 기존 74건 유지 + 신규 4건, 재시도 0 (45.7s). |
| 결함 주입 ① (예외 외 요소 축소) | `frontend/assets/styles.css` `.service-notice p`를 `0.8rem`으로 임시 변경 후 `font-size.spec.mjs` 실행 | **4/4 FAIL (검출 확인 후 원복)** | `[S01(intro) @ 320×568·390×844] p.service-notice-title: 12.8px`, `div.service-notice > p: 12.8px` 검출. 원복 후 `git diff -- frontend/src frontend/assets` 비어 있음 확인. |
| 결함 주입 ② (예외 목록에서 소개 단락 제거) | `font-size.spec.mjs` `FONT_SIZE_EXCEPTIONS`에서 `.first-visit .intro-box p` 임시 제거 후 `font-size.spec.mjs` 실행 | **4/4 FAIL (검출 확인 후 원복)** | `[S01(intro) @ 320×568·390×844] div.intro-box > p: 13.44px` 2건(`"이 오두막은 하루 끝에 잠"`, `"오두막을 지키는 강아지 친"`) 검출. 원복 후 `font-size.spec.mjs` 4/4 PASS 재확인. |

- **NOT RUN:** R32 독립 재검수(별도 세션), GitHub Actions CI(미푸시), 수정본 운영 배포·운영 스모크, Safari·Firefox·실기기·스크린리더·OS 모션 줄임.

### V2-P1-12 독립 재검수 (R32, 3차, 2026-12-20) — PASS

- 대상 커밋 `3eba924`(브랜치 `MyungjuKim0524/Test-plus` → 검수 브랜치 `MyungjuKim0524/Phase1-check4`로 fast-forward, PR #25). 대조 diff `git diff facece5 3eba924`. 구현 세션(`Test-plus`)·1차·2차 검수 세션과 분리된 세션에서 수행했다. 검수 중 제품 코드·테스트 소스를 수정하지 않았다(결함 주입은 실행 후 원복, `git status` 깨끗함 확인).
- 대조 기준: [active V2-P1-12 수용 기준](../tasks/active.md), 2차 재검수 발견 1과 후속 조건(위 절), [SCREEN_DESIGN §6.4](../design/SCREEN_DESIGN.md#64-공용-스타일-기준-s01s02장면-화면바-공통) 예외 목록 2개, [DECISIONS D-021 개정](../DECISIONS.md#ui-개편-적용-및-사용자-육안-검수-개정-d-021--v2-p1-11-2026-12-20) 9단계.
- 환경: Windows 11 / Node v24.22.3 / Chrome 159.0.8154.108 / Playwright 1.65.2(D 드라이브 npm 캐시에서 `npm ci --offline --ignore-scripts --no-audit --no-fund`).

| 확인 | 결과 | 재현 및 근거 |
| --- | --- | --- |
| 변경 범위 | **PASS** | `facece5..3eba924`는 `frontend/tests/e2e/font-size.spec.mjs` 신규와 문서 4개뿐. `git diff bcd9eba 3eba924 -- frontend/src frontend/assets frontend/index.html .github` 비어 있음 → 2차 재검수의 제품 코드 결과(1차 지적 4건 해소, 320·360px 전 화면 가로 넘침 없음 등)를 그대로 재사용. 루트 `index.html`·`docs/archive/v1/`·`supabase/`·CI 설정 변경 없음, 새 의존성 없음. |
| 수용 기준 대조 | **PASS** | 기준 정확히 14px(`MIN_FONT_SIZE_PX = 14`, `fontSize >= 14`), 예외는 SCREEN_DESIGN §6.4와 같은 2개(`.app-footer`, `.first-visit .intro-box p`)를 요소 단위 `el.matches`로만 허용(하위 요소로 번지지 않음). 대상 화면은 실제 라우트(`main.js`: S01·S02·S04-sample·S05·S08·S09·S10·S11)와 S01 두 단계, 샘플 시나리오 전 노드(welcome·ask·worry-choice·a-encourage-1·a-encourage-2·outro, 말하기 어려움 → outro, 쉬어가기 → S05), S02 이름 패널 열림까지 모두 포함. 폭 320×568·390×844 × desktop·mobile. 실패 메시지에 화면 ID·폭·선택자·실측 크기·글자 앞 14자 포함. 제외 규칙(비가시·`.sr-only`·SVG 내부)은 화면에 그려지는 본문을 빼지 않는다. |
| 단위·통합 | **36/36 PASS** | `node --test frontend/tests/*.test.mjs` |
| Playwright 전체 | **78/78 PASS** | `frontend/tests/e2e/`에서 `CI=1 node node_modules/@playwright/test/cli.js test`, 재시도 0, 45.4초. 신규 `font-size.spec.mjs` 4건 포함. |
| 독립 결함 주입(구현 세션과 다른 위치) | **3/3 검출** | `styles.css` 끝에 규칙을 임시로 덧붙이고 `font-size.spec.mjs` 실행 → 원복(`git checkout`) 후 변경 0줄 확인. R1 `.placeholder-screen .notice-card p` 0.8rem → `[S05 @ 320×568·390×844] div.notice-card > p: 12.8px` 4/4 FAIL. R2 `.btn-choice` **13.9px** → `[S04-sample(worry-choice)] button.btn.btn-choice: 13.9px` 선택지 3개 4/4 FAIL(13.9 허용 없음 확인). R3 `.safety-screen` 본문만 0.8rem → `[S09] div.notice-card > p: 12.8px` 4/4 FAIL(마지막 루프 화면까지 검사가 닿음). 원복 후 `font-size.spec.mjs` 4/4 PASS. |

**발견 사항(비차단)**

1. 우편함 `새 답장 N` 배지(`.prop-badge`, 0.875rem = 14px)는 Phase 1에서 개수가 항상 0이라 숨겨져 있어 전수 검사가 실제로 측정하지 못한다. Phase 2에서 답장이 생기면 배지가 보이는 상태로 이 검사를 돌려야 한다.
2. `::before`·`::after`의 CSS `content` 글자는 측정 대상이 아니다. 현재 화면에 글자를 넣는 의사 요소는 쓰지 않아 영향은 없다.

**판정 PASS.** 2차 재검수 발견 1(S01 소개 단락 13.44px)은 사용자 예외 승인 + 이를 강제하는 전수 회귀 검사로 조건을 충족했다. 1차·2차 결과와 합쳐 **V2 Phase 1 종료 독립 검수 PASS**로 판정하며 V2-P1-12를 DONE으로 올린다.

**NOT RUN** 이 PR의 GitHub Actions 결과와 Vercel 미리보기·머지 후 운영 반영 확인은 이 절 작성 시점에 아직 없다(PR #25 머지 단계에서 확인), Safari·Firefox·실기기·스크린리더·OS 모션 줄임, V2 일정 첫 추정(D-019 (A), Phase 1 종료 후 첫 작업으로 이관).

### PR #25 머지 후 CI·운영 반영 확인 (2026-12-20) — PASS

- 위 절의 NOT RUN 중 CI·운영 반영 항목의 후속 기록이다. 재검수 세션이 PR #25 머지 직후 확인했다. 머지 커밋 `d4efc29a962a72ccb1b4e521e529c91146ae2eed`(merge commit 방식).

| 확인 | 결과 | 근거 |
| --- | --- | --- |
| PR CI ([run 50518921149](https://github.com/MyungjuKim0524/call-your-name/actions/runs/50518921149)) | **PASS** | 체크아웃 `2701651`(= `0b1de93`를 `9b646e3`에 병합한 PR 머지 참조). `frontend-tests` 단위·통합 36/36, Playwright 78/78(52.2초), `secret-scan` PASS. Vercel 두 프로젝트 미리보기 배포 완료 |
| main push CI | **PASS** | `d4efc29` 대상 CI 워크플로 `success` |
| V2 운영 반영 | **PASS** | https://gureume-gidae.vercel.app 의 `assets/styles.css`·`src/features/firstVisit.js`·`src/features/cabinHome.js` 본문 SHA-256이 `origin/main`의 각 파일과 일치 → R32 1차 발견 1~3 수정본이 운영에 반영됨. V2 `/` 200, `/AGENTS.md`·`/docs/CURRENT_STATE.md` 404 |
| v1 보존 | **PASS** | https://call-your-name.vercel.app/ 응답 SHA-256 `f86b6b2e…535564e`가 V2-P1-07 생성 전 기준값과 동일 |

- **NOT RUN:** 머지 후 운영 브라우저 동선(이번에는 파일 일치만 확인했고, 같은 파일로 로컬 E2E 78/78을 통과), Safari·Firefox·실기기·스크린리더(→ [backlog](../tasks/backlog.md) 출시 전 점검).

## V2 Phase 0 독립 검수 (R32)

- 대상: V2 Phase 0 문서 산출물(PLANNING_V2, PRD_V2, DECISIONS D-009~D-014, CHARACTERS, active, CURRENT_STATE, archive phase-00)
- 대상 커밋: `ffeef8f386d66fabc49241897387dc8c87169400`
- 검수 세션: 구현 세션과 분리된 새 세션. 검수자는 파일을 수정하지 않는다.
- 상태: 검수 완료(2026-12-17)

| 항목 | 결과 | 근거·발견 사항 |
| --- | --- | --- |
| 원본 요구(PRD·수용 기준)와 산출물 대조 | REVISE | D-014의 P0 기능(F05·F09·F10~F17·F19)과 P1 F18은 PRD_V2의 기능·우선순위와 일치한다. F15는 SAFE-01~04, NFR-03, QA08로 진입 조건·고정 문구·상시 접근·생성 문구 배제가 수용 기준과 검증 항목에 반영됐다. 그러나 D-012·PLANNING_V2 §4.8·CHARACTERS §2의 죽음·이별·무지개다리 연상 표현 금지(하늘나라·떠나다·올라가다·영원히 등)는 PRD_V2 NFR-04 또는 기능별 수용 기준에 명시되지 않아, “모든 대사·편지·알림 문구”에 적용된다는 승인 원칙을 PRD 출시 게이트에서 추적할 수 없다. PRD 수용 기준과 QA 연결 보강이 필요하다. |
| 문서 간 정합성(범위·ID·링크) | PASS(보완 1건) | D-009~D-014, PRD_V2, PLANNING_V2, CHARACTERS, active, CURRENT_STATE, phase-00을 직접 대조했다. 삭제된 V2-P0-03·13·14는 D-010·active·phase-00에서 삭제 사유로만 남아 있고 실행 작업으로 잔존하지 않는다. V2-P0-22·23·24와 이관 작업 ID도 승인·인계 맥락이 일치한다. 점검 대상 문서의 로컬 Markdown 경로에서 깨진 파일 참조는 발견하지 못했다. 단, 위 표현 금지 원칙의 PRD 추적 누락은 별도 보완 대상이다. |
| 보안·개인정보(R13·R19) | PASS | PRD_V2·PLANNING_V2는 이름·상황·감정·편지·기록을 기기에서만 처리하고 서버에는 알림 구독만 저장하도록 규정한다. 서버 DB에는 고민·감정·편지 테이블을 두지 않고, 알림 페이로드·로그에서 이름·마음 정보·endpoint·관리 토큰 원문을 배제하며 관리 토큰은 해시 저장한다. R19와 충돌하지 않는다. 점검 문서에서 실제 API 키·토큰·비밀번호·DB 접속 URL·개인정보 원문은 발견하지 못했다. |
| 미해결 위험이 숨겨지지 않았는가 | PASS | phase-00과 CURRENT_STATE에 통계 원문 대조, KIPRIS, 캐릭터 그래픽·권리, 무료 알림 호스팅·iOS 제약, 부하 측정 한계, 3분 루틴 효과 근거 부재, 일정 미산정, 운영 DB 일치 미검증(NOT RUN), R32 미완료가 기록돼 있다. CHARACTERS에도 날개·소품 수정과 KIPRIS NOT RUN이 명시돼 있다. 다만 이 판정이 REVISE이므로 기존 “R32 미완료” 상태는 수정 후 재검수 전까지 유지한다. |

판정: **REVISE**

- 필수 수정: D-012·PLANNING_V2 §4.8의 죽음·이별·무지개다리 연상 표현 금지를 PRD_V2의 검증 가능한 요구사항/수용 기준에 반영하고, 대사·편지·알림 문구 전체를 확인하는 QA 연결을 명시한다.
- 재검수 범위: 위 수정 diff와 PRD_V2 내부 추적성만 재검수한다. 그 전에는 V2-P0-23을 DONE 또는 Phase 0을 PASS로 처리하지 않는다.

### 2차 재검수 — PASS

대상 커밋 `cd1ab69415f825d82792110a66120998007b9df1` (main, PR #11 머지). 1차 검수 커밋과의 차이(`git diff cd1ab69^1 cd1ab69`) 및 머지 시점의 PRD_V2 원문을 대조했다. 1차 REVISE 사유였던 표현 금지 원칙의 추적 누락은 해소됐다.

| 점검 항목 | 판정 | 확인 근거 |
| --- | --- | --- |
| 적용 범위와 수용 기준 | PASS | PRD_V2 §6의 NFR-10은 사용자에게 보이는 모든 문구에 적용된다. LTR-02(응원·편지), STY-04(친구들의 이야기), NTF-05(알림), NFR-04(표현) 모두 NFR-10을 명시한다. |
| 검증과 출시 조건 | PASS | PRD_V2 §7의 QA21은 콘텐츠 데이터와 알림 문구 전체의 자동 검사 및 사람의 점검표 검토를 요구하며 NFR-10·LTR-02·STY-04·NTF-05를 참조한다. 출시 조건에 QA21 완료가 있고, §8은 Phase 2 산출물에 QA21을, Phase 4 산출물에 이야기 추가분 재실행을 명시한다. |
| 결정·기획·작업 간 일치 | PASS | D-016의 자동 검사·점검표 방식과 PLANNING_V2 §4.8 및 CHARACTERS §2의 금지 원칙이 일치한다. V2-P0-05는 콘텐츠 초안에 NFR-10을 적용하고, V2-P0-06은 어간 기준 금지어 목록과 예외 규칙을 SCENARIO에 기록해 QA21의 입력으로 사용한다. |

QA21 실제 콘텐츠 검사 — **NOT RUN** (Phase 2·4 실행 예정).


## V2-P1-03 `frontend/` 골격과 장면 엔진 (L2)

- 일자: 2026-12-17
- 실행 환경: Windows, Node.js `v24.22.3` (내장 `node:test`, 추가 npm 의존성 0개), Python `3.12.10` (`http.server`)
- 대상: `frontend/` (`index.html`, `sw.js`, `assets/styles.css`, `src/core/*`, `src/content/*`, `src/features/*`, `src/storage/*`, `src/audio/*`, `tests/*`)

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 그래프 유효성 검증·금지어 초기 검사 | `node --test frontend/tests/validator.test.mjs` | PASS (5/5) | `SAMPLE_SCENARIO_A` 오류·경고 0건; 잘못된 `type`·`next`·`onSkip`·`choice.next`·self-loop·누락 엔트리·도달 불가 노드 탐지; 초기 금지어 6종 미포함 확인 |
| 장면 엔진 전이·스킵·중단·이름 치환 | `node --test frontend/tests/sceneEngine.test.mjs` | PASS (5/5) | A 경로 완주 후 `S02` 복귀, `choice` 노드 `next()` 가드, `onSkip` 중간·종료 이동, `abort()` 즉시 `S02` 복귀, 빈 이름→`"친구"` 및 20자 상한, `resolveJosa()` |
| DOM 렌더링 XSS 방지·자원 해제(RTN-05)·저장소 격리 | `node --test frontend/tests/lifecycleAndRenderer.test.mjs` | PASS (5/5) | `innerHTML` 금지 스텁에서 악성 이름(`<b><img src=x></b>`) `textContent` 전용 렌더링 확인; `frontend/src/` 정적 스캔 `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write` 0건; S02↔S04-sample 5회 왕복 및 `Escape` 중단 시 타이머·리스너·rAF·오디오 활성 수 0; `LocalStore` `gureum_v2_` 접두사 격리(v1 키 보존) |
| 정적 HTTP 서빙 smoke test | `python -m http.server 18080 --directory frontend --bind 127.0.0.1` + `Invoke-WebRequest` | PASS (5/5) | `/`(text/html), `/assets/styles.css`(text/css), `/src/main.js`·`/src/core/sceneEngine.js`·`/sw.js`(application/javascript) 모두 HTTP 200 |
| 실브라우저 E2E (QA01·QA12) | — | NOT RUN | Playwright 의존성 승인 및 V2-P1-05 완료 후 V2-P1-06에서 수행 예정 |

### 구현 세션 외부 확인 (실제 브라우저)

- 일자: 2026-12-18 (저장소에 포함한 확인 페이지로 재실행한 결과를 기록한다. 같은 날 앞서 임시 페이지로 한 확인도 결과가 같았다)
- 수행: 구현 에이전트(Antigravity)와 다른 세션(Claude). 구현자의 테스트 코드는 쓰지 않고 같은 소스를 실제 브라우저에서 구동했다. **R32 독립 검수가 아니다**(L2 작업은 필수 아님). 이 변경을 커밋한 세션이 수행했다.
- 환경: Windows, Chrome `159.0.8154.59`(`--headless=new`), Python `3.12.10`(`http.server`), 추가 의존성 0개
- 대상 커밋: `e0643e5` (`frontend/` 전체). 확인 페이지는 그 뒤 커밋에 추가했다
- 확인 페이지: `frontend/tests/manual/browser-check.html`, `frontend/tests/manual/narrow-check.html` (V2-P1-06 Playwright E2E로 대체할 때까지 쓰는 임시 도구)

실행(저장소 루트에서):

```text
python -I -m http.server 8080 --bind 127.0.0.1 --directory frontend
chrome --headless=new --virtual-time-budget=20000 --dump-dom http://127.0.0.1:8080/tests/manual/browser-check.html
chrome --headless=new --virtual-time-budget=20000 --dump-dom http://127.0.0.1:8080/tests/manual/narrow-check.html
```

| 항목 | 결과 | 상세 |
| --- | --- | --- |
| 화면 흐름 | PASS | 시작 S02, 경로 A 완주(`welcome>ask>worry-choice>a-encourage-1>a-encourage-2>outro`) 후 S02 복귀와 완료 안내, 화면은 항상 1개 |
| 건너뛰기·중단 | PASS | 첫 장면 건너뛰기 → 마무리 장면, 마무리에서 건너뛰기 → S02(skip), 중단 버튼과 Escape → S02(abort), "오늘은 말하기 어려워" 분기 → 마무리 장면 → S02 |
| 이름 렌더링 | PASS | `<b>민지</b><img src=x onerror=...>` 입력이 글자 그대로 표시, `<b>`·`<img>` 요소 0개, `onerror` 미실행, 20자로 잘림 |
| 자원 해제(RTN-05) | PASS | S02↔이야기 8회 왕복 후 S02 화면의 활성 자원 수가 처음(마운트 직후)과 같고, 장면을 떠나면 소리 노드·타이머가 0 |
| 소리·모션 | PASS | 소리 켜기 후 효과음 재생 중 활성 노드 7개, 장면을 떠나면 0. 모션 줄임 토글이 문서 속성에 반영 |
| 저장소·오류 | PASS | 이름·선택이 `localStorage`에 남지 않음, 페이지 오류 0건 |
| 좁은 화면 가로 넘침 | PASS (3/3) | 390·360·320px에서 홈과 선택지 화면 모두 가로 넘침 없음 |
| Safari·iOS·Android 실기기, Firefox | NOT RUN | |
| 실제 터치 조작, 효과음 청취, 스크린 리더 | NOT RUN | |
| Playwright E2E(QA01·QA12) | NOT RUN | V2-P1-06에서 수행 예정 |

방법상 기록:
- headless Chrome은 창 너비에 최소값(약 512px)이 있어, 첫 시도의 390px 화면 촬영은 오른쪽이 잘려 보였다. 이는 촬영 착시였고 코드 문제가 아니었다. 좁은 화면은 iframe으로 실제 레이아웃 너비를 재서 확인했다.
- 확인 페이지의 기대값을 한 번 고쳤다. 이름이 20자로 잘린 뒤 끝 공백이 엔진에서 한 번 더 정리되어 화면에는 `<b>민지</b><img src=x`로 나온다. 코드 결함이 아니라 기대값 오류였다.

관찰(차단 아님): 화면 전환 시 포커스를 옮기지 않는다. 이름 상한 20자는 UTF-16 코드 단위 기준이라 이모지가 반으로 잘릴 수 있다. 이름 상한이 v1(10자)보다 크다. [phase-01 잔여 위험](../archive/v2/phase-01.md)에 기록했다.

## V2-P0-11 캐릭터 그래픽 확정본 검수 (L2)

- 일자: 2026-12-18. 구현 세션과 같은 세션에서 수정·검증했으며 **R32 독립 검수가 아니다**(L2 작업은 필수 아님).
- 환경: Windows, Chrome(`--headless=new`), Node.js `v24.22.3`. 검증 스크립트는 저장소에 두지 않았다(임시 폴더). 재실행 가능한 형태가 아니므로 V2-P1-04에서 Playwright 등으로 대체한다.
- 대상: `svg (3).js`(캐릭터 모듈), `code_artifact (3).html`(검수용 미리보기, 수정본 내장). 검증 후 같은 파일을 `docs/assets/characters/characters.js`·`preview.html`로 반입했고 내장 모듈과 모듈 파일이 동일함을 확인했다(2026-12-18). 최종 수정 사항은 구름 날개(0.7배), 포근이 버터색 머그컵.

| 항목 | 결과 | 상세 |
| --- | --- | --- |
| 모듈 계약(3마리 × 4포즈 × flip × showProp = 48조합) | PASS | 내부 `id` 없음, `extraClass: ''`일 때 루트가 `<svg viewBox="0 0 260 260" class="w-full h-full svg-char " role="img" ...>` 형식 유지 |
| 모듈과 검수 HTML 내장 코드 일치(3차 초안 시점) | PASS | 160조합 출력 동일. 이후 수정은 두 파일을 같은 소스로 다시 생성 |
| 단독 SVG → Blob → Image → Canvas 변환 | PASS (3/3) | 불투명 픽셀 수만 확인. defs 주입 유무에 따른 필터·볼터치 적용 차이는 픽셀 수로 구분되지 않아 **육안 확인이 필요**(사용자가 검수 HTML을 직접 열어 보고 확정했으나 이 항목을 따로 봤는지는 확인하지 않음) |
| 정적 렌더링(4포즈, 흑백 64px, 확대) | PASS(육안) | 구름 날개·머그컵 반영본에서 3마리 구분, 소품이 손에 들려 읽힘 |
| 응원(cheer) 모션 정점 프레임 | PASS(육안, 날개 0.7배 반영 시점) | 부위가 떨어지지 않음. 머그컵 반영 후 모션은 NOT RUN |
| 부위 모션 실제 재생·`prefers-reduced-motion` 동작 | NOT RUN | 이 환경에서 확인하지 않았고, 사용자가 모션 버튼까지 눌러 봤는지도 확인하지 않음 |
| Safari·실기기·접근성(스크린리더) | NOT RUN | V2-P1-04·V2-P1-06에서 수행 |
| 알려진 한계 | — | `extraClass`가 이스케이프 없이 속성에 들어감(내부 상수만 전달할 때만 안전, V2-P1-04에서 고정 목록으로 제한) |

## V2-P1-04 새 캐릭터 적용 (L2)

- 일자: 2026-12-18. 구현 세션과 같은 세션에서 구현·검증했으며 **R32 독립 검수가 아니다**(L2 작업은 필수 아님).
- 실행 환경: Windows, Node.js `v24.22.3`(내장 `node:test`, 추가 npm 의존성 0개), Chrome(`--headless=new`), Python `3.12.10`(`http.server`)
- 대상: `frontend/src/content/{characterSvg,svgDom,characters}.js`, `frontend/assets/characters.css`, `frontend/index.html`, `frontend/tests/{characterSvg,svgDom,characters}.test.mjs`, `frontend/tests/manual/character-check.html`

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 기존 + 신규 단위·통합·정적 보안 | `node --test frontend/tests/validator.test.mjs frontend/tests/sceneEngine.test.mjs frontend/tests/lifecycleAndRenderer.test.mjs frontend/tests/characterSvg.test.mjs frontend/tests/svgDom.test.mjs frontend/tests/characters.test.mjs` | PASS (29/29) | 기존 15개는 단언 변경 없이 통과(가짜 DOM에 `createElementNS`만 추가). 정적 검사는 `frontend/src`의 `innerHTML`·`outerHTML`·`insertAdjacentHTML`·`document.write` 미사용 확인 |
| 그림 출력이 확정 원본과 같음 | `characterSvg.test.mjs` | PASS | 3마리 × 4포즈 × flip × smile × showProp × `extraClass` 4종 = 384조합과 알 수 없는 캐릭터·포즈가 `docs/assets/characters/characters.js` 출력과 문자열까지 동일 |
| SVG 계약·id 없음·`extraClass` 주입 차단 | `characterSvg.test.mjs` | PASS | 내부 `id` 없음, `"><script>` 등 주입 문자열과 목록 밖 클래스는 버려짐 |
| 공용 defs 동기화 | `characterSvg.test.mjs` | PASS | `index.html`의 defs와 `SHARED_SVG_DEFS`가 공백 정규화 후 동일, `index.html` 안 id 중복 없음 |
| 안전 SVG 변환기 | `svgDom.test.mjs` | PASS | 전 조합이 변환되고 태그 수가 문자열과 같음. `<script>`·`on*`·`href`·엔티티·짝이 안 맞는 태그·루트 둘·`<title>` 밖 텍스트 등 15개 입력 거부 |
| 카드 렌더·접근성·포즈 변환 | `characters.test.mjs` | PASS | `role="img"`·`aria-label`, 같은 캐릭터 12번 그려도 `id` 0개, 장면 데이터의 모든 포즈가 그림 포즈로 연결, `animate:false`, 알 수 없는 id와 `__proto__` 처리 |
| 실제 브라우저 렌더·이미지 변환 | `python -I -m http.server 18081 --bind 127.0.0.1 --directory frontend` + `chrome --headless=new --virtual-time-budget=20000 --dump-dom http://127.0.0.1:18081/tests/manual/character-check.html` | PASS (실패 0건) | S02에 SVG 3개(118px), 장면별 SVG 수(첫 노드 1·마무리 3), 문서 전체 `id` 중복 0, 크레용 필터 적용, 모션 보통/줄임 전환(`pup-cheer-bounce` ↔ `none`, `char-idle-float` ↔ `none`), 12개 이미지 변환 모두 그려짐(불투명 약 2.2만 픽셀), defs를 넣은 변환과 뺀 변환의 색 값이 달라 defs가 실제 적용됨, flip 변화 확인 |
| 좁은 화면 | `…/tests/manual/narrow-check.html` (같은 서버) | PASS (390·360·320px) | 가로 스크롤·넘침 요소 0 |
| Safari·실기기 | — | NOT RUN | V2-P1-06 및 수동 확인 |
| 시스템 `prefers-reduced-motion` 실제 설정 | — | NOT RUN | 화면 "모션 줄임" 토글(`data-reduced-motion`)만 실제 Chrome에서 확인. 시스템 설정용 CSS 규칙은 같은 선언이나 실행하지 않음 |
| 스크린리더 | — | NOT RUN | 카드 `aria-label`만 DOM 수준에서 확인 |
| Playwright E2E(QA01) | — | NOT RUN | V2-P1-06, 의존성 승인 필요 |

## V2-P1-05 오두막(S02)·첫 방문(S01) (L2)

- 일자: 2026-12-18. 구현 세션과 같은 세션에서 구현·검증했으며 **R32 독립 검수가 아니다**(L2 작업은 필수 아님).
- 실행 환경: Windows, Node.js `v24.22.3`(내장 `node:test`, 추가 npm 의존성 0개), Chrome `159.0.8154.108`(`--headless=new`), Python `3.12.10`(`http.server`)
- 대상: `frontend/index.html`, `frontend/assets/styles.css`, `frontend/src/main.js`, `frontend/src/core/{navigation,state}.js`, `frontend/src/storage/localStore.js`, `frontend/src/features/{firstVisit,cabinHome,safetyGuide,placeholderScreen,scenePlayer}.js`, `frontend/tests/firstVisitAndCabin.test.mjs`, `frontend/tests/manual/onboarding-cabin-check.html`

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 기존 + 신규 단위·통합·정적 보안 | `node --test frontend/tests/*.test.mjs` | PASS (35/35) | 기존 29개 무변경 통과 + 신규 6개(`firstVisitAndCabin.test.mjs`, 6번째는 재검증에서 추가한 이름 미저장 회귀 테스트): 첫 방문 S01 → 이름 미저장 진행·첫 루틴 연결·재방문 S02 시작, 이름 기억 선택·XSS `textContent`·이모지 20자 코드 포인트 제한, S02 메뉴 6개 및 전 비-S02 화면 `오두막으로`·`Escape` 복귀·리스너 누수 0, 전역 바·S01 성격 안내 → S09 임시 화면 복귀(직전 단계 유지) 및 위기 진입 시 S02 복귀, `gureum_v2_` 허용 키 2종 외 미저장, `index.html` 전역 바 `#safety-guide-btn` 확인. 정적 보안 검사 `innerHTML` 계열 0건 |
| 실제 Chrome 수동 확인 + 좁은 화면 | `python -I -m http.server 18082 --bind 127.0.0.1 --directory frontend` + `chrome --headless=new --disable-gpu --virtual-time-budget=20000 --dump-dom http://127.0.0.1:18082/tests/manual/onboarding-cabin-check.html` | PASS (28/28, 실패 0건) | 첫 방문 S01 1·2단계 이름 치환·캐릭터 SVG 3개·서비스 성격 안내, S01/전역 바 → S09 → 돌아가기 시 직전 단계(`intro`·`ask`) 복원, 재방문 S02 시작, S02 메뉴 6개 및 `Escape` 복귀, 이름 기억/삭제 `localStorage` 반영, 390·360·320px S01·S02 가로 넘침 0, 페이지 오류 0건 |
| 기존 수동 페이지 회귀(V2-P1-03·04) | 같은 서버·Chrome으로 `browser-check`·`character-check`·`narrow-check` 실행 | FAIL → 수정 후 PASS | **재검증에서 발견:** S01 도입으로 앱이 S01에서 시작해 `시작 화면은 S02`(actual `S01`)·S02 캐릭터 SVG 0개·`start-sample` 버튼 없음 예외 등이 실제 Chrome에서 실패했다(구현 쪽 기록은 "예정"으로만 적음). 시작 전 `gureum_v2_firstVisitDone`을 심고 종료 시 정리하도록 수정. `browser-check`는 "저장소에 키가 남지 않음" 확인을 심은 `firstVisitDone`만 허용하도록 조정(이름 미저장 확인 유지). 수정 후 PASS: browser 24, character 37, narrow 3 |
| 결함 수정 | `node --test frontend/tests/*.test.mjs` | PASS (35/35) | **재검증에서 발견:** S01·S02에서 이름을 비운 채 "이름 기억"을 체크하면 기본 호칭 `"친구"`가 `gureum_v2_userName`에 저장됨(SECURITY 정책 위반). 두 곳의 저장 조건에 기본 호칭 제외를 추가하고 신규 테스트 1개 추가. 수정 전 로직으로 되돌린 임시 복사본에서 이 테스트가 `actual '"친구"' expected null`로 실패함을 확인 |
| 서버 미전송 정적 검색 | `grep` (`fetch`·`XMLHttpRequest`·`sendBeacon`·`WebSocket`·`EventSource`·쿠키·`sessionStorage`·IndexedDB·`innerHTML` 계열) | PASS | `frontend/src` 코드 0건(주석 언급만), `localStorage`는 `LocalStore`에서만 사용 |
| Safari·실기기·Firefox | — | NOT RUN | V2-P1-06 및 수동 확인 |
| 스크린리더·실제 키보드 탐색 | — | NOT RUN | 화면 전환 시 루트 포커스 이동(`tabindex="-1"`, `focus()`)은 DOM 테스트로만 확인 |
| Playwright E2E(QA01) | — | NOT RUN | V2-P1-06, 의존성 승인 필요 |

## V2-P0-06 안전 경로·금지어 초안 점검 (L2, 문서)

- 일자: 2026-12-18. 문서 작업이며 R32 독립 검수가 아니다. 결과는 초안의 근거 확인이고 사용자 확정을 대신하지 않는다.
- 대상: [SCENARIO "안전 경로"·"표현 금지 점검"](../design/SCENARIO.md), [SECURITY "안전 안내 연락처 출처"](../SECURITY.md#안전-안내-연락처-출처-v2-p0-06)

| 항목 | 방법 | 결과 | 상세 |
| --- | --- | --- | --- |
| 연락처 공식 출처 확인 | 검색 후 공식 페이지 본문을 읽기 전용으로 확인(보건복지부 보도자료·정신건강상담전화 운영 페이지, 정책브리핑 2건, 성평등가족부) | PARTIAL | 109 개통일·1577-0199 명칭·연결 방식·1388 대상·24시간은 본문 근거 확인. **확인하지 못함:** 109·1577-0199·1388 요금, 1577-0199 운영 시간, 119·112 공식 안내. 성평등가족부 페이지와 정책브리핑 K-공감 기사는 도구가 요약만 돌려줘 "요약 기준" |
| 검색 요약의 불일치 | 검색 결과 요약 문구와 본문 대조 | 불일치 발견 | 검색 요약은 109 "수신자부담"과 1577-0199 "24시간·무료"를 단정했으나 읽은 공식 페이지 본문에는 없었다. 본문 근거가 없는 문구는 안내에 쓰지 않기로 했다 |
| 금지어 패턴 자체 점검 | 일회성 Node 스크립트(저장소 미포함): 양성 15·음성 8 예문, A13 추가 후 재실행 | PASS (미탐·오탐 0) | 활용형·띄어쓰기 변형(`올라 가자`) 포함. 패턴 정본은 SCENARIO 표 |
| 초안 문구 금지어 점검 | 1차: 위기 선택지 후보 3개·S09 문구 7줄 / 2차: 안전 경로 문구 15줄 + 음성 예문 1개 | PASS | 1차는 A11 1건(E01). 2차는 A13을 추가한 18개 패턴으로 E01(A11)·E02(A13)만 걸리고 나머지 0건, "걱정이 사라졌어"는 통과. 1차 문구는 사용자 검토에서 말투가 기획 의도와 맞지 않아 폐기 |
| 현재 화면 문구·v1 스토리보드 점검 | `frontend/src`·`index.html`·`archive/v1/storyboard.md` 대상 | PASS | 일치 0건. 범위 밖 코드 주석의 "천사" 1건, 첫 실행 때 B05가 "연하늘"·"하늘색 토끼"를 오탐해 `하늘색` 제외·앞 글자 조건으로 보정 후 재실행 |
| 자동 검사 스크립트·CI 연결 | — | NOT RUN | Phase 2 |
| 이모지 규칙 | — | NOT RUN | 제안만 |
| `tel:` 링크 동작(모바일·데스크톱) | — | NOT RUN | 결정 항목 |

## V2-P1-06 브라우저 E2E (L2)

- 일자: 2026-12-18. 구현 세션과 같은 세션에서 구현·검증했으며 **R32 독립 검수가 아니다**(L2 작업은 필수 아님, Phase 종료 시 필요).
- 실행 환경: Windows 11, Node.js `v24.22.3`, npm `11.19.1`, `@playwright/test` `1.65.2`(고정, [D-018](../DECISIONS.md)), Google Chrome `159.0.8154.108`(`channel: "chrome"`, headless, 브라우저 내려받기 없음), 정적 서버는 의존성 없는 `frontend/tests/e2e/server.mjs`(127.0.0.1:4173)
- 실행: `cd frontend/tests/e2e && npm ci --ignore-scripts && npx playwright test` (워커 3, 재시도 0, 프로젝트 2개: `desktop`=Desktop Chrome, `mobile`=Pixel 7 에뮬레이션)
- 대상: `frontend/tests/e2e/{playwright.config.mjs,server.mjs,fixtures.mjs,first-visit.spec.mjs,resource-release.spec.mjs}`, `.github/workflows/ci.yml`(`frontend-tests`)

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| QA01 첫 방문·이름 치환·캐릭터 렌더링 | `npx playwright test first-visit` | PASS (15건 × 2 프로젝트 = 30/30) | 이름 치환·이름 비움 시 `친구`·`<img … onerror>`와 `<b>` 이름이 글자로만 표시되고 20자로 잘리며 `window.__xss` 미실행·`#app-root img` 0개·캐릭터 3종(`role="img"`, `<title>` 반짝이·포근이·토닥이, 크기 20px 초과)·문서 id 중복 0·이름 미기억 시 저장 키는 `gureum_v2_firstVisitDone`뿐·기억 선택 시 재방문 S02 인사·삭제·이름 비운 채 기억 체크 시 미저장(회귀)·건너뛰기 3경로(상단·인라인·Escape)·S01 → S09 → S01 같은 단계 복귀·장면에서 전역 바 S09 후 같은 노드 복귀·320/360/390px 가로 넘침 없음 |
| 네트워크 미전송(이름) | 같은 파일의 요청 감시 | PASS (2 프로젝트) | 첫 방문 → 이름 입력·기억 → 첫 이야기 → 오두막까지 같은 출처 외 요청 0, GET 이외·본문 있는 요청 0, URL에 이름 없음 |
| QA12 자원 해제 | `npx playwright test resource-release` | PASS (4건 × 2 = 8/8) | 장면(중단·Escape·건너뛰기·S09 경유) 16회 + 메뉴 화면 5종 4세트 왕복 후 기준선(첫 왕복·메뉴 한 바퀴 뒤)과 문서 수·JS 이벤트 리스너 수·DOM 노드 수(CDP `Memory.getDOMCounters`, GC 후 폴링)·남은 `setInterval`·`setTimeout`·`requestAnimationFrame` 수가 같음. 소리를 켠 채 6회 이탈 후 시작됐으나 끝나지 않은 오실레이터 0, `AudioContext` 1개, 소리 끔 상태에서는 생성 0. 모션 줄임 토글과 시스템 `prefers-reduced-motion: reduce` 에뮬레이션 반영 |
| 안정성 | 전체 스위트 연속 2회 | PASS 38/38, 38/38 | 소요 3.8분·1.8분(이 PC 기준, Chrome 첫 기동 10~30초). 재시도 없음 |
| 테스트가 결함을 잡는지(결함 주입) | 일시적으로 코드를 고친 뒤 해당 테스트만 실행, 즉시 원복(`git status` 깨끗) | PASS (두 경우 모두 실패해야 통과) | (A) `firstVisit.js` 인사말을 `innerHTML`로 렌더 → 이름 주입 테스트 2건 FAIL. (B) `ResourceScope.dispose`가 리스너를 해제하지 않음 → 자원 해제 테스트 FAIL(DOM 노드 기대 1582, 실제 11402) |
| 기존 단위·통합 | `node --test frontend/tests/*.test.mjs` | PASS (35/35) | 변경 없음 |
| GitHub Actions `frontend-tests` 실행 | PR #20, run 50278917794 | PASS (1회) | `ubuntu-24.04` 러너, Google Chrome `158.0.8127.88`, 단위·통합 35/35, E2E `Running 38 tests using 3 workers` → `38 passed (35.9s)`, skipped 0. `secret-scan`도 PASS. 반복 실행 안정성은 미확인 |
| Safari·Firefox·실기기 | — | NOT RUN | 이 설정은 Chrome만 대상 |
| 스크린리더·OS 수준 모션 줄임 설정 | — | NOT RUN | Chrome `reducedMotion` 에뮬레이션만 실행 |
| 소리 청취 | — | NOT RUN | 노드 생성·종료만 계측, 실제 소리 품질은 확인하지 않음 |

### 발견 사항

- **`/favicon.ico` 404**: V2에 아이콘 자산이 없어 모든 로드에서 콘솔 오류가 난다. 앱은 수정하지 않았고(R05), 테스트 관찰 장치(`fixtures.mjs`)가 이 URL만 예외로 둔다. 공개 전 아이콘 자산(RIGHTS 등록) 필요.
- **병렬 시작 시간 초과**: 워커를 기본값(8)으로 두자 30건 중 4건이 시작 단계 `page.goto` 30초 시간 초과로 실패했다(앱·테스트 논리와 무관). 워커 3·시간 제한 60초로 조정해 전체 2회 통과했고 재시도는 추가하지 않았다. 첫 실행에서 단순 토글 테스트도 38초가 걸린 적이 있어 환경에 따라 느릴 수 있다.
- **DOM 노드 일시 증가**: 첫 구현에서 모바일 프로젝트의 노드 수가 반복 후 1200 → 1466으로 읽혀 실패했다. 임시 프로브로 반복 8회·메뉴 9회 모두 1200으로 고정됨(누적 없음)을 확인했고, 분리된 노드가 GC 직후 남은 일시값으로 판단해 GC 2회 + 최대 8초 폴링으로 바꿨다(누수라면 값이 내려오지 않아 실패, 결함 주입 B로 확인).
- **수동 확인 페이지 유지**: `frontend/tests/manual/*.html` 4개는 제거하지 않았다. E2E가 샘플 경로 A 완주·분기 노드 순서, 캐릭터 필터·이미지 변환(IP-03 12개)·표시 모션 전환을 다루지 않아 제거하면 확인 범위가 줄어든다. 후속 E2E 또는 Phase 2에서 대체한다.

### 한계

- 자원 해제 계측은 페이지에서 `setInterval`·`setTimeout`·`requestAnimationFrame`·오실레이터 생성/종료를 감싸 센 값이며, 장면 엔진 내부 카운터(`getActiveCounts`)와 별개다. 앱 코드가 계측 전에 캡처한 원본 함수를 쓰면 보이지 않는다(현재 `ResourceScope`는 `env.setTimeout` 호출 시점에 바인딩).
- 대상은 샘플 장면(경로 A)이다. 실제 루틴(Phase 2) 화면이 생기면 같은 방식으로 확장해야 한다.

## V2-P1-09 오두막 배경 (L2)

- 일자: 2026-12-19. 구현 세션과 같은 세션에서 구현·검증했으며 **R32 독립 검수가 아니다**(Phase 1 종료 검수에 포함 예정).
- 실행 환경: V2-P1-06과 같음(Windows 11, Node.js `v24.22.3`, `@playwright/test` `1.65.2`, Google Chrome `159.0.8154.108` headless, 워커 3).
- 변경: `frontend/assets/styles.css`(`.character-stage` 배경 레이어·벽난로 깜박임·글자 대비), 새 `frontend/tests/e2e/cabin-background.spec.mjs`, `resource-release.spec.mjs`의 소리 검사 보강.

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 배경 E2E | `npx playwright test cabin-background` | PASS (8건 × 2 = 16/16) | S01 소개·S02·장면 화면의 무대에 판자 벽·램프·벽난로 그라디언트가 그려지고 `pointer-events: none`·`overflow: hidden`. 이름·역할 칩 글자 대비 ≥ 4.5:1, 기본 메뉴 제목·설명·버튼과 S01 다음 버튼 ≥ 4.5:1. 벽난로 애니메이션은 기본 `hearth-flicker`, 모션 줄임 토글·시스템 `reducedMotion: reduce`에서 `none`. 390·360·320px 가로 넘침 없음, S02 캐릭터 카드가 무대에 잘리지 않음 |
| 전체 E2E | `npx playwright test` | PASS 54/54 | 38(기존) + 16(신규), 소요 2.8분 |
| 단위·통합 | `node --test frontend/tests/*.test.mjs` | PASS (35/35) | 변경 없음 |
| 테스트가 결함을 잡는지 | 배포본(origin/main) CSS로 되돌려 신규 명세 실행 후 즉시 복구 | PASS (실패해야 통과) | 무대 배경·대비 2건·벽난로 애니메이션 4건 FAIL. 모션 줄임·좁은 화면 검사는 원래 CSS에서도 통과(이 둘은 회귀 방지용이며 결함을 새로 잡지는 않음) |
| 눈으로 확인 | 데스크톱 1000px·모바일 390·320px 스크린샷(S01 소개·S02·장면) | 확인함(작성자) | 판자 벽·램프 빛·벽난로·기본 버튼 가독성. 사용자 육안 확인은 NOT RUN |
| 소리 검사 안정성 | A/B: `resource-release -g "소리를 켠 채" --project=mobile --repeat-each=8 --workers=1` | 수정 CSS 6/8, **수정 전 main CSS 6/8** | 실패는 양쪽 모두 "생성됐지만 끝나지 않은 오실레이터 기대 0, 실제 32"이며 Chrome이 `AudioContext … 오디오 장치 또는 WebAudio 렌더러 오류`를 알림. 배경 CSS와 무관한 이 PC 헤드리스 오디오 환경 문제(V2-P1-06에서는 38/38 두 번, CI 1회 통과해 드러나지 않았음) |
| 소리 검사 보강 후 | 전체 54/54 1회, `--repeat-each=10 --workers=3` 20/20 | PASS | 아래 변경 참조. 환경 건너뜀 경로(`환경` 주석)는 실행 중 한 번도 발동하지 않아 **실행으로는 검증하지 못함** |
| 보강한 검사의 결함 감지 | 오실레이터 `stop()` 호출을 앱 코드에서 일시 제거 후 즉시 복구(`git status` 깨끗) | PASS (실패해야 통과) | 예약 정지만 제거: 통과(중단 경로의 `stop()`이 정지시킴, 정상). 예약·중단 정지 둘 다 제거: "stop()이 호출되지 않은 오실레이터 기대 0, 실제 32" FAIL |

### 소리 검사 변경 (R11 관련)

- 검사를 약화한 것이 아니라 환경 의존 신호를 분리했다. (1) 앱의 책임인 "만든 오실레이터마다 `stop()` 호출"을 결정적으로 항상 검사한다(신규). (2) `ended` 이벤트는 오디오 시계가 마지막 정지 시각을 지나야 오므로, 시계가 지났는데도 `ended`가 없으면 그대로 실패하고, 시계가 멈춘(렌더러 정지) 경우에만 건너뛰며 `환경` 주석을 남긴다. (3) Chrome의 오디오 장치 오류 메시지만 앱 오류 목록에서 제외하고, 다른 콘솔 오류는 그대로 실패로 센다.
- 한계: `stop()` 호출 검사는 `stop()`이 실제 소리를 멈췄는지(귀로 확인되는 것)까지 보지 않는다. `ended` 검사가 장치 문제로 건너뛰어진 실행에서는 "정지 후 끝남"이 확인되지 않는다. 재시도는 두지 않았다.

### 발견 사항

- **V2-P1-05 결함(이번 변경에 포함해 수정)**: 기본(primary) 버튼의 흰 글자가 호박색 `#d89b52` 위에서 대비 2.41:1이었고, S02 메뉴 기본 버튼은 뒤에 선언된 `.btn` 규칙에 덮여 흰 배경 위 흰 설명 글자가 보이지 않았다. 갈색 글자(`#3f332c`, 호박색 5.07:1·호버 `#e6b373` 6.43:1)와 두 클래스 선택자로 수정했다. 배경 CSS와 같은 파일·규칙이라 분리 커밋이 불가능해 함께 둔다.
- **배경 CSS 자체 실수**: 램프 갓 그라디언트 끝이 투명하지 않아 `::before` 영역 전체에 불투명 갈색 띠가 생겼다가 스크린샷에서 발견해 수정했다.
- **연상 점검(D-004)**: 작성자 판단은 "나무 판자·램프·벽난로는 일반 오두막 요소이며 특정 아티스트·곡을 가리키지 않음"이다. 2026-12-20 사용자가 배경이 v1 참조 곡 이미지를 연상시키지 않는다고 확인했다([RIGHTS §1](../assets/RIGHTS.md#1-그래픽)).

### 한계

- Safari·Firefox·실기기·스크린리더·OS 수준 모션 줄임 설정은 NOT RUN(Chrome 에뮬레이션만). 미리보기·운영 배포본 확인은 NOT RUN. 벽난로 깜박임의 실제 체감(어지러움 여부)은 사용자 확인 필요.

## V2-P1-10 S02 UI 방향 시안 측정 (L2, 문서·시안)

- 일자: 2026-12-19. 구현 세션과 같은 세션의 시안 측정이며 **R32 독립 검수가 아니다**. 제품 코드(`frontend/`)는 변경하지 않았다.
- 대상: 저장소 밖 임시 시안 4종(A 사물 터치, B 큰 버튼+가방, C v1식 전체 화면 방, D 구름 배경+흰 바+방 80%)과 현재 S02. 시안 소스는 저장소에 없다(재현 불가, V2-P1-11 E2E에서 재측정).
- 환경: Windows 11, Node.js `v24.22.3`, `@playwright/test` `1.65.2`(`npm ci --ignore-scripts`, 저장소 `.gitignore` 대상 `node_modules`), 설치된 Google Chrome, 프로젝트 `frontend/` 정적 서빙(읽기 전용). v1 캡처 시 `*.supabase.co` 요청 차단(R15), 차단된 요청 0건.
- 측정 방식: 실제 렌더링의 `getBoundingClientRect`(눌림 요소 크기, 가로 넘침, 요소 겹침, 위·아래 여백), 포커스 이동(가방 열기·Escape).

| 시안 | 390×844 | 375×667 | 320×568 | 1280×800 |
| --- | --- | --- | --- | --- |
| 현재 S02 | 문서 1547px(스크롤), 44px 미만 4개 | - | 문서 1884px | 문서 1078px |
| A | 스크롤 없음, 7개 | - | 주 버튼 556px(보정 후 화면 안), 약간 스크롤 | 스크롤 없음 |
| B | 스크롤 없음, 4개, 가방 열림 시 강아지 가림 0% | - | 가방 열림 가림 0% | 스크롤 없음 |
| C | 스크롤 없음, 5개 | - | 화면 안, 이름표·벽난로 겹침을 보정 | 스크롤 없음 |
| **D(방 80%, 확정)** | 방 675px, 바 한 줄, 여백 23/23, 스크롤 없음 | 여백 5/5, 스크롤 없음 | 바 두 줄, 스크롤 약간, 벽난로와 소품 닿음 | 방 640px, 여백 28/28 |

- 모든 시안·화면에서 가로 넘침 없음, 44px 미만 눌림 요소 0개(D 포함, 현재 S02는 4개). 키보드: B 가방 열면 시트 안으로 포커스, Escape로 닫으면 가방 버튼 복귀(PASS).
- 발견·수정한 시안 결함: 라벨 글자 중간 줄바꿈, 가방 배지가 글자를 가림, 벽난로가 강아지·소품을 가림, 바 두 줄 꺼짐, 320px 가로 넘침, 320px 바 잘림, 여백 29/21 어긋남. 시안 서버의 파일 읽기 실패 시 응답 오류(헤더 중복 전송)도 고침.
- 한계: 글자 대비는 토큰 색 계산값만(실측 NOT RUN), Safari·Firefox·실기기·스크린리더 NOT RUN, 시안의 Jua 글꼴은 외부 로드(서비스 적용 전 RIGHTS 확인 필요), 소품 그림은 임시.

## V2-P1-11 UI 개편 적용 (L2)

- 일자: 2026-12-20. 구현 세션과 같은 세션에서 구현·검증했으며 **R32 독립 검수가 아니다**(Phase 1 종료 검수에 포함 예정). 사용자 육안 확인 6차례 반영 및 최종 승인을 마쳐 작업 상태를 `DONE`으로 전환함.
- 실행 환경: Windows 11, Node.js, `@playwright/test` `1.65.2`(`npm ci --ignore-scripts`, 새 의존성 없음), 설치된 Google Chrome(`channel: "chrome"`, headless, 워커 3, 재시도 0), 정적 서버 `frontend/tests/e2e/server.mjs`(127.0.0.1:4173).
- 대상: `frontend/index.html`, `frontend/assets/styles.css`, `frontend/src/main.js`, `frontend/src/content/{uiIcons,characters,sampleScenario}.js`, `frontend/src/features/{cabinHome,firstVisit,scenePlayer,safetyGuide}.js`, `frontend/tests/firstVisitAndCabin.test.mjs`, `frontend/tests/e2e/{ui-overhaul,cabin-background,first-visit,resource-release}.spec.mjs`.

| 항목 | 실행 명령 | 결과 | 상세 |
| --- | --- | --- | --- |
| 단위·통합·정적 보안 | `node --test frontend/tests/*.test.mjs` | **PASS (36/36)** | S02 메뉴 5개(방 3+바 2), 고민 선택지 `relief → S05`, L10 개발 표기 제거, 접힘 이름 패널 포커스·Escape·`doc.listenerCount() === 0`, S02 전용 설정 버튼, 우편함 `새 답장 N` 배지 자리(L12), `innerHTML` 미사용 정적 검사 통과 |
| 전체 Playwright E2E | `cd frontend/tests/e2e; npx playwright test` | **PASS (70/70, 4.1분)** | `desktop`(35/35) + `mobile`(35/35), 재시도 0(시맨틱 색 통일 및 S01 안전 안내 중복 제거 최종 반영 후). 기존 54건(`first-visit` 30 + `resource-release` 8 + `cabin-background` 16) + 신규 `ui-overhaul.spec.mjs` 16건 |
| 해상도별 실측 (`ui-overhaul.spec.mjs`) | `CAPTURE_SCREENSHOTS=1 npx playwright test ui-overhaul --project=desktop` | **PASS** | 아래 최종 실측 표 참조. 390×844·375×667·1280×800 스크롤 0·방 정중앙 정렬, 320×568 한 줄 바(56px)·가로 넘침 0·겹침 0 |
| 실제 렌더링 대비·글자 크기·터치 영역 | `ui-overhaul.spec.mjs` (X01~X03) | **PASS** | S02 글자 대비 8.16~11.76:1(전부 ≥ 4.5:1), 경계 대비 9.12~11.76:1(전부 ≥ 3:1), 이름표·버튼 ≥ 14px(고지 0.78rem 사용자 승인), 390·320px 전 화면 버튼 44×44px 미달 0개 |
| 모션 줄임 (X04·M03·L13) | `cabin-background.spec.mjs` | **PASS** | `#motion-toggle-btn` 토글·시스템 `reducedMotion: "reduce"` 모두에서 `.cloud-shape`·`.fireplace-flame`·`.character-stage::after` 애니메이션 `none` 확인 |
| 패널 포커스·Escape·강아지 가림 (I03·I04·X06·X08) | `ui-overhaul.spec.mjs` | **PASS** | 390·375·320px 모두 이름 바꾸기 열림 시 `#v2-name-input` 포커스, 강아지 3마리 얼굴 전부 노출(≥ 2마리 기준 충족), Escape로 패널만 닫히고 연 버튼으로 포커스 복귀 |
| 육안 피드백 회귀 검사 | `ui-overhaul.spec.mjs` | **PASS** | 전역 바 자체 SVG 스피커·모션 아이콘, 순백(`#ffffff`) 발화 말풍선, 전 화면 역할 칩 제거, S01 1/2 세로 중앙·중복 버튼 제거, S01 2/2 버튼 크기 일치·서비스 성격 안내 위 배치, 장면 상단 배지/오두막으로 한 줄 높이 일치·건너뛰기/다음 나란히 배치, `worry-choice → S05` 이동 확인 |
| 스크린샷 캡처 점검 | `docs/assets/screenshots-v2/v2-p1-11-*.png` (8장) | **확인 완료(작성자·사용자)** | S02(390×844·375×667·320×568·1280×800), S01(1·2단계), 장면 화면, 모션 줄임·복귀 배너 상태. 6차례 사용자 육안 피드백 반영 및 최종 승인 완료(2026-12-20) |
| Safari·Firefox·실기기·스크린리더·OS 모션 줄임 | — | **NOT RUN** | 이 E2E 환경은 Windows 설치 Chrome 에뮬레이션만 대상 |
| 수동 확인 HTML 페이지 4종(`frontend/tests/manual/*.html`) | — | **NOT RUN** | 이번 범위는 자동화 단위·Playwright E2E 중심. Phase 1 종료 검수/후속 정리 시 점검 필요 |

### 해상도별 실측값 (S02, 실제 Chrome 렌더링 — 육안 피드백 반영 최종본)

| 해상도 | scrollWidth / Height | 방 높이 | 바 높이 (줄 수) | 방 위/아래 여백(바~방 / 방~고지) | 44px 미만 | 소품·벽난로·강아지 겹침 |
| --- | --- | --- | --- | --- | --- | --- |
| 390×844 | 390 / 844 (스크롤 없음) | 675px (80.0%) | 50px (한 줄) | 25px / 25px | 0 | 0 (복귀 배너 표시 상태 포함) |
| 375×667 | 375 / 667 (스크롤 없음) | 534px (80.1%) | 50px (한 줄) | 15px / 15px | 0 | 0 |
| 1280×800 | 1280 / 800 (스크롤 없음) | 640px (80.0%) | 50px (한 줄) | 20px / 20px | 0 | 0 |
| 320×568 | 320 / 637 (세로 스크롤 허용) | 494px | 56px (한 줄) | 8px / 8px | 0 | 0 (패널 열림 시 강아지 얼굴 3마리 노출) |

### 구현 중 발견·수정한 결함

1. **S02 CTA 배경 흰색 덮어쓰기** (`cabin-background.spec.mjs` 감지): `.btn`이 `.btn-cta`보다 뒤에 선언되어 `#fcd34d`가 흰색으로 덮임 → `.btn.btn-cta`를 `.btn` 뒤로 이동해 해결.
2. **360px 가로 넘침(368px)** (`first-visit.spec.mjs` 감지): 350~360px 한 줄 바의 내부 여백으로 8px 넘침 → 374px 이하 바 여백·간격 조정으로 360px 가로 넘침 0 달성.
3. **375×667 책장↔벽난로 접촉** (`ui-overhaul.spec.mjs` 감지): 낮은 화면에서 우측 소품과 벽난로가 닿음 → 낮은 화면 `.cabin-wall` 최소 높이와 소품·벽난로 크기 조정으로 해소.
4. **320×568 이름 패널 열림 시 강아지 얼굴 가림** (`ui-overhaul.spec.mjs` 감지): 패널 내부 입력·기억 행이 줄바꿈돼 높이가 커짐 → 패널 내 두 행을 한 줄 배치로 압축해 강아지 3마리 얼굴 노출 확보.
5. **장면 중단 복귀(`.status-banner`) 시 벽난로 이름표↔책장 접촉** (캡처 육안 점검에서 발견): 복귀 배너가 대화창 높이를 늘려 `.cabin-wall`이 줄어들며 접촉 → 기본 `.cabin-wall` `min-height: 264px`·벽난로 `156×128` 조정 및 E2E 회귀 검사 추가로 해소.
6. **초기 로드 시 방 전체 파란 포커스 테두리** (캡처 육안 점검에서 발견): 프로그래밍 `.screen[tabindex="-1"]` 포커스가 `:focus-visible`에 걸려 방 전체 외곽에 파란 테두리 표시 → `.screen:focus { outline: none; }`으로 정리(포커스 이동 I06과 모든 인터랙티브 요소의 3px `:focus-visible` X06은 유지).


## V2-P3-04 G1~G4 독립 검수 R32 (2026-12-23) — REVISE

- 대상 `8ff2a0b55763e22c4192c7373181420b03efc95c` 및 부모 대비 diff. 검수 트리 HEAD는 Phase 2 `7aae362`이므로 대상 커밋의 AGENTS, CURRENT_STATE, active, PRD_V2 §4.9·QA10, D-028, API, OPERATIONS §11과 해당 소스·테스트를 직접 대조했다. 구현 수정과 Phase 상태 전환은 하지 않았다.
- **G1 높음 — Compose 발송 중지 설정 누락.** `docker-compose.yml:43,83`에서 API에 Cron 활성화만 전달하고 `DISPATCH_ENABLED`는 worker에만 전달한다. `CRON_TRIGGER_ENABLED=true`, `DISPATCH_ENABLED=false`로 `docker compose config --format json` 검증 시 api에는 후자가 누락되고 worker만 false였다. API는 application.properties 기본 true로 동작해 유효한 인증 요청이 컨트롤러의 503 분기를 지나 발송할 수 있다. API에도 전달하고 해당 조합에서 503 및 엔진 미호출을 검증해야 한다. Render 직접 설정과 구분한다.
- **G1 중간 — 실행 예산 초과.** `InternalDispatchController.java:111–121`의 마감 확인은 runOnce 종료 후에만 있다. `ReminderDispatchService.java:91–107`은 배치를 순차 처리한다. 세 건이 각각 9초 걸리면 첫 배치만 27초로, 20초 예산과 Worker 25초 제한을 모두 넘긴다. 이는 코드 경로 계산이며 지연 실측은 하지 않았다. 남은 시간에 맞춰 선점량과 전송 대기를 제한하고 미처리 건의 재선점 및 느린 전송 회귀 테스트를 추가해야 한다.
- **G2 중간 — VAPID aud 정규화 누락.** `VapidSigner.java:83–85`는 명시된 기본 포트도 보존한다. 입력 검증을 통과하는 `https://push.example.test:443/send`의 aud는 `https://push.example.test`여야 한다([RFC 8292 §2](https://www.rfc-editor.org/rfc/rfc8292#section-2), [RFC 6454 §6.1](https://www.rfc-editor.org/rfc/rfc6454#section-6.1)). 기본 포트를 생략하고 기존 8443 보존과 443 생략을 함께 검증해야 한다.
- **G3·G4** 대상 설정에서 추가 차단 결함은 발견하지 않았다. PORT와 SERVER_PORT 우선순위 주의사항, 풀 기본값 및 native 선택과 getRemoteAddr 사용을 확인했다. 실제 Render 프록시 체인과 주소별 제한은 미확인이다.
- **PASS** 대상 git archive에서 Node `node --test review/docs/pilot/*.test.mjs` 8/8, 외부망 없는 임시 PostgreSQL 17.6 + Temurin 21 JDK, TEST_DB_URL 지정 후 `sh gradlew --offline --no-daemon test` BUILD SUCCESSFUL. 후속 XML 집계 명령은 셸 인용 오류로 실패해 JUnit 건수·skip 수는 독립 확인하지 못했다.
- **NOT RUN** Compose 전체 송수신 재실행, 외부 배포·7일 파일럿·실기기. 수정 후 G1·G2 재검수 필요. 이 판정은 Phase 종료 검수가 아니다.


## V2-P3-04 G1·G2 R32 지적 수정 검증 (2026-12-23)

- 대상은 Phase 3 브랜치 `13c6acf`에 대한 G1·G2 수정 워킹 트리다. R32 1차 지적 세 건을 반영했다. 독립 재검수는 대기 중이다.
- **G1 Compose PASS.** `DISPATCH_ENABLED=false`와 `CRON_TRIGGER_ENABLED=true`를 지정해 `docker compose config --format json`으로 API·워커 환경을 검사했다. API는 발송 비활성으로 설정됐고 컨트롤러 회귀 테스트에서 유효한 토큰의 요청에 503을 반환하며 엔진을 호출하지 않았다.
- **G1 Cron PASS.** PostgreSQL과 로컬 가짜 푸시 서버를 사용했다. 단조 시계를 9초 전진시킨 첫 발송 뒤 남은 두 건은 시도 횟수 0의 PENDING을 유지했고 다음 호출에서 한 번씩 발송됐다. 선점 후 예산이 부족하면 송출 시작을 기록하지 않고 임대 만료 이후 한 번만 발송하는 경로도 검증했다. 본문이 지연된 HTTP 201 응답은 헤더로 결과를 확인했다. DB 연결·쿼리·기록 지연은 요청의 전체 응답 시간을 늘릴 수 있다.
- **G2 VAPID PASS.** `https:443` 및 `http:80` 생략과 기존 비기본 포트 8443 보존, 서명 및 암호화 회귀를 검증했다.
- **JUnit·통합 PASS.** Temurin 21과 격리된 PostgreSQL 17.6에서 `TEST_DB_URL` 지정 후 `sh gradlew --offline --no-daemon test` 실행. JUnit XML 기준 60건 중 59건 통과, 선택 벤치마크 1건 skip, 실패·오류 0건. 발송·구독 PostgreSQL 통합 테스트 20/20 통과.
- **NOT RUN** Compose 전체 송수신, 실제 Render·Cloudflare 환경, 7일 파일럿·실기기, R32 독립 재검수.


## V2-P3-04 G1·G2 R32 독립 재검수 (2026-12-23) — 수정본 PASS

- 기준 `13c6acfb54a29ba18712560e485af222f38f884a` + Phase 3 미커밋 수정본. PowerShell `git diff -- backend docker-compose.yml 2>$null | git hash-object --stdin` 결과 `5315d3c5372e11f946d8e2d63560f96b61929362` 검증 전후 동일. PRD QA10, D-028, API, OPERATIONS 및 1차 지적과 대조. 아래 커밋 대조로 동일성 확인 완료.
- G1 해소. Cron true, 발송 false로 `docker compose config --format json`에서 API·worker 모두 false 확인. 인증된 요청 503 및 엔진 미호출 회귀 통과. 단조 시계로 9초 경과를 모사한 뒤 잔여 2건의 다음 실행 처리, 선점 후 예산 부족 시 시도 차감 없이 임대 만료 후 재선점, HTTP 본문 대기 회피 확인. 기본 20초 중 18초 이상 남을 때 한 건씩 선점하며 DB 지연 시 전체 응답 시간은 초과 가능.
- G2 해소. VAPID aud 기본 포트 443·80 생략, 8443 보존과 서명·전송 회귀 통과.
- 직접 실행 PASS. 외부망 차단 임시 PostgreSQL 17.6 + Temurin 21에 소스 복사 후 TEST_DB_URL 지정, `sh gradlew --offline --no-daemon test` 38초. XML 60건 중 59 통과, 선택 벤치마크 1 skip, 실패·오류 0. PG 통합 20/20. `git diff --check` 통과.
- NOT RUN. Compose 전체 송수신, 외부 파일럿·실기기, Phase 종료 검수. V2-P3-04 IN_PROGRESS 유지.
- **커밋 동일성 PASS** (2026-12-23). 수정 커밋 `5369838ac0f7eef9d8992dca5cd447a3aa7bda43`에서 PowerShell `git diff 13c6acf 5369838 -- backend docker-compose.yml | git hash-object --stdin` 결과가 위 검수 해시와 일치했다. 스테이징 시점과 커밋의 전체 Git 트리도 `4a0284492b4ae338b745189ebc1330e28f6422aa`로 동일하다. 테스트는 재검수 실행 결과를 사용했다.

## V2-P3-04 원격 push 전 비밀값 검사(R13) 및 push (2026-12-23)

- **승인:** 사용자 지시(2026-12-23 "내용 확인한 뒤 원격 push 진행"). 대상 브랜치 `feat/v2-phase3`만 push, `main` 미변경.
- **사전 확인:** R32 1차 REVISE(`8ff2a0b`) → 수정 `5369838` → 재검수 PASS 기록 확인. `5369838^{tree}` = `4a0284492b4ae338b745189ebc1330e28f6422aa`(기록값과 일치), `cdfcfd6`은 문서 3개만 변경.
- **검사:** gitleaks v8.30.1(릴리스 체크섬 파일로 검증), `gitleaks git --config .gitleaks.toml --log-opts="origin/main..HEAD"`. 1차 **1건**(`generic-api-key`, `docs/pilot/cron-worker-smoke.test.mjs` 합성 카나리아 `CANARY_SECRET_ABC_123`, 커밋 `cf94600`) → push 중단 → 정확한 값 예외 추가([SECURITY](../SECURITY.md) 근거, 이력 재작성 없음) → 재검사 **0건**(15 commits). 추적 금지 파일(`.env`·키 파일) 0건, 개인 이메일 패턴 0건.
- **결과:** `git push -u origin feat/v2-phase3` 성공(신규 원격 브랜치). CI는 main 대상 PR·main push에서만 실행되므로 `backend-docker` 실제 러너는 여전히 `NOT RUN`(PR 생성 시 확인).
- **외부 리소스(Render·Cloudflare·Supabase):** `NOT RUN` — 로컬에 CLI·로그인 없음, 계정 로그인·결제수단 미등록 확인·무료 슬롯 확인은 사용자 계정 작업이 필요해 사용자 단계로 인계.
