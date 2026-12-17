# 진행 중인 작업

- 상태 값: `TODO` / `IN_PROGRESS` / `BLOCKED` / `DONE` (AGENTS.md R23)
- 검증 수준: L0~L3 (AGENTS.md R31). L3와 Phase 종료는 새 세션 독립 검수 필수(R32)
- `[사용자]`: 사용자가 결정·승인해야 하는 항목. 에이전트는 임의로 확정하지 않습니다.
- 작업 ID는 재사용하지 않습니다. 삭제된 V2-P0-03·13·14는 [phase-00 기록](../archive/v2/phase-00.md)에 사유가 있습니다.
- V2 Phase 0은 2026-12-17 종료했습니다(독립 검수 1차 REVISE → 2차 PASS, [TEST_REPORT](../testing/TEST_REPORT.md), 상세 [phase-00 기록](../archive/v2/phase-00.md)). V2-P0-23은 완료되어 이 목록에서 정리했습니다. V2-P0-08(캐릭터 신규 정의)도 2026-12-18 완료되어 정리했습니다([phase-01 기록](../archive/v2/phase-01.md), [CHARACTERS](../design/CHARACTERS.md) §5·§6). 성격·관계·말투 확정은 V2-P0-10으로 이관했습니다. V2-P0-11(캐릭터 그래픽)과 V2-P0-16(자산 권리 목록)도 2026-12-18 완료되어 정리했습니다([phase-01 기록](../archive/v2/phase-01.md), [RIGHTS](../assets/RIGHTS.md)). V2-P0-18(화면 목록·이동 경로)도 2026-12-18 완료되어 정리했습니다([SCREEN_DESIGN](../design/SCREEN_DESIGN.md)).

## 1. V2 Phase 1: 모듈화·장면 엔진·새 캐릭터·오두막

- 근거: [PRD_V2 §8](../planning/PRD_V2.md#8-phase별-구현-및-산출물), [PLANNING_V2 §7](../planning/PLANNING_V2.md#7-로드맵), [D-002](../DECISIONS.md)·[D-004](../DECISIONS.md)·[D-009](../DECISIONS.md)·[D-014](../DECISIONS.md)
- 완료 기준: 새 캐릭터로 오두막·첫 방문이 동작하고 장면 엔진이 스킵·중단·오두막(S02) 복귀를 지원한다. 아키텍처 초안, QA01 통과, 자원 해제(QA12) 확인. Phase 종료 독립 검수(R32).
- 착수 순서: V2-P1-01(D-015)과 V2-P1-03(`frontend/` 골격·장면 엔진) 완료([phase-01 기록](../archive/v2/phase-01.md)). 다음은 V2-P1-02(신규 문서 계층 등록 승인 후 작성)·V2-P1-07(V2용 Vercel 프로젝트 생성 `[사용자]`), 그리고 캐릭터 확정(V2-P0-08·11, 2026-12-18 완료)에 따라 V2-P1-04(2026-12-18 완료) 다음은 V2-P1-05 순으로 진행한다.
- 구현 도구: Antigravity (Phase 1부터). 인계는 이 문서, [CURRENT_STATE](../CURRENT_STATE.md), AGENTS.md 읽기 순서(3.3)를 따른다.

| ID | 작업 | 수용 기준 | 기록 위치 | 의존성 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| V2-P1-01 | v1 보존·V2 배포 구조 결정 `[사용자]` | 2026-12-17 결정: (A) V2용 새 Vercel 프로젝트가 `frontend/`를 배포하고 루트 `index.html`·기존 프로젝트는 그대로 둔다([D-015](../DECISIONS.md), D-002 일부 대체). 이 작업은 결정만 하며 운영 배포 변경이 없어 검증 수준을 L2로 조정했다. 운영 배포 영향이 있는 실행은 V2-P1-07(L3)로 분리 | `docs/DECISIONS.md` | — | L2 | DONE |
| V2-P1-02 | 실행 환경·배포·롤백 절차 문서 | 공통 환경(OS·Git·도구), 설치·실행·빌드·테스트 명령, 환경변수 이름, 포트, 배포 후 smoke test, 실패 시 롤백 절차. 저장 위치 정책(D-017): 도구별 D 위치와 설정 명령, C 사용량 점검 방법, Docker/WSL 디스크 이미지·PostgreSQL named volume 설정(D가 NTFS가 된 뒤). 환경 변수 변경은 사용자 승인 후 적용. 배포·롤백 절차는 D-015(A안) 기준으로 V2-P1-07과 함께 작성. 신규 문서는 AGENTS 3.2 계층 등록 승인 필요 | 신규 문서, 저장 위치는 D-017 | 배포 부분: V2-P1-07 | L1 | TODO |
| V2-P1-03 | `frontend/` 골격과 장면 엔진 | PRD §5.1 구조(`src/core·content·features·storage·audio`, `tests/`, `assets/`). v1 `SCENARIO_GRAPH`·`renderFSMNode` 방식을 데이터 주도 장면 엔진으로 이식(전면 재작성 아님). 노드 `type`·`next`·`onSkip` 참조 유효성 검증. 이름은 `textContent`로만 렌더(v1 L1258의 `innerHTML` 결함을 이월하지 않음). 샘플 경로 1개(v1 A 경로 대사 재사용)로 장면 전환·스킵·중단·오두막(S02) 복귀 확인. 화면 이동 시 타이머·리스너·오디오 해제(RTN-05). **검증(2026-12-17):** Node `node:test` 15/15 PASS, 정적 HTTP 서빙 5/5 PASS([TEST_REPORT](../testing/TEST_REPORT.md), [phase-01](../archive/v2/phase-01.md)); 실제 Chrome 수동 확인(`frontend/tests/manual/`, 구현 세션 외부) 24/24·좁은 화면 3/3 PASS, Safari·실기기·Playwright E2E는 NOT RUN(V2-P1-06 예정) | `frontend/`, `docs/ARCHITECTURE.md` | — | L2 | DONE |
| V2-P1-04 | 새 캐릭터 적용 | 확정된 `characters.js` 통합과 `characters.css` 분리(공용 defs, `prefers-reduced-motion`, 접근성 레이블). 같은 캐릭터를 한 화면에 여러 번 그려도 `id` 중복 없음. 단독 이미지 변환(Blob → Image → Canvas) 동작(IP-03). **검증(2026-12-18):** Node `node:test` 29/29 PASS(기존 15 + 신규 14: 원본과 그림 출력 동일 384조합·`extraClass` 필터·defs 동기화·안전 변환기 거부 15건·id 중복 없음·포즈 변환), 실제 Chrome 수동 확인(`frontend/tests/manual/character-check.html`) PASS(S02·장면 렌더, 문서 전체 id 중복 0, 필터 적용, 모션 보통/줄임 전환, 12개 이미지 변환 + defs 유무 픽셀 차이), 좁은 화면 390·360·320px PASS. **NOT RUN:** Safari·실기기, 시스템 `prefers-reduced-motion` 실제 설정, 스크린리더, Playwright E2E(V2-P1-06). 근거·대안은 [ARCHITECTURE](../ARCHITECTURE.md) "캐릭터 SVG 삽입", 결과는 [TEST_REPORT](../testing/TEST_REPORT.md), 통합 결과는 [CHARACTERS §6](../design/CHARACTERS.md#6-그래픽-자산-상태) | `frontend/src/content/`, `frontend/assets/characters.css`, `frontend/index.html`, `docs/assets/RIGHTS.md` | V2-P0-08·11(완료), V2-P1-03(완료) | L2 | DONE |
| V2-P1-05 | 오두막(S02)·첫 방문(S01) | ONB-01~04: 이름 치환, 이름 저장 없이도 진행, 오두막·친구 소개 건너뛰기, 서비스 성격 안내. S02는 메뉴 자리(이야기하러 왔어·그냥 쉬러 왔어·친구들의 이야기·우편함·설정·안전 안내)를 두되 기능은 후속 Phase. 이름 기억 선택·삭제(`storage/` 최소 래퍼). 재방문 시 S02에서 시작. 화면 이동은 [SCREEN_DESIGN](../design/SCREEN_DESIGN.md) §1·§3을 따른다: 모든 화면 전역 바의 "안전 안내"(S09 진입), S02 외 화면의 "오두막으로"·Escape, 첫 방문 판정 표시. **검증(2026-12-18):** Node `node:test` 35/35 PASS(기존 29 + 신규 6), 실제 Chrome 수동 확인(`frontend/tests/manual/onboarding-cabin-check.html`) 28/28·좁은 화면 390·360·320px PASS. 구현 후 분리 재검증(2026-12-18)에서 결함 1건(이름을 비운 채 "기억" 체크 시 기본 호칭 `친구` 저장)을 수정하고, S01 도입으로 깨진 기존 수동 확인 페이지 3개(`browser-check`·`character-check`·`narrow-check`)를 재방문 상태로 맞춰 24/37/3건 PASS 복구. **NOT RUN:** Safari·실기기·스크린리더·Playwright E2E(V2-P1-06). 저장 키 2종(`gureum_v2_userName`, `gureum_v2_firstVisitDone`)은 [SECURITY](../SECURITY.md)에 기록, S09는 V2-P0-06 확정 전 임시 화면. 결과는 [TEST_REPORT](../testing/TEST_REPORT.md), 상세는 [phase-01](../archive/v2/phase-01.md) | `frontend/`, `docs/design/SCREEN_DESIGN.md`, `docs/SECURITY.md` | V2-P1-03, V2-P1-04, V2-P0-18(완료) | L2 | DONE |
| V2-P1-06 | E2E 기본과 CI 연결 | QA01(첫 방문·이름 치환·새 캐릭터 렌더링)과 QA12 중 자원 해제 부분을 Playwright로 자동화하고 GitHub Actions에 연결. **Playwright는 새 의존성이라 승인 필요.** 테스트가 필수 검사가 되면 자동 머지 재검토 조건(D-008, backlog) 확인 | `frontend/tests/`, `.github/workflows/`, `docs/testing/` | V2-P1-05 | L2 | TODO |
| V2-P1-07 | V2용 Vercel 프로젝트 생성 `[사용자]` | 새 프로젝트에 저장소를 연결하고 Root Directory를 `frontend`로 설정한다. 기존 v1 프로젝트의 설정은 변경하지 않으며 생성 전후로 v1 주소 응답(`/`)이 같은지 확인한다. 환경변수는 이름만 문서에 기록하고 값은 저장소에 두지 않는다(R13). 롤백은 새 프로젝트 삭제·비활성화. 생성은 사용자가 수행하고 에이전트는 절차와 확인 항목을 제공한다. 실행 후 독립 검수(R32) | 배포·롤백 절차 문서(V2-P1-02) | V2-P1-03 | L3 | TODO |
| V2-P1-08 | D 드라이브 개발 환경 정리 `[사용자]` | (1) `FNM_DIR`을 `D:\dev\fnm`으로 정리, (2) 새 SSD를 NTFS로 포맷하고 교체 전에 미푸시 작업·방명록 백업 CSV를 보관, (3) 교체 후 `D:\dev` 복원과 `GRADLE_USER_HOME`·`PLAYWRIGHT_BROWSERS_PATH` 등 설정, (4) Docker Desktop 디스크 이미지 위치를 D로 변경. 수용: 설정값 확인 명령 결과와 C 여유 공간 전후 기록. 사용자 환경 변경이라 단계마다 승인 후 적용 | D-017 위치 표 | 새 SSD 교체(사용자) | L2 | TODO |

## 2. Phase 0에서 이관된 항목

각자의 "필요 시점" 전에 끝낸다. 형식은 이전과 같다.

| ID | 작업 | 수용 기준 | 기록 위치 | 의존성 | 필요 시점 | 검증 수준 | 상태 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V2-P0-04 | 근거 수치 원문 대조 | PLANNING_V2 부록 A의 언론 보도 수치를 원문 보고서와 대조, 불일치(예: 우울 유병률 8.8%/8.9%) 수정, 확인 일자 기록 | `docs/planning/PLANNING_V2.md` 부록 | — | 병행 | L1 | TODO |
| V2-P0-05 | 루틴 콘텐츠 초안 | 고민 축 6개의 상황 문장과 장면 약 10개(v1 A/B/C 포함), 장면별 감정 단어 3개 이상, 감정 단어 → 덜어내기 매핑, 한 걸음 후보, 편지·답장 조각(인사·상황·감정·응원·맺음), 무게별 응원 문구. PLANNING_V2 §4.4 점검표와 NFR-10(표현 금지) 통과. 확정은 `[사용자]` | `docs/design/SCENARIO.md` "V2 루틴 콘텐츠" | V2-P0-02 | Phase 2 착수 전 | L2 | TODO |
| V2-P0-06 | 안전 경로 설계 | 위기 선택지 문구, 기기 내 판별 규칙 도입 여부, 고정 안내 문구, 109·1577-0199·무료 공공 상담을 공식 출처로 재확인한 일자, 금지 표현 점검표(하늘나라·떠나다·올라가다·영원히·저 위에서 기다릴게 등 죽음·이별 연상 표현, PLANNING_V2 §4.8)과 어간 기준 금지어 목록·예외 규칙을 확정해 SCENARIO에 기록하고 QA21 자동 검사의 입력으로 쓴다. 확정은 `[사용자]` | `docs/design/SCENARIO.md` "안전 경로", `docs/SECURITY.md` | — | Phase 2 착수 전 | L2 | TODO |
| V2-P0-09 | 위로 대사 점검 | 곡 가사 인용·변형 문장 목록과 수정안. 수정 확정은 `[사용자]` | `docs/design/SCENARIO.md` | V2-P0-02 | Phase 2 착수 전 | L1 | TODO |
| V2-P0-10 | v1 장면 화자 재배정·축 연결 | v1 A/B/C 대사의 새 화자 매핑, 각 장면의 고민 축 연결(A 진로, B 일·돈, C 지침), 스킵 경로, 캐릭터별 성격·관계·말투 확정(V2-P0-08에서 이관, 2026-12-18 사용자 결정; 실제 대사를 쓰면서 정해 일관성을 확보), 확정은 `[사용자]` | `docs/design/SCENARIO.md`, `docs/design/INTERACTION_DESIGN.md` | V2-P0-08, V2-P0-09 | Phase 2 착수 전 | L2 | TODO |
| V2-P0-15 | 기기 내 데이터 정책 | 기기에 저장하는 항목 목록(이름·선택·편지·[해냈어]·설정), 보존·전체 삭제 방식, 서버로 나가는 데이터(알림 구독만) 목록, 네트워크 미전송 검증 방법. **진행(2026-12-18):** 이름·첫 방문 완료 표시 두 항목은 SECURITY에 확정(저장 방식·삭제·서버 미전송, 사용자 결정). 편지·선택 기록·[해냈어]·설정과 알림 구독 서버 항목은 미확정이며 Phase 2 착수 전 확정. 미전송 검증은 정적 검색만 수행하고 Network 탭 수동 확인은 NOT RUN(V2-P1-05 구현 후) | `docs/SECURITY.md` "개인정보 처리" | — | Phase 2 착수 전 | L2 | IN_PROGRESS |
| V2-P0-17 | 환경음·벽난로·호흡 사운드 후보 | 자체 제작 또는 권리 확인 후보의 제작 방식과 권리 상태 | `docs/assets/RIGHTS.md` | V2-P0-16 | Phase 2 착수 전 | L1 | TODO |
| V2-P0-19 | Web Push 지원 범위 확인 | iOS·Android·데스크톱 브라우저별 지원 조건(홈 화면 추가 등)을 공식 문서 기준으로 기록, 미지원 환경 안내 방안 | `docs/ARCHITECTURE.md` | — | Phase 3 착수 전 | L1 | TODO |
| V2-P0-20 | 무료 백엔드 호스팅 선택 | 예약 발송(상시 실행 또는 무료 스케줄러) 가능 여부와 발송 허용 오차(PRD_V2 NTF-02) 확정 포함. 조사: 에이전트(최신 공식 요금표 기준), 선택: `[사용자]`. 불가 시 F16 범위 재검토 | `docs/DECISIONS.md` | — | Phase 3 착수 전 | L2 | TODO |
| V2-P0-21 | 지인 테스트 측정 방식 `[사용자]` | 기본안: 서버 수집 없이 참여자 자기 보고·짧은 인터뷰(R19 충돌 없음). 익명 방문 신호 수집은 R19 영향·동의·보존 검토가 필요해 별도 결정, 참여 동의, D1·D7 산출 방법 | `docs/DECISIONS.md` | — | Phase 5 착수 전 | L2 | TODO |
| V2-P0-25 | 친구들의 이야기 초안 | 10~14편(편당 1분 이내), 편별 열림 순서, 응원 부탁 장면과 응원 문장 후보. PLANNING_V2 §4.4·§4.6 준수. 확정은 `[사용자]` | `docs/design/SCENARIO.md` "친구들의 이야기" | V2-P0-08 | Phase 4 착수 전 | L2 | TODO |
| V2-P0-26 | 발송 엔진 부하 측정 계획 `[사용자]` 도구 승인 | 합성 데이터 분포 가정(예: 21~23시 집중) 문서화, 가짜 푸시 서버·부하 생성 도구(k6 등) 선택안과 비용 0원 확인, 기준선 측정 절차. 새 의존성이므로 승인 필요 | `docs/DECISIONS.md` | — | Phase 3 착수 전 | L2 | TODO |
