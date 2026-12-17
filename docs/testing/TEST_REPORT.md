# 테스트 결과

| 날짜 | 범위 | 결과 | 비고 |
| --- | --- | --- | --- |
| 2026-12-17 | V2 Phase 0 독립 검수 (R32) | 1차 REVISE → 2차 PASS | 대상 커밋 `ffeef8f` → `cd1ab69`, QA21 실제 콘텐츠 검사는 Phase 2·4 예정(NOT RUN) |
| 2026-12-17 | V2-P1-03 `frontend/` 골격·장면 엔진·자원 해제 | PASS (단위·통합 15/15, 정적 HTTP 서빙 5/5) | 실브라우저 Playwright E2E는 V2-P1-06 의존성 승인 전 NOT RUN |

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
