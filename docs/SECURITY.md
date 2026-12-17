# 보안

## 비밀 값 관리

- 정책: AGENTS.md R13. 비밀값은 코드·문서·커밋에 넣지 않고 `.env.example`에는 변수명만 둔다.
- 자동 검사: `.github/workflows/ci.yml`의 `secret-scan` 작업이 main 대상 PR과 main push마다 새 커밋 범위를 gitleaks(v8.30.1, 체크섬 고정)로 검사한다. main 브랜치 보호 규칙의 필수 검사이므로 실패하면 머지할 수 없다([D-008](DECISIONS.md)).
- 워크플로 권한: `contents: read`만 부여하고 GITHUB_TOKEN 쓰기 권한·저장소 secrets를 사용하지 않는다. 외부 Action은 커밋 SHA로 고정한다.
- 예외(`.gitleaks.toml`): Supabase publishable key(`sb_publishable_…`)만 허용한다. 브라우저 공개용으로 설계된 키이며 데이터 접근은 RLS로 통제한다. v1 `index.html`에 포함되어 있다. secret key(`sb_secret_…`)와 서비스 키는 예외가 아니다. 예외를 추가하려면 이 절에 이유를 먼저 기록한다.
- 한계: CI는 새 커밋 범위만 검사한다. 저장소 전체 이력 검사는 아직 수행하지 않았다(NOT RUN).

## 인증·권한

## 개인정보 처리

- v1에서는 방명록 작성자 이름을 수집하지 않았습니다. ([TS-05](archive/v1/troubleshooting.md#ts-05-익명-방명록인데-작성자-이름이-저장되고-조회됨))

### V2 기기 내 데이터 정책 (V2-P0-15, 부분 확정)

- 근거: AGENTS R19, PRD_V2 ONB-01·LTR-08·STY-05, [SCREEN_DESIGN](design/SCREEN_DESIGN.md) §1·§3.
- 상태: **이름·첫 방문 완료 표시 두 항목만 확정**(사용자 결정 2026-12-18). 아래 "미확정 항목"은 Phase 2 착수 전에 확정하며, 그때까지 V2-P0-15는 IN_PROGRESS다. 확정되지 않은 항목은 저장하지 않는다.

#### 확정 항목

| 항목 | 저장 키 | 값 | 저장 조건 | 삭제 |
| --- | --- | --- | --- | --- |
| 이름 | `gureum_v2_userName` | 사용자가 입력한 문자열(앞뒤 공백 제거, 코드 포인트 기준 20자) | 사용자가 "이 기기에 이름 기억하기"를 선택하고 이름을 입력한 경우에만. 이름을 비워 두면 기본 호칭 '친구'는 저장하지 않는다 | S02의 기억 해제·"저장된 이름 지우기", 전체 삭제 |
| 첫 방문 완료 표시 | `gureum_v2_firstVisitDone` | `true` | S01을 마치거나 건너뛰었을 때(소개 건너뛰기·"오두막으로"·Escape·첫 이야기 시작 포함). 이름 기억 여부와 무관하며 이름·마음 정보가 아님 | 전체 삭제 |

규칙:

- 저장소는 `localStorage`만 쓰고 접근은 `LocalStore`(`frontend/src/storage/localStore.js`)를 거친다. 키는 접두사 `gureum_v2_`로 v1 키와 분리한다. 쿠키·`sessionStorage`·IndexedDB는 이 두 항목에 쓰지 않는다.
- 저장소를 쓸 수 없는 환경(사파리 프라이빗 모드 등)에서는 메모리로 대체하며 탭을 닫으면 사라진다. 이때 다음 방문은 첫 방문(S01)으로 처리한다.
- 서버로 보내지 않는다. 이름과 첫 방문 표시는 네트워크 요청·서버 로그·분석 이벤트에 넣지 않는다(R19). 이름은 `textContent`로만 화면에 넣는다.
- 이름 입력 화면은 실명·연락처 입력을 유도하지 않는다(R19).
- 전체 삭제(S10 "기기 저장 기록 지우고 첫 방문으로")는 접두사 `gureum_v2_` 키만 지우고 v1 키는 건드리지 않는다. 삭제 후에는 첫 방문 상태가 되어 S01로 이동한다(SCREEN_DESIGN §3 설정 행, 사용자 승인 2026-12-18). 현재 구현은 확인 절차 없이 바로 실행한다. 사용자는 브라우저의 사이트 데이터 삭제로도 지울 수 있다.
- 보존 기간: 만료 규칙 없이 사용자가 지울 때까지 남는다(`LocalStore` 구현 기준). 기간 정책은 나머지 항목과 함께 확정한다.

#### 미확정 항목 (Phase 2 착수 전 확정)

- 기기 저장: 편지·답장, 고른 상황·감정 선택 기록, [해냈어], 설정(소리·모션·알림 시각 표시). PRD_V2 LTR-08·STY-05는 기기에만 저장하고 전체 삭제 대상에 포함하도록 요구한다. 키·형식·보존 기간은 콘텐츠 구조가 정해진 뒤 이 표에 추가한다. 현재 소리·모션 설정은 저장하지 않고 메모리에서만 유지한다.
- 서버 항목: 알림 구독(PRD_V2 §5.2 `push_subscriptions`: endpoint·키·시각·시간대·관리 토큰 해시). Phase 3 설계에서 R19(endpoint·토큰 원문 로그 금지) 기준으로 확정한다.

#### 정책 대비 구현 검증 (V2-P1-05, 2026-12-18)

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 저장 키는 위 두 개뿐 | `node --test frontend/tests/firstVisitAndCabin.test.mjs`(허용 키 외 미저장·v1 키 보존) + 실제 Chrome `onboarding-cabin-check.html` | PASS |
| 이름을 비운 채 "기억" 체크 시 `'친구'` 미저장 | 같은 테스트 파일의 해당 항목(수정 전 코드에서 실패 확인 후 수정) | PASS |
| `frontend/src`에 `fetch`·`XMLHttpRequest`·`sendBeacon`·`WebSocket`·`EventSource`·쿠키·`sessionStorage`·IndexedDB 없음, `localStorage`는 `LocalStore`만 사용 | 정적 검색(`grep`), 코드 주석 외 0건 | PASS |
| S01 이름 입력·완료, 전체 삭제 중 외부 요청 없음 | 개발자 도구 Network 탭 수동 확인 | NOT RUN |
| Playwright 요청 감시 | V2-P1-06 범위에 포함할지 검토 | NOT RUN |

## 데이터 접근 제어 (RLS)
