# 현재 상태

> 마지막 갱신: 2026-12-13

## 대상 버전·Phase

- **V2 Phase 0** (기준선·독립 IP·자산 권리·DB 정책): 진행 중 (V2-P0-01·02 완료)
- V3는 V2 이후 착수

## 버전별 상태

| 버전 | 상태 | 핵심 문서 |
| --- | --- | --- |
| v1 | 운영 중. 루트 `index.html` + Supabase 방명록, Vercel 배포. 실제 아티스트 곡에서 영감을 받은 비공식 팬메이드 | [archive/v1](archive/v1/) |
| v2 | 범위 재확정 완료(2026-12-13), 독립 IP 전환 예정, Phase 0 착수 전 | [PLANNING_V2](planning/PLANNING_V2.md) · [PRD_V2](planning/PRD_V2.md) |
| v3 | 범위 재확정 완료(2026-12-13), 개발 전 요구사항 | [PLANNING_V3](planning/PLANNING_V3.md) · [PRD_V3](planning/PRD_V3.md) |

## 완료

- 저장소 폴더·문서 구조 세팅 ([D-001](DECISIONS.md), [D-002](DECISIONS.md), [D-003](DECISIONS.md))
- V2·V3 범위 재확정 및 독립 IP 전환 결정 ([D-004](DECISIONS.md), [D-005](DECISIONS.md), [D-006](DECISIONS.md)). 세계관을 "무대 밖·무대 위"로 정리, 보류 기능은 [backlog](tasks/backlog.md)로 이동. 주요 선택의 이유와 기각한 대안은 [DECISIONS 결정 근거 상세](DECISIONS.md#결정-근거-상세-d-004--d-006)에 기록
- 운영 규칙 보강: 검증 수준 L0~L3·독립 검수·push 전 비밀값 검사·문서 상태 표기 도입 ([D-007](DECISIONS.md), AGENTS R13·R31·R32)
- CI `secret-scan`(gitleaks) 추가 및 main 브랜치 보호 적용, 자동 머지는 보류 ([D-008](DECISIONS.md), [SECURITY](SECURITY.md))
- AGENTS.md 경량화: 생명주기 표·작업 지시 형식을 [PROCESS.md](PROCESS.md)로 분리, 역할·목표·최종 제약 절 압축. 규칙(R01~R32)과 번호는 변경 없음
- V2-P0-01 `index.html` 현재 구조 정리 ([ARCHITECTURE.md v1 현황](ARCHITECTURE.md#v1-현황))
- V2-P0-02 A/B/C 장면 흐름·대사 목록화 및 `storyboard.md` 대조 ([SCENARIO.md](design/SCENARIO.md))

## 다음 작업

- [V2-P0-03](tasks/active.md) 기준선 수동 테스트
- [V2-P0-04](tasks/active.md) 서비스 제목·그룹 콘셉트 확정 `[사용자]` (V2-P0-03과 병행 가능)

## 차단 요소

- 없음 (사용자 결정이 필요한 항목은 [active.md](tasks/active.md)의 `[사용자]` 표시 참조)

## 미해결 위험

- `index.html`을 `frontend/`로 옮길 때 Vercel Root Directory를 함께 바꾸지 않으면 v1 운영 서비스가 중단됨 (D-002, [backlog](tasks/backlog.md))
- 기존 클라이언트의 Supabase 직접 공개 쓰기는 V2 서버 전환 후 제거 대상 (PLANNING_V2 §5)
- v1 캐릭터·제목이 실제 아티스트를 참조함. V2 화면·자산에 연상 요소가 남지 않도록 Phase 0 점검 필요 (D-004)
- 범위 재확정에 따라 V2·V3 일정 추정이 아직 없음. Phase 0에서 재추정
