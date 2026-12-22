# 실행·배포·롤백 (V2-P1-02)

> 작업 ID: V2-P1-02 (배포 부분은 V2-P1-07과 함께). 작성 2026-12-18. 이 문서는 **현재 프론트엔드(V2 Phase 1)** 기준이다. 백엔드·AI 서비스·Docker 항목은 해당 Phase에서 추가한다.
> 결정 근거는 [D-015](DECISIONS.md)(배포 구조)·[D-017](DECISIONS.md)(저장 위치)·[D-018](DECISIONS.md)(E2E), 구조는 [ARCHITECTURE](ARCHITECTURE.md), 보안은 [SECURITY](SECURITY.md)에 있다. 여기서는 반복하지 않고 연결한다.

## 1. 개발 환경

| 항목 | 확인한 값 (2026-12-18) | 비고 |
| --- | --- | --- |
| OS | Windows 11 | 셸은 PowerShell 또는 Git Bash |
| Git | 2.56.1 | `core.autocrlf=true`라 작업 폴더는 CRLF, 저장소는 LF |
| Node.js / npm | v24.22.3 / 11.19.1 | CI도 Node 24 (`ci.yml`) |
| Chrome | 159.x (로컬), 158.x (CI 러너) | E2E가 설치된 Chrome을 사용([D-018](DECISIONS.md)). 브라우저는 내려받지 않는다 |
| Python | 3.12.10 | 정적 서버 용도로만 선택 사용(아래). 필수 아님 |
| JDK·Gradle·Docker | 이 Phase에서 쓰지 않음 | Phase 3(백엔드)에서 추가. 저장 위치는 [D-017](DECISIONS.md) 표 |

V2 프론트엔드는 빌드 단계가 없다. 브라우저 네이티브 ES Modules·CSS를 그대로 서빙한다(`frontend/index.html`).

## 2. 실행·테스트 명령

저장소 루트에서 실행한다.

| 목적 | 명령 | 비고 |
| --- | --- | --- |
| 로컬 실행 | `node frontend/tests/e2e/server.mjs` 후 `http://127.0.0.1:4173/` | 의존성 없는 정적 서버. 포트는 `E2E_PORT`로 변경 |
| 로컬 실행(대안) | `python -I -m http.server 8080 --bind 127.0.0.1 --directory frontend` | 수동 확인 페이지가 쓰던 방식 |
| 단위·통합 | `node --test frontend/tests/*.test.mjs` | 추가 설치 없음. 2026-12-18 35/35 |
| 브라우저 E2E | `cd frontend/tests/e2e && npm ci --ignore-scripts && npx playwright test` | 처음 한 번만 `npm ci`. 워커 3·재시도 없음. 로컬에서 느릴 수 있음 |
| 빌드 | 해당 없음 | 빌드 도구 없음 |

CI는 `.github/workflows/ci.yml`의 `secret-scan`·`frontend-tests`가 main 대상 PR과 main push에서 실행한다. `secret-scan`·`frontend-tests` 둘 다 main 브랜치 보호의 필수 검사다([D-008](DECISIONS.md), [D-022](DECISIONS.md), 2026-12-20).

## 3. 환경변수

- **V2 프론트엔드가 쓰는 환경변수: 없음.** 브라우저에서 값을 읽는 설정이 없다. *(알림 API 연동 시 `<meta name="gureum-notification-api" content="">`를 명시적으로 채우기 전까지 백엔드 호출 0건 유지, `V2-P3-02`)*
- E2E 정적 서버만 `E2E_PORT`(선택, 기본 4173)를 읽는다.
- `.env.example`의 이름은 v1·후속 구성용이다: `SUPABASE_URL`, `SUPABASE_ANON_KEY`(v1), `BACKEND_PORT`, `FRONTEND_PORT`, `AI_SERVICE_PORT`, `AI_SERVICE_INTERNAL_TOKEN`, `LLM_API_KEY`(후속). 값은 저장소에 두지 않는다(R13).
- V2 Vercel 프로젝트에는 **환경변수를 등록하지 않는다.** 필요해지면 이름만 이 절에 추가하고 값은 Vercel 대시보드에서만 다룬다.

## 4. 배포 구조 ([D-015](DECISIONS.md))

| | v1 (기존) | V2 (새로 만듦) |
| --- | --- | --- |
| Vercel 프로젝트 | 기존 `call-your-name` | **새 프로젝트** `gureume-gidae` (V2-P1-07) |
| Root Directory | 저장소 루트(기존 설정 그대로) | `frontend` |
| 주소 | `https://call-your-name.vercel.app/` | `https://gureume-gidae.vercel.app` (프로젝트 이름 `gureume-gidae`, 2026-12-18 생성) |
| 배포 브랜치 | `main` | `main`(Production), PR은 Preview |
| 이 문서가 바꾸는 것 | **없음** | 신규 생성만 |

- 기존 v1 프로젝트의 설정·루트 `index.html`·`supabase/`는 변경하지 않는다.
- 같은 저장소를 두 프로젝트가 연결하므로 push마다 두 프로젝트가 빌드된다. 두 프로젝트가 같은 일일 배포 한도를 나눠 쓰는지는 측정 전이다([CURRENT_STATE](CURRENT_STATE.md) 미해결 위험).
- 기존 프로젝트가 저장소 루트를 서빙하므로 `/docs/…`, `/AGENTS.md`, `/frontend/…`가 v1 주소 아래에서도 200으로 열린다. D-015에서 수용했고 2026-12-18에 다시 확인했다(`AGENTS.md`·`docs/CURRENT_STATE.md`·`frontend/index.html` 모두 200).

## 5. V2 Vercel 프로젝트 생성 (V2-P1-07, 사용자 수행)

생성은 사용자가 대시보드에서 한다. 화면 문구는 Vercel이 바꿀 수 있어 아래는 항목 이름 기준이다.

### 5.1 생성 전: v1 기준값 (에이전트가 2026-12-18 10:51Z에 측정)

| 항목 | 값 |
| --- | --- |
| `GET https://call-your-name.vercel.app/` | `200 OK`, `Content-Type: text/html; charset=utf-8`, `Content-Length: 99913` |
| 본문 SHA-256 | `f86b6b2ebf070653c20356955b651153a1956779914059e48c1ae0732535564e` |
| 저장소 `index.html`과 일치 | 일치(같은 SHA-256, 99913바이트) |

비교용 명령: `curl -s https://call-your-name.vercel.app/ | sha256sum`

### 5.2 생성 절차

1. Vercel 대시보드에서 **Add New → Project**로 이 저장소(`call-your-name`)를 선택한다. **기존 프로젝트의 Settings는 열지 않는다.**
2. 프로젝트 이름을 정한다(주소에 쓰인다. 개인 정보가 들어가지 않는 이름).
3. **Root Directory**를 `frontend`로 지정한다.
4. **Framework Preset: Other**. Build Command·Install Command·Output Directory는 비워 둔다(빌드 없음).
5. **Environment Variables는 추가하지 않는다.**
6. 플랜은 Hobby(무료)다. 결제수단 등록이나 업그레이드를 요구하면 **중단**하고 알린다(R16).
7. Production Branch는 `main`. Deploy를 누른다.

### 5.3 생성 후 확인 (모두 통과해야 V2-P1-07 완료)

| # | 확인 | 기대 결과 |
| --- | --- | --- |
| 1 | v1 `/` 재측정 | 5.1과 같은 상태·길이·SHA-256 |
| 2 | 기존 v1 프로젝트 Settings의 Root Directory·Build 설정 | 생성 전과 같음(열어서 바꾸지 않고, 필요하면 읽기만) |
| 3 | V2 `/` | 200, 제목 `구름에 기대` |
| 4 | V2 `/src/main.js`, `/assets/styles.css`, `/assets/characters.css` | 200, JS는 `text/javascript` 계열 Content-Type |
| 5 | V2 `/docs/CURRENT_STATE.md`, `/AGENTS.md`, `/supabase/schema.sql`(모두 저장소 루트에만 있는 파일) | 404 (Root Directory가 `frontend`이므로 저장소 루트는 서빙되지 않음. 200이면 Root Directory 설정을 확인) |
| 6 | 브라우저에서 V2 주소 열기 | 첫 방문 화면(S01)이 뜨고, 이름 입력 → 첫 이야기 → 오두막 흐름이 동작 |
| 7 | 개발자 도구 Network 탭 | 같은 출처 외 요청 없음. `/favicon.ico` 404는 알려진 사항 |
| 8 | 환경변수 | 등록된 항목 0개 |

에이전트는 사용자가 V2 주소를 알려 주면 1·3~5를 `curl`로 확인한다. 2·6·7·8은 사용자 확인이 필요하다.

### 5.4 생성 결과 (2026-12-18 11:04Z, 에이전트 확인)

생성: 사용자, 프로젝트 이름 `gureume-gidae`, 주소 `https://gureume-gidae.vercel.app`.

| # | 확인 | 결과 | 근거 |
| --- | --- | --- | --- |
| 1 | v1 `/` 재측정 | **PASS** | 200, 99913바이트, SHA-256 `f86b6b2e…535564e`로 기준값과 동일 |
| 2 | 기존 v1 프로젝트 설정 불변 | **PASS(사용자 확인 2026-12-18)** | 대시보드에서 사용자가 확인. 응답 SHA-256 동일(1번)은 보조 근거 |
| 3 | V2 `/` | **PASS** | 200, `<title>구름에 기대</title>`, 2459바이트 |
| 4 | V2 정적 파일 | **PASS** | `/src/main.js`·`/src/core/lifecycle.js`·`/src/features/safetyGuide.js`·`/sw.js` 200 `application/javascript`, `/assets/styles.css`·`/assets/characters.css` 200 `text/css` |
| 5 | 저장소 루트 파일 비노출 | **PASS** | `/AGENTS.md`·`/docs/CURRENT_STATE.md`·`/supabase/schema.sql`·`/README.md` 모두 404 |
| 6 | 브라우저 첫 방문 흐름 | **PASS(자동 + 사용자 확인 2026-12-18)** | 헤드리스 Chrome 일회성 스크립트(저장소 미포함)로 S01 → 이름 치환 → 캐릭터 3종 → 첫 이야기 → 오두막 → 안전 안내 왕복 → 재방문 S02 전부 PASS, 페이지 예외 0 |
| 7 | 외부 요청 없음 | **PASS(자동 + 사용자 브라우저 확인 2026-12-18)** | 위 흐름에서 요청 40건 모두 같은 출처, GET 이외·본문 있는 요청 0, URL에 이름 없음, 4xx/5xx 응답 0(`/favicon.ico`는 브라우저가 따로 요청하는 것이라 이 계측에는 잡히지 않음) |
| 8 | 환경변수 0개 | **PASS(사용자 확인 2026-12-18)** | 대시보드에서 사용자가 확인 |

위 표는 구현 세션의 확인이다. 2026-12-20에 별도 세션에서 V2-P1-07의 R32 독립 검수를 완료했다(**PASS**). 대상 커밋, 운영 응답 비교, 브라우저 확인 및 한계는 [TEST_REPORT](testing/TEST_REPORT.md#v2-phase-1-종료-독립-검수-r32)에 기록했다.

배포에서 새로 알게 된 점:
- 사용자 브라우저 확인에서 v1의 오두막 배경과 BGM이 V2에 없음을 지적했다. 폐기 결정이 아니라 배정되지 않았던 빈틈이며 배경은 V2-P1-09, 음악은 V2-P0-17에서 다룬다([D-019](DECISIONS.md)).
- `frontend/` 안의 테스트 소스도 공개 주소로 열린다(`/tests/e2e/package.json`·`/tests/e2e/first-visit.spec.mjs` 200). 비밀값은 없으며(R13 검사) 현재 v1 주소 아래에서 문서 전체가 열리는 것과 같은 성격이라 수용 가능하다고 보지만 결정은 사용자 몫이다. 제외하려면 배포 설정(ignore 규칙)이나 폴더 이동이 필요하고 지금은 하지 않았다.
- 응답 헤더에는 Vercel 기본값(HSTS 등)만 있고 CSP·`X-Content-Type-Options`·`X-Frame-Options` 같은 보안 헤더 설정(`vercel.json`)은 없다. 필요 여부는 SECURITY에서 검토 전이다(NOT RUN).

## 6. 배포 후 smoke test

매 배포 후 최소 확인(1~3분):

1. `curl -s -o /dev/null -w "%{http_code}" <V2 주소>/` → 200
2. 브라우저에서 첫 방문(시크릿 창) → S01 → 이름 입력 → 첫 이야기 → 오두막
3. 재방문(같은 브라우저) → S02에서 시작
4. 전역 바 "안전 안내" → S09 → 돌아가기
5. v1 `/`의 SHA-256이 5.1과 같은지(v1을 바꾸는 변경이 없었다면)

배포 환경을 대상으로 한 자동 E2E는 저장소에 없다(NOT RUN). 현재 E2E는 로컬 정적 서버 기준이고, 2026-12-18에 일회성 스크립트로 배포 주소를 한 번 확인했다(5.4).

## 7. 롤백

| 상황 | 방법 | v1 영향 |
| --- | --- | --- |
| V2 배포가 잘못됨 | Vercel V2 프로젝트의 Deployments에서 이전 정상 배포를 Production으로 되돌린다(플랜별 제한은 확인하지 않음). 또는 문제 커밋을 `git revert`하는 PR을 main에 머지 | 없음 |
| V2 프로젝트 자체가 문제 | V2 프로젝트를 비활성화하거나 삭제한다 | 없음(별도 프로젝트) |
| v1이 변경된 것으로 보임 | 5.1 기준값과 비교 → 달라졌다면 직전 main 커밋의 `index.html`과 대조. v1 프로젝트의 이전 배포를 Production으로 되돌린다 | 해당 |
| 의존성·CI 문제 | `ci.yml`의 `frontend-tests`가 실패하면 필수 검사([D-022](DECISIONS.md))라 main 머지가 막힌다. 문제를 고치는 PR을 낸다. 일시적 장애로 급히 풀어야 하면 사용자 승인 후 보호 규칙의 필수 검사 목록에서 제거(롤백)한다 | 없음 |

롤백 후에는 5.3의 1·3번을 다시 확인한다. 이 절차는 실제 롤백을 실행해 본 적이 없다(NOT RUN).

## 8. 저장 위치(D-017) 현황

정책과 위치 표는 [D-017](DECISIONS.md)에 있다. 2026-12-18 현재 이 프로젝트에서 새로 C 드라이브에 만든 것은 없다: E2E는 설치된 Chrome을 쓰고 npm 캐시는 `D:\dev\npm-cache`다. `FNM_DIR`·SSD 교체·Docker/WSL 설정은 V2-P1-08(사용자)에서 다루며 아직 적용하지 않았다.

## 9. 미확인·후속

- 두 프로젝트의 일일 배포 한도 영향(측정 전)
- 보안 헤더(CSP 등)와 `frontend/tests/` 공개 노출 여부 결정(5.4)
- 배포 환경 대상 자동 smoke test(없음)
- 롤백 실행 검증(없음)
- 백엔드·AI 서비스·Docker 실행·배포·롤백은 Phase 3 이후 이 문서에 추가 (아래 §10에서 V2-P3-01 로컬 백엔드·Compose 범위 추가)
- 커스텀 도메인·기존 주소와의 연결은 출시 전에 별도 결정(D-015)

## 10. V2 백엔드·Compose 로컬 실행 (V2-P3-01)

> 기준: Spring Boot `4.2.0`(2026-12-22 공식 확정 — [DECISIONS D-027](DECISIONS.md#v2-p3-01-백엔드-주요-버전-선택-확정--2026-12-22-d-027)), Java `21` LTS(`eclipse-temurin:21-jdk-noble` → `21-jre-noble`), Gradle Wrapper `9.9.4`(SHA-256 검증 고정), PostgreSQL `17.6-alpine`, Flyway.

### 10.1 실행·테스트·빌드 명령

저장소 루트에서 실행한다. 호스트에 JDK·Gradle이 없어도 Docker만으로 실행할 수 있다.

| 목적 | 명령 | 비고 |
| --- | --- | --- |
| Compose 설정 검증 | `docker compose config --quiet` | 환경변수 치환·문법 점검 |
| 단위 테스트 (Docker) | `docker run --rm -e GRADLE_USER_HOME=/tmp/gradle -v "$PWD/backend:/workspace" -w /workspace eclipse-temurin:21-jdk-noble sh ./gradlew --no-daemon test` | 호스트 C: 캐시 미생성 |
| 이미지 빌드 | `docker compose build api` | 컨텍스트 `backend/`, 멀티 스테이지(`gureume-gidae-backend:local`), `api`·`worker` 공유 |
| 스택 기동 | `docker compose up -d --wait db api worker` | 기본 포트 `127.0.0.1:5432`(DB)·`127.0.0.1:8080`(API). 충돌 시 `POSTGRES_PORT`·`BACKEND_PORT` 지정 |
| 헬스 확인 | `curl -sf http://127.0.0.1:8080/api/health` | `{"status":"ok","mode":"api"}` (비밀값·DB 오류 원문 미노출) |
| 중지(데이터 유지) | `docker compose down` | named volume `postgres_data` 유지 |
| 초기화(로컬 데이터 삭제) | `docker compose down -v --remove-orphans` | 로컬 개발·테스트 전용. 운영 데이터 금지(R17) |

### 10.2 환경변수 계약 (백엔드·Compose)

- `.env.example`에 변수명과 안전한 예시만 둔다(실제 비밀값 커밋 금지, R13).
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`(기본 `5432`), `BACKEND_PORT`(기본 `8080`), `APP_MODE`(`api` 또는 `worker`), `SERVER_PORT`(기본 `8080`), `SPRING_FLYWAY_ENABLED`(`api`: `true`, `worker`: `false`), `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
- `V2-P3-02` 추가 환경변수: `PUSH_ENDPOINT_ENCRYPTION_KEY`(Base64 32바이트, 필수 — `application.properties` 기본값 없음/fail-closed, 로컬 Compose만 저엔트로피 플레이스홀더 사용), `VAPID_PUBLIC_KEY`(선택, 공개키만), `PUSH_ALLOW_INSECURE_ENDPOINT`(기본 `false`, 로컬 loopback 테스트 시에만 `true`), `CORS_ALLOWED_ORIGINS`(명시 출처 CSV, 와일드카드 `*` 미사용), `RATE_LIMIT_MAX_REQUESTS`(기본 `30`), `RATE_LIMIT_WINDOW_SECONDS`(기본 `60`).
- `V2-P3-03` 추가 환경변수(디스패치 워커): `DISPATCH_ENABLED`(기본 `true`), `DISPATCH_WORKER_ID`(비워 두면 `HOSTNAME` 기반 `worker-<HOSTNAME>` 최대 64자 생성, `HOSTNAME` 부재 시 `worker-local`), `DISPATCH_BATCH_SIZE`(기본 `50`), `DISPATCH_POLL_INTERVAL`(기본 `1s`), `DISPATCH_ALLOWED_WINDOW`(기본 `5m`), `DISPATCH_RETRY_MAX_WINDOW`(기본 `30m`), `DISPATCH_MAX_ATTEMPTS`(기본 `5`), `DISPATCH_HTTP_CONNECT_TIMEOUT`(기본 `3s`), `DISPATCH_HTTP_REQUEST_TIMEOUT`(기본 `10s`), `DISPATCH_FINALIZE_MARGIN`(기본 `5s`), `DISPATCH_LEASE_DURATION`(기본 `30s`, 필수 불변식 `lease > connect + request + margin`), `DISPATCH_MIN_BACKOFF`(기본 `2s`), `DISPATCH_MAX_BACKOFF`(기본 `60s`), `DISPATCH_FINALIZE_MAX_RETRIES`(기본 `3`), `DISPATCH_FINALIZE_RETRY_DELAY`(기본 `100ms`), `DISPATCH_MESSAGE_CODE`(기본 `daily.gentle.1`).
- 벤치마크(`ReminderDispatchBenchmarkIT`): `TEST_DB_URL`과 `RUN_DISPATCH_BENCHMARK=true`를 함께 지정해 실행. 다중 워커 로컬 스모크는 `docker compose up -d --build --wait --scale worker=2 db api worker`.
- 통합 테스트(`PushSubscriptionPostgresIT`): Compose `db` 기동 후 `--network call-your-name-phase3_default -e TEST_DB_URL=jdbc:postgresql://db:5432/gureum_dev`를 전달해 `gradlew test` 실행.
- `docker-compose.yml`의 기본 비밀번호는 **로컬 격리 개발 전용**이며 운영 환경에서는 사용하지 않는다.
- 기본 포트는 `127.0.0.1`에만 바인딩한다. **로컬 주의(2026-12-21 확인):** 개발 PC에서 호스트 PID `6372`가 `0.0.0.0:5432`·`[::]:5432`를 점유 중이므로 검증 시 `POSTGRES_PORT=15432`, `BACKEND_PORT=18080`으로 우회 실행했다(호스트 서비스 변경 없음).

### 10.3 Flyway 마이그레이션·롤백 원칙

- 스키마 변경은 `backend/src/main/resources/db/migration/V{n}__{desc}.sql`로 관리한다(`spring.jpa.hibernate.ddl-auto=validate`). `v1`의 `supabase/schema.sql`은 변경하지 않는다.
- `api` 컨테이너만 기동 시 마이그레이션을 실행하고(`SPRING_FLYWAY_ENABLED=true`), `worker`는 `api` healthy 이후 `SPRING_FLYWAY_ENABLED=false`로 기동한다.
- V1(`V1__init_baseline.sql`)은 부트스트랩 확인 테이블 `v2_bootstrap_marker`만 만든다.
- **롤백:** 앱 컨테이너는 이전 이미지 태그·커밋으로 되돌린다. DB 마이그레이션 롤백은 자동 `clean`이나 파괴적 `DROP`을 쓰지 않고, 로컬 격리 검증에서만 `docker compose down -v`로 초기화한다. 운영 스키마 롤백은 V2-P3-02/04에서 forward-fix 마이그레이션·백업 기준으로 확정한다.

### 10.4 CI 연동 (`backend-docker`)

- `.github/workflows/ci.yml`의 `backend-docker` job은 `backend/`, `docker-compose.yml`, `.github/workflows/ci.yml` 변경 시에만 `docker compose config --quiet`, `db` 선기동 후 동일 Compose 네트워크에서 실물 PG 17.6 단위·통합 테스트(`PushSubscriptionPostgresIT`·`ReminderDispatchPostgresIT`, 벤치마크 제외), 이미지 빌드·비루트(`10001:10001`)/도구 미포함 점검, `db`·`api`·`worker` 기동·헬스·Flyway V1~V3 `success='t'`·named volume·`worker` 기동 로그(`Worker mode started (bootstrap_marker=v2-p3-01,`)를 검증한다.
- 기존 필수 검사 `secret-scan`·`frontend-tests`([D-008](DECISIONS.md), [D-022](DECISIONS.md))는 변경하지 않았다. `backend-docker`의 main 필수 검사 지정 여부와 실제 GitHub Actions 러너 실행 결과는 PR 생성 후 확인한다(현재 NOT RUN).

### 10.5 저장 위치(D-017) 실측 현황 (2026-12-21)

- Docker Desktop `4.103.0` / Engine `29.10.2` 서버 정상 연결 확인.
- 실제 Docker 데이터 VHDX 경로: **`D:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx`** (4,289,724,416 B 확인, `D:\DockerData\DockerDesktopWSL\main\ext4.vhdx` 109,051,904 B). [D-017](DECISIONS.md) 표의 계획 경로(`D:\dev\docker`)와 경로·이름이 다르며 영구 설정은 변경하지 않았다.
- 호스트 `java`·`gradle` 미설치, `GRADLE_USER_HOME`·`JAVA_HOME`·`PLAYWRIGHT_BROWSERS_PATH`·`PIP_CACHE_DIR` 미설정, `FNM_DIR=C:\dev\fnm`. `C:\Users\kpsone\.gradle` 미생성 확인(Docker 컨테이너 내부에서만 빌드·테스트).
- PostgreSQL 데이터는 named volume(`call-your-name-phase3_postgres_data`, `/var/lib/postgresql/data`)을 사용하며 Windows 폴더 bind mount를 사용하지 않는다.
