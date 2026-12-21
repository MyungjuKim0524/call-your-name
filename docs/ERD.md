# ERD

> 기준: V2 Phase 3 (`V2-P3-01`·`V2-P3-02`), Flyway 마이그레이션 `backend/src/main/resources/db/migration/`.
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

### 후속 예정 테이블 (`V2-P3-02` 미구현)

- `reminder_deliveries` (`V2-P3-03`): `(subscription_id, kind, local_date)` UNIQUE, 임대·재시도·부분 인덱스·`EXPLAIN ANALYZE` 비교 대상.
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
        char endpoint_hash UK
        text endpoint_ciphertext
        text p256dh_ciphertext
        text auth_ciphertext
        varchar remind_time
        varchar time_zone
        boolean active
        varchar deactivation_reason
        timestamptz deactivated_at
        timestamptz expiration_time
        char manage_token_hash
        timestamptz created_at
        timestamptz updated_at
    }
```
