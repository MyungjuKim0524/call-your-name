# 보안

## 비밀 값 관리

- 정책: AGENTS.md R13. 비밀값은 코드·문서·커밋에 넣지 않고 `.env.example`에는 변수명만 둔다.
- 자동 검사: `.github/workflows/ci.yml`의 `secret-scan` 작업이 main 대상 PR과 main push마다 새 커밋 범위를 gitleaks(v8.30.1, 체크섬 고정)로 검사한다. main 브랜치 보호 규칙의 필수 검사이므로 실패하면 머지할 수 없다([D-008](DECISIONS.md)).
- 워크플로 권한: `contents: read`만 부여하고 GITHUB_TOKEN 쓰기 권한·저장소 secrets를 사용하지 않는다. 외부 Action은 커밋 SHA로 고정한다.
- 예외(`.gitleaks.toml`): Supabase publishable key(`sb_publishable_…`)만 허용한다. 브라우저 공개용으로 설계된 키이며 데이터 접근은 RLS로 통제한다. v1 `index.html`에 포함되어 있다. secret key(`sb_secret_…`)와 서비스 키는 예외가 아니다. 예외를 추가하려면 이 절에 이유를 먼저 기록한다.
- 한계: CI는 새 커밋 범위만 검사한다. 저장소 전체 이력 검사는 아직 수행하지 않았다(NOT RUN).

## 인증·권한

## 개인정보 처리

v1에서는 방명록 작성자 이름을 수집하지 않았습니다. ([TS-05](archive/v1/troubleshooting.md#ts-05-익명-방명록인데-작성자-이름이-저장되고-조회됨))

## 데이터 접근 제어 (RLS)
