# V2 Phase 00

> AGENTS.md R25·R26 형식. 기존 기록은 덮어쓰지 않고 추가합니다.

- 기간: 2026-11-29 ~ 2026-12-17
- 목표: V2 착수 준비. v1 현황 정리, 서비스 재정의와 독립 IP 전환, P0 범위 승인, Phase 1 착수 조건 정리
- 상태: **종료**(2026-12-17). 독립 검수(R32): 1차 REVISE(대상 `ffeef8f`, 표현 금지 원칙의 PRD 추적 누락) → [D-016](../../DECISIONS.md) 반영 → 2차 **PASS**(대상 `cd1ab69`). 결과는 [TEST_REPORT](../../testing/TEST_REPORT.md)에 기록되어 있습니다.

## 작업

| 작업 ID | 변경 요약 | 주요 파일 | 결정 | 테스트 결과 |
| --- | --- | --- | --- | --- |
| V2-P0-01 | v1 `index.html` 구조 정리(상태 전환, FSM, 포토카드, 방명록, 사운드) | [ARCHITECTURE](../../ARCHITECTURE.md) "v1 현황" | — | 해당 없음(코드 근거 기록) |
| V2-P0-02 | A/B/C 장면 흐름·대사 목록화, 스토리보드 대조 | [SCENARIO](../../design/SCENARIO.md) | — | 해당 없음(코드 근거 기록) |
| 서비스 재정의 | 대상(대학~첫 취업 전환기 청년), 3분 루틴, 구체 상황 장면, 덜어내기, 응원 원칙, 편지·우편함·배웅, 안전 경로, 기기 내 저장, 알림으로 V2·V3 기획·PRD 전면 교체. 통계 4건·문헌 10편·유사 서비스 조사 | [PLANNING_V2](../../planning/PLANNING_V2.md) 부록, [PRD_V2](../../planning/PRD_V2.md), [PLANNING_V3](../../planning/PLANNING_V3.md), [PRD_V3](../../planning/PRD_V3.md) | [D-009](../../DECISIONS.md) (D-005·D-006 대체) | 표 열 개수·문서 링크 검사 이상 없음, CI `secret-scan` PASS (PR #10) |
| V2-P0-24 | 재방문 보강: 다음 날 도착하는 답장, 친구들의 이야기 | PLANNING_V2 §4.5·§4.6, PRD_V2 | [D-011](../../DECISIONS.md) | 문서 검사 동일 |
| V2-P0-07 | 서비스 제목 「구름에 기대」, 구름 위 쉼터를 지키는 강아지 3총사(반짝이·포근이·토닥이), 헤일로 없음, 죽음·이별 연상 표현 금지 | [CHARACTERS](../../design/CHARACTERS.md) | [D-012](../../DECISIONS.md) | 동일 제목·앱 웹 검색 미발견, 상표(KIPRIS) NOT RUN |
| 백엔드 심화 | F16 알림을 정시 발송 엔진과 로컬 부하 측정(NTF-08~12, QA16~18, NFR-09)으로 확장, 선착순·한정판 미도입 | PLANNING_V2 §6.1, PRD_V2 | [D-013](../../DECISIONS.md) | 측정 전(목표 수치 없음) |
| V2-P0-22 | P0 범위 승인, 점검선 2개(Phase 2 최소 흐름, Phase 3 마감 판단) | PLANNING_V2 §7, PRD_V2 §8 | [D-014](../../DECISIONS.md) | 해당 없음 |
| 독립 검수 1차 반영 | 죽음·이별·무지개다리 연상 표현 금지를 PRD_V2 NFR-10(요구사항)과 QA21(자동 검사 + 점검표)로 연결, V2-P0-06이 어간 기준 금지어 목록을 확정 | PRD_V2 §6·§7, PLANNING_V2 §4.8, [CHARACTERS](../../design/CHARACTERS.md) §2 | [D-016](../../DECISIONS.md) | 요구사항·QA 연결 검사(QA 없는 요구사항 0개), 표·링크 검사 이상 없음 |
| V2-P0-23 | Phase 0 인계: 이 기록 작성, active.md를 Phase 1 작업과 이관 항목으로 재구성, CURRENT_STATE 갱신, 독립 검수 수행·지적 반영 | [active.md](../../tasks/active.md), [CURRENT_STATE](../../CURRENT_STATE.md), [TEST_REPORT](../../testing/TEST_REPORT.md) | [D-010](../../DECISIONS.md), [D-016](../../DECISIONS.md) | 독립 검수 1차 REVISE → 2차 PASS. QA21 실제 콘텐츠 검사는 NOT RUN(Phase 2·4 예정) |
| V2-P0-12 | 운영 방명록 백업: 사용자가 2026-11-23 백업 완료(CSV 5행, 저장소 밖 보관) | [CURRENT_STATE](../../CURRENT_STATE.md) | [D-010](../../DECISIONS.md) | 파일 존재만 확인, 운영 DB 일치 여부 미검증 |
| 문서 정리 | AGENTS R19를 현재 데이터 항목 기준으로 갱신(보호 범위 축소 없음), 기획·PRD 절 순서 정리, Phase 0 완료 기준 축소 | AGENTS.md, README.md, [DECISIONS](../../DECISIONS.md) | [D-010](../../DECISIONS.md) | 링크·앵커 검사 이상 없음 |

### 삭제된 작업

| 작업 ID | 삭제 사유 | 근거 |
| --- | --- | --- |
| V2-P0-03 | v1 기준선 수동 테스트: v1은 이미 실기기·실사용자로 검증되었고 보존 대상이며 비교할 V2 코드가 없음 | 사용자 지적 2026-12-17, [D-010](../../DECISIONS.md) |
| V2-P0-13·14 | v1 DB 스키마 대조·공개 쓰기 경로 확인: V2는 방명록을 쓰지 않고 새 테이블만 만듦 | 사용자 결정 2026-12-17, [D-010](../../DECISIONS.md) |

## 이관된 항목 (Phase 1 이후 수행)

V2-P0-04·05·06·08·09·10·11·15·16·17·18·19·20·21·25·26은 필요 시점과 함께 [active.md](../../tasks/active.md)로 이관했습니다. 그중 V2-P0-11(캐릭터 그래픽)은 진행 중이며 Gemini 2차 초안의 계약 조건 검수는 통과했고 날개·소품·쿠션 수정이 남았습니다([CHARACTERS](../../design/CHARACTERS.md) §5). (이후 2026-12-18에 V2-P0-08·11·16이 완료됐습니다. [phase-01 기록](phase-01.md), [CHARACTERS §6](../../design/CHARACTERS.md#6-그래픽-자산-상태))

## 잔여 위험

- 근거 통계 수치는 언론 보도 기준이며 원문 대조 전(V2-P0-04)
- 서비스 제목 상표(KIPRIS) 확인 NOT RUN, 유사 영역 앱 "구름모드"와의 혼동 여부 출시 전 재검토
- V3 태그 기반 AI는 AGENTS R19와 충돌하므로 V3 착수 전 R19 개정 승인 필요
- 알림은 무료 예약 발송 호스팅과 iOS Web Push 제약 확인 전(V2-P0-19·20). 부하 측정은 로컬 합성 데이터이며 운영 규모 성과가 아님
- 3분 루틴 형식 자체의 효과 근거는 없음. 효과를 주장하지 않고 지인 테스트로 재방문만 검증
- v1을 `frontend/`로 옮기거나 Vercel 설정을 바꾸면 운영 v1이 중단될 수 있음(2026-12-17 [D-015](../../DECISIONS.md)로 이동·설정 변경 없이 해소)
- V2 일정 추정 없음. Phase 1의 실제 소요를 본 뒤 추정
- 표현 금지 자동 검사(QA21)는 실제 콘텐츠가 생기는 Phase 2·4 전까지 NOT RUN
