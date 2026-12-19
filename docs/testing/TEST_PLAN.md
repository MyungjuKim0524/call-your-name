# 테스트 계획

## 범위

V2 테스트 ID(QA01~QA21)와 요구사항 연결은 [PRD_V2 §7](../planning/PRD_V2.md#7-테스트-및-출시-게이트)을 기준으로 한다. 이 문서는 Phase별 실행 계획을 채워 나간다.

## 환경

- 단위·통합: Node.js 내장 `node:test`, `node --test frontend/tests/*.test.mjs` (추가 의존성 없음)
- 브라우저 E2E(V2-P1-06, [D-018](../DECISIONS.md)): `frontend/tests/e2e/`의 Playwright(`@playwright/test` 1.65.2 고정). 설치된 Google Chrome(`channel: "chrome"`)을 쓰고 `frontend/`를 `server.mjs`로 127.0.0.1에 서빙한다. 실행은 `cd frontend/tests/e2e && npm ci --ignore-scripts && npx playwright test`. 프로젝트는 `desktop`(Desktop Chrome)·`mobile`(Pixel 7 에뮬레이션), 재시도 없음 V2-P1-09에서 `cabin-background.spec.mjs`(배경 렌더·글자 대비·모션 줄임·좁은 화면)를 추가했다.
- CI: `.github/workflows/ci.yml`의 `frontend-tests`(`ubuntu-24.04`). GitHub Actions 38/38 PASS(PR #20, 1회). 필수 검사 지정은 미정(D-008)
- 범위 밖(NOT RUN): Safari·Firefox·실기기·스크린리더

## 테스트 케이스

| ID | 항목 | 절차 | 기대 결과 |
| --- | --- | --- | --- |
| QA01 | 첫 방문·이름 치환·새 캐릭터 렌더링 | `first-visit.spec.mjs`: 이름 입력·비움·태그 모양 입력, 기억 선택·삭제, 건너뛰기, S09 왕복, 요청 감시, 320~390px | 인사에 이름이 글자로만 치환, 저장은 허용 키만, 캐릭터 3종 렌더·id 중복 없음, 외부 요청 0, 가로 넘침 없음 |
| QA12(자원 해제) | 화면 반복 이동 후 자원 누수 없음 | `resource-release.spec.mjs`: 장면·메뉴 왕복 후 CDP DOM 카운터·타이머·rAF·오디오 노드 비교 | 문서·리스너·노드·타이머·rAF가 기준선과 같고 남는 오실레이터 0 |
| QA12(모션·소리) | 모션 줄임·소리 토글 | 같은 파일: 버튼 토글, `reducedMotion: reduce` 에뮬레이션 | 문서 `data-reduced-motion`·버튼 표시 반영, 소리 끔 상태에서 소리 생성 0 |
