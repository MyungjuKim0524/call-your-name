# 보안

## 비밀 값 관리

- 정책: AGENTS.md R13. 비밀값은 코드·문서·커밋에 넣지 않고 `.env.example`에는 변수명만 둔다.
- 자동 검사: `.github/workflows/ci.yml`의 `secret-scan` 작업이 main 대상 PR과 main push마다 새 커밋 범위를 gitleaks(v8.30.1, 체크섬 고정)로 검사한다. main 브랜치 보호 규칙의 필수 검사이므로 실패하면 머지할 수 없다([D-008](DECISIONS.md)). 같은 workflow의 `frontend-tests`(단위·통합·E2E)도 2026-12-20부터 필수 검사다([D-022](DECISIONS.md)). 이 job은 비밀값·쓰기 권한을 쓰지 않는다.
- 워크플로 권한: `contents: read`만 부여하고 GITHUB_TOKEN 쓰기 권한·저장소 secrets를 사용하지 않는다. 외부 Action은 커밋 SHA로 고정한다.
- 예외(`.gitleaks.toml`): Supabase publishable key(`sb_publishable_…`)만 허용한다. 브라우저 공개용으로 설계된 키이며 데이터 접근은 RLS로 통제한다. v1 `index.html`에 포함되어 있다. secret key(`sb_secret_…`)와 서비스 키는 예외가 아니다. 예외를 추가하려면 이 절에 이유를 먼저 기록한다. **추가 예외(2026-12-23, [D-028](DECISIONS.md)):** `backend/src/test/java/com/gureumegidae/notification/WebPushCryptoTest.java`의 RFC 8291 부록 A 공개 테스트 벡터 인증 비밀값 예시(`BTBZMqHH…`) 한 값만 허용한다(정확한 값 일치 조건 — 경로 조건을 함께 두면 gitleaks v8.30.1이 해당 파일 전체를 제외해 다른 비밀값까지 놓치는 것을 확인해 쓰지 않는다). 암호화 구현을 표준 벡터와 바이트 단위로 대조하는 독립 기준이며 실제 비밀값이 아니다. 같은 파일의 다른 값이나 다른 파일은 예외가 아니다. 로컬 gitleaks v8.30.1(CI와 같은 체크섬)로 예외 전 1건 → 예외 후 0건, 같은 파일·다른 파일에 넣은 가짜 비밀값은 계속 검출됨을 확인했다. **추가 예외(2026-12-23, push 전 R13 검사):** `docs/pilot/cron-worker-smoke.test.mjs`의 합성 카나리아 토큰 `CANARY_SECRET_ABC_123` 한 값만 허용한다(정확한 값 일치). 토큰이 로그에 남지 않음을 확인하려고 넣은 가짜 값이다. 이미 커밋(`cf94600`)되어 새 커밋으로 바꿔도 CI 범위 검사에 남고, 이력 재작성은 R32 검수 기록의 커밋 동일성(`5369838`)을 깨므로 값 예외로 처리했다.
- **V2 백엔드 비밀값 (2026-12-23, [D-028](DECISIONS.md)):** `PUSH_ENDPOINT_ENCRYPTION_KEY`, `DB_PASSWORD`, `VAPID_PRIVATE_KEY`(Web Push 서명 개인키), `CRON_TRIGGER_TOKEN`(32자 이상)은 호스팅 대시보드·Worker Secret으로만 주입한다. `VAPID_PUBLIC_KEY`는 브라우저 공개용이다. VAPID 키는 `docs/pilot/generate-vapid-keys.mjs`로 터미널에서만 생성하고 파일럿 종료 시 폐기한다. `VAPID_SUBJECT`에는 개인 이메일 대신 서비스 URL을 쓴다. 키 불일치·공개키 단독 설정·짧은 토큰은 기동 실패(fail-closed)이며 오류 메시지에 키 원문을 넣지 않는다.
- 한계: CI는 새 커밋 범위만 검사한다. 저장소 전체 이력 검사는 아직 수행하지 않았다(NOT RUN).

## 인증·권한

## 개인정보 처리

- v1에서는 방명록 작성자 이름을 수집하지 않았습니다. ([TS-05](archive/v1/troubleshooting.md#ts-05-익명-방명록인데-작성자-이름이-저장되고-조회됨))

### V2 기기 내 데이터 정책 (V2-P0-15, 기기 저장 확정 — 2026-12-21, [D-025](DECISIONS.md))

- 근거: AGENTS R19, PRD_V2 ONB-01·LTR-07~10·STY-05·COMMON-01, [SCREEN_DESIGN](design/SCREEN_DESIGN.md) §1·§3, [D-025](DECISIONS.md).
- 상태: **기기 저장 항목 6종([D-025](DECISIONS.md)) 및 조건부 7번째 키 `gureum_v2_notification`([D-027](DECISIONS.md)) 확정.** 서버 테이블(`push_subscriptions`, `reminder_deliveries`)은 Phase 3(`V2-P3-02`·`03`) 구현 완료(R32 2차 독립 재검수 대기).

#### 확정 기기 저장 항목 (`localStorage`, `gureum_v2_` 접두사, 서버 미전송)

| 항목 | 저장 키 | 값 | 저장 조건 | 삭제 |
| --- | --- | --- | --- | --- |
| 이름 | `gureum_v2_userName` | 사용자가 입력한 문자열(앞뒤 공백 제거, 코드 포인트 기준 20자) | 사용자가 "이 기기에 이름 기억하기"를 선택하고 이름을 입력한 경우에만. 빈 이름은 기본 호칭 `'친구'`로 저장하지 않음 | S02의 기억 해제·"저장된 이름 지우기", S10 전체 삭제 |
| 첫 방문 완료 표시 | `gureum_v2_firstVisitDone` | `true` | S01을 마치거나 건너뛰었을 때(소개 건너뛰기·"오두막으로"·Escape·첫 이야기 시작 포함). 이름 기억 여부와 무관하며 이름·마음 정보가 아님 | S10 전체 삭제 |
| 편지 기록 | `gureum_v2_letters` | `letterRecord[]` (`v2-letter-record.1`, `situationId`·`emotionId`·`stepId`·`doneAtLocalDate`·`paragraphs` 등 포함) | S07 편지 조합 시(정상 루틴·30초 모드). **위기 선택(`crisis`)·중단 루틴은 저장하지 않음** | S10 전체 삭제(확인 1회) |
| 다음 날 답장 기록 | `gureum_v2_replies` | `replyRecord[]` (`v2-reply-record.1`, `unlockLocalDate`·`openedAtLocalDate`·`bodyText` 등 포함) | S07 편지 조합 시 연결 생성, 열람 시 `openedAtLocalDate` 갱신(멱등). **미열람 답장(`openedAtLocalDate === null`)은 만료·자동 정리하지 않음**(`LTR-10`) | S10 전체 삭제(확인 1회) |
| 활동 요약 | `gureum_v2_activity` | `{ visitCount, doneCount, lastVisitLocalDate, nextSeq }` | 루틴 완료·`[해냈어]` 자기 보고 시 갱신. **완료율·연속 기록·미완료 횟수·공백 일수 필드는 두지 않음** | S10 전체 삭제(확인 1회) |
| 기기 설정 | `gureum_v2_prefs` | `{ reducedMotion }` (`boolean`) | 사용자가 전역 바 모션 줄임 토글을 눌렀을 때. **`soundEnabled`는 자동 재생 제한(`COMMON-01`) 준수를 위해 저장·자동 복원하지 않고 매 방문 꺼짐으로 시작** | S10 전체 삭제(확인 1회) |
| 알림 구독 관리 메타 *(조건부 7번째 키, [D-027](DECISIONS.md))* | `gureum_v2_notification` | `{ id, manageToken, remindTime, timeZone, active }` | 사용자가 `S10`에서 알림을 켤 때만 저장(일반 루틴·미사용 시 생성하지 않음). 이름·마음 데이터 미포함 | `S10` 알림 끄기(해지), `S10` 전체 삭제(확인 1회, best-effort 해지 포함) |

규칙·설계 근거([D-025](DECISIONS.md)):

- 저장소는 `localStorage`만 쓰고 접근은 `LocalStore`(`frontend/src/storage/localStore.js`)를 거친다. 쿠키·`sessionStorage`·IndexedDB는 쓰지 않는다. (근거: 추가 의존성·IndexedDB 비동기 복잡도 0, v1 키 `call_your_name_guestbook_v1`과 완전 격리, 역할별 키 분리로 부분 손상 시 해당 키만 기본값 복구)
- 저장소를 쓸 수 없는 환경(`QuotaExceededError`, 시크릿 모드, 저장소 차단, JSON 손상)에서는 예외로 중단하지 않고 메모리로 대체한다.
- 이름·마음 데이터는 서버로 보내지 않는다. 위 기기 저장 6종 모두 네트워크 요청·서버 로그·분석 이벤트에 넣지 않으며, 조건부 7번째 키(`gureum_v2_notification`)도 사용자가 `S10`에서 알림을 켜거나 변경·해지할 때만 관리 메타(`/api/v1/reminders`)로 전송하고 이름·마음 데이터는 포함하지 않는다(R19). 이름과 모든 본문은 `textContent`로만 화면에 넣는다.
- 이름 입력 화면은 실명·연락처 입력을 유도하지 않는다(R19).
- **보존 기간·용량 상한:** 사용자가 삭제하기 전까지 기기에 보관한다. `localStorage` 약 5MB 한도 초과를 막기 위해 편지·답장 쌍 기준 **최대 200통**(약 200~240KB, 5% 미만) 상한을 두고, 초과 시 **열람 완료된 가장 오래된 쌍부터** 정리한다(미열람 답장 보호).
- **전체 삭제(`S10`):** `[기기 저장 기록 지우고 첫 방문으로]` 클릭 시 **인라인 확인 단계 1회**(`"저장된 이름, 편지, 답장, 기록이 모두 지워져요. 되돌릴 수 없어요."` + `[정말 지우기]` / `[취소]`)를 거친 뒤 접두사 `gureum_v2_` 키만 삭제하고 메모리를 초기화해 S01로 이동한다(v1 키 보존).

#### 미확정 항목 · Phase 3 (`V2-P3-02`) 정책 반영 및 충돌 보고

- **서버 저장(`push_subscriptions`, `V2__create_push_subscriptions.sql`):**
  - `endpoint_ciphertext`, `p256dh_ciphertext`, `auth_ciphertext`는 AES-256-GCM(`PUSH_ENDPOINT_ENCRYPTION_KEY`)으로 암호화 저장한다.
  - `endpoint_hash`, `manage_token_hash`는 SHA-256 소문자 hex(64자)만 저장하며 원문은 저장·로그하지 않는다. 검증은 상수 시간 비교(`MessageDigest.isEqual`)를 사용한다.
  - 사용자 이름·고민·감정·편지·활동 기록 컬럼을 두지 않으며, API는 미승인/알 수 없는 JSON 필드를 `400 INVALID_INPUT`으로 거부한다(`fail-on-unknown-properties=true`).
  - `/api/v1/**`는 명시적 출처 CORS(와일드카드 `*` 미사용, `allowCredentials: false`), IP 기반 고정 윈도우 요청 제한(단일 인스턴스 기준, 클라이언트 IP 로깅 금지)을 적용한다.
  - **프록시 뒤 클라이언트 IP (G4, [D-028](DECISIONS.md)):** 기본 `FORWARD_HEADERS_STRATEGY=none`(헤더 무시). Render 등 프록시 뒤에서는 `native`로 Tomcat RemoteIpValve를 켜 사설·루프백 대역 홉만 신뢰하고 `X-Forwarded-For`를 오른쪽부터 해석한다. 클라이언트가 왼쪽에 넣은 위조 값은 키가 되지 않는다. 앞단이 공인 주소를 덧붙이는 경우의 정확도는 파일럿에서 확인한다.
  - **외부 푸시 전송 (G2, [D-028](DECISIONS.md)):** VAPID 키가 설정되면 페이로드를 RFC 8291 `aes128gcm`으로 암호화하고 RFC 8292 VAPID(ES256, `aud`=엔드포인트 origin, `exp` 12시간)로 서명한다. 푸시 서비스에는 `deliveryId` 등 내부 식별자를 보내지 않는다. VAPID 키가 없으면 로컬 가짜 서버(`PUSH_ALLOW_INSECURE_ENDPOINT=true`)에서만 평문을 허용하고, 그 외에는 네트워크 호출 없이 실패 처리한다.
  - **내부 발송 트리거 (G1, [D-028](DECISIONS.md)):** `/internal/dispatch/run`은 기본 비활성(404), Bearer 토큰 SHA-256 상수 시간 비교, CORS 미매핑, 응답·로그에 집계 정수만 남기고 토큰을 기록하지 않는다.
  - 로그에는 이벤트명·구독 UUID·`endpoint_hash` 앞 8자리·시각·시간대·상태 코드만 남긴다(QA11).
- **클라이언트 `fetch` 예외(`V2-P3-02`):** `frontend/src` 안에서 `fetch`는 `frontend/src/features/pushClient.js` **단 한 모듈**에서만 허용하며, 사용자가 `S10`에서 명시적으로 알림 조회·등록·변경·해지를 요청할 때만 호출한다. 이름·고민·감정·편지·활동 기록은 요청에 포함하지 않는다(정적 보안 테스트로 강제).
- **클라이언트 조건부 저장 키(`gureum_v2_notification`, 확정 — 2026-12-22 [D-027](DECISIONS.md)):** 사용자가 `S10`에서 알림을 켤 때만 `{ id, manageToken, remindTime, timeZone, active }`를 `LocalStore`에 저장하며(일반 루틴 이용 시 미생성), `S10` 전체 삭제(`clearAll()`) 시 함께 제거한다.
- **`NTF-05` vs `D-025` 충돌 해소(확정 — 2026-12-22 [D-027](DECISIONS.md)):** `D-025`(IndexedDB 미사용)를 유지하고 `PRD_V2 NTF-05`·`PLANNING_V2 §6`을 이름 없는 승인 고정 문구 기준으로 개정했다. `frontend/sw.js`는 서버 페이로드의 `name`/`body`를 무시하고 승인된 고정 문구 목록만 표시한다.
- **`V2-P3-03` 발송 워커 보안·로깅 제약 (구현 완료 — R32 2차 PASS 2026-12-23, 대상 `5ed71a4`):**
  - **최소 페이로드 (`NTF-05`, R19):** 워커가 푸시 서비스에 전송하는 페이로드에는 승인된 `messageCode`만 포함하며 사용자 이름·고민·감정·편지·활동 기록은 절대 넣지 않는다.
  - **`reminder_deliveries` 데이터 경계:** `endpoint`·`p256dh`·`auth` 원문·암호문과 사용자 마음 데이터를 복제하지 않는다(`subscription_id` FK만 참조). `failure_reason`은 고정 사유 코드만 저장한다.
  - **HTTP 클라이언트·워커 예외 원문 로깅 금지 (`QA11`, R19):** JDK `java.net.http.HttpClient` 예외(`IOException`, `HttpTimeoutException`, `ConnectException`)의 `getMessage()`에는 요청 대상 `endpoint` URL 원문이 포함될 수 있다. 워커는 예외 메시지와 스택 트레이스 원문을 로그·DB에 그대로 남기지 않고 고정 오류 코드(`CONNECT_ERROR`, `READ_TIMEOUT` 등)와 안전 이벤트(`event=delivery_decrypt_failed`, `event=delivery_item_error` + `errorType`)·`endpoint_hash` 앞 8자리(`endpointHashPrefix`)·`deliveryId`·`subscriptionId`·`httpStatus`만 기록한다.
  - **불명확 구간 처리 정책 확정 ([D-027](DECISIONS.md), 2026-12-22):** 외부 푸시 수락 후 응답·DB 기록 유실 구간(U1·U2)은 **결정안 A(송출 직전 `dispatch_started_at` 커밋 + 비재시도 `FAILED`/`OUTCOME_AMBIGUOUS_NO_RETRY` 격리 + 별도 계측)**로 확정했다([ARCHITECTURE §6](ARCHITECTURE.md#6-외부-푸시-수락-불명확-구간-분석-및-확정-정책-d-027-2026-12-22-사용자-승인)).

#### 정책 대비 구현 검증 (V2-P1-05 2026-12-18, V2-P2-04·R32 1차 수정 2026-12-21 갱신)

> 첫 두 행은 V2-P1-05 시점(키 2개) 기록이며 D-025 이후 허용 키는 6종이다. 현재 기준 검증은 아래 `V2-P2-04` 행을 따른다.

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 저장 키는 위 두 개뿐(V2-P1-05 당시, D-025 이후 6종으로 대체) | `node --test frontend/tests/firstVisitAndCabin.test.mjs`(허용 키 외 미저장·v1 키 보존) + 실제 Chrome `onboarding-cabin-check.html` | PASS |
| 이름을 비운 채 "기억" 체크 시 `'친구'` 미저장 | 같은 테스트 파일의 해당 항목(수정 전 코드에서 실패 확인 후 수정) | PASS |
| `frontend/src`에 `fetch`·`XMLHttpRequest`·`sendBeacon`·`WebSocket`·`EventSource`·쿠키·`sessionStorage`·IndexedDB 없음, `localStorage`는 `LocalStore`만 사용 *(V2-P3-02 갱신: `fetch`는 `features/pushClient.js` 단독 허용)* | `pushNotifications.test.mjs` 정적 보안 검사 (이전 V2-P1-05 시점 grep 0건) | PASS |
| (V2-P2-04) 저장 키는 D-025 허용 6종 이내(`userName`·`firstVisitDone`·`letters`·`replies`·`activity`·`prefs`), `soundEnabled`·고른 고민·감정 단어 미저장, v1 키 보존 | `routineFlow.test.mjs`·`routineMemoryAndReplies.test.mjs`(허용 키 검사)·`mailbox-replies.spec.mjs`(키 목록) · 실제 Chrome `browser-check.html` | PASS (결과: [TEST_REPORT](testing/TEST_REPORT.md)) |
| (V2-P2-04) `S10` 전체 삭제는 인라인 확인 1회 후에만 실행(취소·`Escape` 시 보존) | `firstVisitAndCabin.test.mjs`·`mailbox-replies.spec.mjs`·`onboarding-cabin-check.html` | PASS |
| (V2-P2-04) 새로고침 후에도 편지·답장·열람·`[해냈어]` 유지 | `mailbox-replies.spec.mjs`(`page.reload()`) | PASS |
| (R32 1차 수정) `S10` 전체 삭제 직후 새로고침 없이 메모리 `reducedMotion`이 OS 기본값, `soundEnabled`가 `false`로 돌아오고 전역 바(`aria-pressed`·`data-reduced-motion`)가 동기화됨 | `routineFlow.test.mjs`(신규 2건) + `mailbox-replies.spec.mjs`(삭제 직후 검사) | PASS |
| S01 이름 입력·완료, 전체 삭제 중 외부 요청 없음 | 개발자 도구 Network 탭 수동 확인 | NOT RUN |
| Playwright 요청 감시(첫 방문 → 이름 입력·기억 → 첫 이야기 → 오두막) | `frontend/tests/e2e/first-visit.spec.mjs`(2026-12-18, 데스크톱·모바일 에뮬레이션): 같은 출처 외 요청 0, GET 이외·본문 있는 요청 0, URL에 이름 없음 | PASS (S10 전체 삭제·후속 화면은 범위 밖, 로컬 서버 기준이며 배포 환경 미확인) |

## 안전 안내 연락처 출처 (V2-P0-06)

- 상태: **확정(2026-12-21, [D-024](DECISIONS.md)·[D-025](DECISIONS.md)).** 1차 공식 페이지 확인(2026-12-18, 에이전트) + 2차 사용자 확인(2026-12-21: 109 무료·119 긴급) + **3차 교차 검증(2026-12-21, 에이전트: `https://www.129.go.kr/etc/madlan` 내 공식 포스터 `madlan_pc.png` 직접 열람).** 안내 문구는 [SCENARIO "안전 경로"](design/SCENARIO.md#안전-경로-v2-p0-06-1차-확정-2026-12-21-d-024)에 있다.
- 원칙: S09에는 아래 "확인한 사실"에 있는 내용만 쓴다. "확인하지 못한 것"은 문구에 넣지 않는다(PRD_V2 SAFE-02, NFR-03).
- 확인 방식: 2026-12-18 공식 페이지 본문 열람 + 2026-12-21 사용자 확인 및 `129.go.kr/etc/madlan` 공식 이미지(`madlan_pc.png`, 보건복지부·한국생명존중희망재단·생명보험사회공헌재단) 직접 열람.

| 번호 | 확인한 사실 | 확인하지 못한 것 | 출처 | 페이지 표기일 · 확인일 |
| --- | --- | --- | --- | --- |
| 109 자살예방 상담전화 (`'마들랜'`) | 보건복지부 보도자료: 2024-01-01 `109` 개통. 정책브리핑: 24시간·비밀 보장(요약). **2026-12-21 사용자 확인: 전화 무료.** **2026-12-21 `129.go.kr/etc/madlan` 공식 포스터(`madlan_pc.png`) 직접 확인:** 자살예방 SNS 상담 `'마들랜'`, **365일·24시간 운영**, 접속 창구 3가지 — ① **문자메시지 `109`**(`* 문자메시지 발신 요금은 무료`), ② **카카오톡 채널 `'마들랜'`**(`* 데이터 이용에 따른 요금 발생 가능`), ③ **전용 앱 `'마들랜'`**(구글 플레이/앱스토어, 회원가입 후 이용, `* 데이터 이용에 따른 요금 발생 가능`) | 현재 번호 변경 여부(공식 페이지 `madlan_pc.png` 2026-12-21 HTTP 200 정상 제공 확인) | [보건복지부 보도자료](https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1479607&tag=&nPage=1), [정책브리핑 K-공감](https://www.korea.kr/news/policyNewsView.do?newsId=148954797), [보건복지상담센터 129 마들랜](https://www.129.go.kr/etc/madlan) | 2024-01-02 / 2025-11-18 / 직접 교차 검증 2026-12-21 |
| 1577-0199 정신건강 위기상담전화 | 보건복지부 페이지 제목 "정신건강 위기상담전화(1577-0199) 운영", "전국 동일번호 1577-0199, 국번 없이 129(보건복지콜센터)", 정신건강전문요원 등이 자살위기·정신건강 상담·지지·정보 제공·의료기관 안내, 가까운 기초·광역 정신건강복지센터(야간·공휴일 광역)로 연결 | **요금**: 공식 페이지에 미기재(사용자 확인 2026-12-21: 무료·시내요금·일반요금 의견 혼재) → **S09 문구에서 요금 표기를 생략한다.** **24시간 운영**: 본문 페이지에 명시 없음(검색 결과만 존재) | [보건복지부 정신건강 복지센터 및 정신건강상담전화 운영](https://www.mohw.go.kr/menu.es?mid=a10706040100) | 최종수정 2025-08-19, 사용자 확인 2026-12-21 |
| 119 긴급 | 109 보도자료에 "112 등의 긴급 출동" 언급. **2026-12-21 사용자 확인: 긴급 신고 문구 확인** | — | 사용자 직접 확인(`119.go.kr` 기준) | 2026-12-21 |
| 1388 청소년상담 *(S09 **제외**)* | 365일 24시간, 9~24세 및 부모·보호자, 전화·문자·카톡(2026-12-18·21 확인) | — | [정책브리핑](https://www.korea.kr/news/policyNewsView.do?newsId=148940556), [성평등가족부](https://www.mogef.go.kr/cc/ccy/cc_ccy_f001.do) | 2025-03-17 (제외 결정 2026-12-21) |

- **1388 제외 사유(문서 전용 · 화면 미표시, 2026-12-21 사용자 결정 [D-024](DECISIONS.md)):**
  1. 1388은 만 9~24세 청소년 중심 서비스로, V2 주요 대상(대학~첫 취업 전환기 청년 19~27세)의 후반부(25~27세)와 맞지 않는다.
  2. 전화 통화가 부담스러운 사용자를 위한 비대면(문자·카카오톡) 상담 출구는 **전 연령 대상인 109 `'마들랜'`**이 대신한다.
  3. 급한 순간 선택할 번호 수를 줄여 부담을 낮춘다(`PRD_V2 SAFE-02`가 요구하는 `109·1577-0199` 병기는 유지).
  4. **화면(S09)에는 1388 번호나 제외 사유를 표시하지 않는다.**
- 재확인 조건: `'마들랜'` 문구를 S09 코드에 넣기 직전, 출시 직전, 번호·운영 방식 변경 보도가 있을 때.
- 한계: 통화 연결·운영 상태를 실제로 걸어 확인하지 않았다. 문서 확인일 이후의 변경은 반영되지 않는다.

## 데이터 접근 제어 (RLS)
