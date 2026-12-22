# ERD

> 기준: V2 Phase 3 (`V2-P3-01`·`V2-P3-02`·`V2-P3-03`), Flyway 마이그레이션 `backend/src/main/resources/db/migration/`.
> v1 `supabase/schema.sql`(`guestbook`)은 변경·혼용하지 않는다. 이름·고민·감정·편지·활동 기록 테이블은 두지 않는다(AGENTS R19).

## 엔터티

### `v2_bootstrap_marker` (`V1__init_baseline.sql`, `V2-P3-01`)

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| `marker_key` | `VARCHAR(64)` | PK | 부트스트랩 키 (`baseline`) |
| `marker_value` | `VARCHAR(64)` | NOT NULL | 부트스트랩 값 (`v2-p3-01`) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT NOW() | 생성 시각 |

### `push_subscriptions` (`V2__create_push_subscriptions.sql`, `V2-P3-02`)

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | 구독 식별자 |
| `endpoint_hash` | `VARCHAR(64)` | NOT NULL, UNIQUE, 소문자 hex 64자 CHECK | SHA-256(`endpoint`) |
| `endpoint_ciphertext` | `TEXT` | NOT NULL | AES-256-GCM 암호화된 푸시 엔드포인트(`v1:<iv>:<ct>`) |
| `p256dh_ciphertext` | `TEXT` | NOT NULL | AES-256-GCM 암호화된 `keys.p256dh` |
| `auth_ciphertext` | `TEXT` | NOT NULL | AES-256-GCM 암호화된 `keys.auth` |
| `remind_time` | `VARCHAR(5)` | NOT NULL, `HH:mm` CHECK | 사용자 희망 알림 시각(24시간제) |
| `time_zone` | `VARCHAR(64)` | NOT NULL, 길이·문자셋 CHECK | IANA 시간대 ID(앱 계층에서 `ZoneId.getAvailableZoneIds()` 검증) |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | 활성 여부 |
| `deactivation_reason` | `VARCHAR(32)` | NULL / enum CHECK | `UNSUBSCRIBED`, `EXPIRED_404`, `EXPIRED_410`, `CLIENT_EXPIRED` |
| `deactivated_at` | `TIMESTAMPTZ` | NULL | 비활성화 시각 |
| `expiration_time` | `TIMESTAMPTZ` | NULL | 브라우저 `PushSubscription.expirationTime` |
| `manage_token_hash` | `VARCHAR(64)` | NOT NULL, 소문자 hex 64자 CHECK | SHA-256(`manageToken`) — 원문 미저장 |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT NOW() | 최초 등록 시각 |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT NOW() | 최종 갱신 시각 |

상태 불변 CHECK(`chk_push_subscriptions_active_state`):
- `active = TRUE`이면 `deactivated_at IS NULL AND deactivation_reason IS NULL`
- `active = FALSE`이면 `deactivated_at IS NOT NULL AND deactivation_reason IS NOT NULL`

부분 인덱스:
- `idx_push_subscriptions_active_time_zone` ON `push_subscriptions (active, time_zone, remind_time) WHERE active = TRUE`

### `V3` 적용 스키마 (`V3__create_reminder_deliveries.sql`, `V2-P3-03`)

> Flyway `V3` 마이그레이션으로 구현·실물 PostgreSQL 17.6 검증 완료(2026-12-22, R32 독립 검수 대기). 이미 적용된 `V1`·`V2` 파일은 수정하지 않고 `V3`에서 가산 변경했다.
> Hibernate 7.4 `ddl-auto=validate` 호환성(`V2-P3-02` 실측)에 따라 `CHAR(n)` 대신 `VARCHAR(n)`을 사용한다.

#### `push_subscriptions` 추가 컬럼 및 인덱스 (`V3` 확장)

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| `next_due_at` | `TIMESTAMPTZ` | NULL 허용(비활성 시 NULL) | 다음 `DAILY` 예약 발송 UTC 시각(`ZoneId` 계산). `active=TRUE`일 때 NOT NULL |
| `next_due_local_date` | `DATE` | NULL 허용(비활성 시 NULL) | `next_due_at`에 대응하는 구독자 로컬 날짜(`local_date`) |

- 상태 불변 CHECK(`chk_push_subscriptions_next_due_state`):
  - `(active = TRUE AND next_due_at IS NOT NULL AND next_due_local_date IS NOT NULL) OR (active = FALSE AND next_due_at IS NULL AND next_due_local_date IS NULL)`
  - `V3` 마이그레이션 적용 시 기존 `active = TRUE` 행을 먼저 백필한 뒤 CHECK를 추가한다. 세션 3B는 `PushSubscriptionService`(`POST`/`PATCH`/`DELETE`/`deactivateAsExpired`)와 `PushSubscriptionPostgresIT`(raw SQL 제약 테스트 및 `DELETE FROM reminder_deliveries` 선행 정리)를 함께 갱신한다.
- 대상 조회 부분 인덱스 (`NTF-11` 전후 `EXPLAIN ANALYZE` 비교 대상):
  - `idx_push_subscriptions_active_next_due` ON `push_subscriptions (next_due_at, id) WHERE active = TRUE`
  - **설계 근거:** 기존 `idx_push_subscriptions_active_time_zone (active, time_zone, remind_time)`만으로는 다수 시간대에 걸친 "지금 발송할 구독" 조회 시 전체 활성 행 스캔 또는 시간대별 다중 쿼리가 필요하고 자정/DST 경계 계산이 복잡해진다. `next_due_at`을 물질화(materialize)하면 단일 B-tree 범위 스캔(`WHERE active = TRUE AND next_due_at <= :now ORDER BY next_due_at, id LIMIT :batch FOR UPDATE SKIP LOCKED`)으로 `O(log N + K)` 조회가 가능하다.

#### `reminder_deliveries` (`V3__create_reminder_deliveries.sql`, `V2-P3-03`)

| 컬럼 | 타입 | 제약 | 설명 |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | 발송 시도 건 식별자 |
| `subscription_id` | `UUID` | NOT NULL, FK → `push_subscriptions(id)` | 대상 구독 (원문 endpoint/키/이름 미보관, R19) |
| `kind` | `VARCHAR(16)` | NOT NULL, CHECK (`'DAILY'`, `'ONE_OFF'`) | 발송 종류 (`V2-P3-03` 구현 범위는 `'DAILY'`, `'ONE_OFF'`는 P1 예약) |
| `local_date` | `DATE` | NOT NULL | 구독자 시간대 기준 발송 대상 날짜 |
| `scheduled_at` | `TIMESTAMPTZ` | NOT NULL | 예약 시각 `S(d)` (UTC). 5분 허용 오차·지연 `p50/p95/p99` 계산 기준 |
| `status` | `VARCHAR(16)` | NOT NULL, CHECK (`PENDING`, `CLAIMED`, `SENT`, `FAILED`, `EXPIRED`) | 발송 상태 (`PRD_V2 §5.2` 5상태 일치) |
| `attempts` | `INTEGER` | NOT NULL DEFAULT 0, CHECK (`attempts >= 0`) | 실제 HTTP 발송 시도 횟수 |
| `next_attempt_at` | `TIMESTAMPTZ` | NULL (`PENDING`일 때 NOT NULL) | 다음 선점·재시도 가능 시각 |
| `claimed_by` | `VARCHAR(64)` | NULL (`CLAIMED`일 때 NOT NULL) | 현재 임대 워커 식별자 (비식별 ID) |
| `lease_token` | `UUID` | NULL (`CLAIMED`일 때 NOT NULL) | 펜싱 토큰 (지연된 구 워커의 stale write 차단) |
| `lease_until` | `TIMESTAMPTZ` | NULL (`CLAIMED`일 때 NOT NULL) | 임대 만료 시각 (`now + lease_duration`) |
| `claimed_sub_updated_at` | `TIMESTAMPTZ` | NULL 허용 | 선점 시점 구독 `updated_at` 스냅샷(`R3` 조건부 404/410 만료 가드용) |
| `dispatch_started_at` | `TIMESTAMPTZ` | NULL | HTTP 송출 직전 시각(송출 전 크래시 vs 불명확 구간 U1·U2 구분용) |
| `first_attempted_at` | `TIMESTAMPTZ` | NULL (`SENT`일 때 NOT NULL) | 서버 최초 HTTP 발송 시도 시각 (`NTF-02` 예약 정확도 검증 기준) |
| `attempted_at` | `TIMESTAMPTZ` | NULL | 가장 최근 HTTP 발송 시도 시각 (`PRD_V2 §5.2`) |
| `completed_at` | `TIMESTAMPTZ` | NULL (종단 상태일 때 NOT NULL) | 종단 상태(`SENT`/`FAILED`/`EXPIRED`) 확정 시각 |
| `last_http_status` | `SMALLINT` | NULL | 마지막 푸시 HTTP 상태 코드 (`201`, `404`, `410`, `429`, `503` 등) |
| `failure_reason` | `VARCHAR(64)` | NULL | 고정 사유 코드만 저장(예외 원문·URL 금지): `UNSUBSCRIBED`, `EXPIRED_404`, `EXPIRED_410`, `CLIENT_EXPIRED`, `WINDOW_MISSED`, `HTTP_429`, `HTTP_5XX`, `CONNECT_ERROR`, `READ_TIMEOUT`, `RETRY_EXHAUSTED`, `PERMANENT_HTTP_4XX`, `OUTCOME_AMBIGUOUS_NO_RETRY` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT NOW() | 레코드 생성 시각 |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT NOW() | 최종 갱신 시각 |

핵심 제약:
- `uq_reminder_deliveries_sub_kind_date`: `UNIQUE (subscription_id, kind, local_date)` (`NTF-03` 중복 방지)
- `chk_reminder_deliveries_state_invariants`:
  - `status = 'PENDING'` → `next_attempt_at IS NOT NULL AND lease_token IS NULL AND lease_until IS NULL AND completed_at IS NULL`
  - `status = 'CLAIMED'` → `claimed_by IS NOT NULL AND lease_token IS NOT NULL AND lease_until IS NOT NULL AND completed_at IS NULL`
  - `status IN ('SENT', 'FAILED', 'EXPIRED')` → `lease_token IS NULL AND lease_until IS NULL AND completed_at IS NOT NULL AND (status <> 'SENT' OR first_attempted_at IS NOT NULL)`

부분 인덱스 (`NTF-11`·`QA18` 전후 `EXPLAIN ANALYZE` 비교 대상):
- `idx_reminder_deliveries_pending_due`: `ON reminder_deliveries (next_attempt_at, id) WHERE status = 'PENDING'`
- `idx_reminder_deliveries_claimed_lease`: `ON reminder_deliveries (lease_until, id) WHERE status = 'CLAIMED'`
  *(참고: `PENDING`과 `CLAIMED`를 별도 부분 인덱스로 분리해 `OR` 조건으로 인한 인덱스 무력화를 방지한다.)*
- `idx_reminder_deliveries_sub_pending`: `ON reminder_deliveries (subscription_id) WHERE status = 'PENDING'` *(해지 `DELETE` TX 시 대기 건 즉시 취소 조회용)*

### 후속 예정 테이블 (P1 미구현)

- `one_off_reminders` (P1): 특정 날짜 아침 1회 응원 예약용.

## 관계

```mermaid
erDiagram
    v2_bootstrap_marker {
        varchar marker_key PK
        varchar marker_value
        timestamptz created_at
    }

    push_subscriptions {
        uuid id PK
        varchar endpoint_hash UK
        text endpoint_ciphertext
        text p256dh_ciphertext
        text auth_ciphertext
        varchar remind_time
        varchar time_zone
        boolean active
        varchar deactivation_reason
        timestamptz deactivated_at
        timestamptz expiration_time
        varchar manage_token_hash
        timestamptz next_due_at "V3 예정"
        date next_due_local_date "V3 예정"
        timestamptz created_at
        timestamptz updated_at
    }

    reminder_deliveries {
        uuid id PK
        uuid subscription_id FK "V3 예정"
        varchar kind "UK(sub,kind,date)"
        date local_date "UK(sub,kind,date)"
        timestamptz scheduled_at
        varchar status
        int attempts
        timestamptz next_attempt_at
        varchar claimed_by
        uuid lease_token
        timestamptz lease_until
        timestamptz dispatch_started_at
        timestamptz first_attempted_at
        timestamptz attempted_at
        timestamptz completed_at
        smallint last_http_status
        varchar failure_reason
        timestamptz created_at
        timestamptz updated_at
    }

    push_subscriptions ||--o{ reminder_deliveries : "1:N (V3 예정)"
```
