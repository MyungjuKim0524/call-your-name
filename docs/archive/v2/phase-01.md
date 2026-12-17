# V2 Phase 01

> AGENTS.md R25·R26 형식. 기존 기록은 덮어쓰지 않고 추가합니다.

- 기간: 2026-12-17 ~ 진행 중
- 목표: `frontend/` 모듈화, 데이터 주도 장면 엔진, 새 캐릭터 적용, 오두막(S02)·첫 방문(S01), E2E 기본·CI 연결, V2용 Vercel 프로젝트 생성
- 상태: **진행 중** (V2-P1-01·V2-P1-03 완료)

## 작업

| 작업 ID | 변경 요약 | 주요 파일 | 결정 | 테스트 결과 |
| --- | --- | --- | --- | --- |
| V2-P1-01 | v1 보존·V2 배포 구조 결정(A안: 별도 Vercel 프로젝트가 `frontend/` 배포, 루트 `index.html`·v1 프로젝트 무변경) | [DECISIONS](../../DECISIONS.md) | [D-015](../../DECISIONS.md) | 해당 없음(결정 작업, 실행은 V2-P1-07로 분리) |
| V2-P1-03 | PRD §5.1 구조(`src/core·content·features·storage·audio`, `assets/`, `tests/`, `index.html`, `sw.js`) 골격 생성. 데이터 주도 장면 엔진(`SceneEngine`), 그래프 참조 유효성 검증(`validateScenarioGraph`), 화면별 자원 해제(`ResourceScope`, `NavigationController`, `AudioManager`), `textContent` 전용 렌더러(v1 L1258 `innerHTML` 결함 비이월), 샘플 경로(v1 A 대사 재사용 + V2 캐릭터 역할 임시 연결) 구현 및 아키텍처 초안 기록 | `frontend/`, [ARCHITECTURE](../../ARCHITECTURE.md) | [D-002](../../DECISIONS.md), [D-004](../../DECISIONS.md), [D-012](../../DECISIONS.md), [D-015](../../DECISIONS.md) | [TEST_REPORT](../../testing/TEST_REPORT.md) — Node 내장 단위·통합·정적 보안 테스트 15/15 PASS, 정적 HTTP 서빙 5/5 PASS, 실브라우저 E2E NOT RUN(V2-P1-06 예정). 구현 세션 외부 실제 Chrome 수동 확인 24/24·좁은 화면 3/3 PASS(NOT RUN: Safari·실기기·Playwright) |

## 잔여 위험

- 실브라우저(데스크톱·모바일 Safari/Chrome)에서의 화면 렌더링·터치·Web Audio 재생 확인은 아직 NOT RUN (Playwright 의존성 승인 후 V2-P1-06 및 수동 확인 필요)
- `frontend/src/content/characters.js`는 V2-P0-08·11 확정 전 임시 텍스트 자리표시자 상태이며, V2-P1-04에서 확정 SVG로 교체 필요
- `frontend/src/content/sampleScenario.js`는 v1 A 경로 대사를 검증용으로 임시 재사용한 상태이며, 최종 대사 점검·화자 재배정(V2-P0-09·10) 완료 전 출시용으로 사용하지 않음
- V2-P1-02(실행 환경·배포·롤백 문서)는 신규 문서의 AGENTS 3.2 계층 등록 승인과 V2-P1-07(Vercel 프로젝트 생성)이 필요함
- 화면 전환 시 포커스를 옮기지 않아 키보드·스크린 리더 사용자에게 불편할 수 있음. V2-P1-05에서 COMMON-03과 함께 점검
- 이름 상한 20자는 UTF-16 코드 단위 기준이라 이모지가 반으로 잘릴 수 있고, v1(10자)보다 큼. 이름 입력 규칙을 V2-P1-05에서 정리
- 실제 브라우저 확인용 `frontend/tests/manual/*.html`은 Playwright E2E(V2-P1-06)로 대체되면 제거
