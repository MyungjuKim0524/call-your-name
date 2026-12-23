# API

> 정본 OpenAPI 3.1.0 명세: [`docs/openapi/v2-reminders-openapi.yaml`](openapi/v2-reminders-openapi.yaml)
> 기준: V2 Phase 3 (`V2-P3-02`), [PRD_V2 §5.3](planning/PRD_V2.md#53-api-계약-초안), [SECURITY](SECURITY.md)

## 공통

- Base URL: 로컬 `http://127.0.0.1:8080` (Compose 포트 변경 시 `BACKEND_PORT` 적용). V2 프론트는 `<meta name="gureum-notification-api" content="">` 또는 `bootstrapApp({ notificationConfig })`가 비어 있으면 백엔드 호출을 전혀 하지 않는다(QA04 유지).
- 인증: `PATCH`·`DELETE`는 등록/재등록 시 발급된 관리 토큰을 `Authorization: Bearer <manageToken>` 헤더로 전달한다. 서버는 SHA-256 해시(`manage_token_hash`)만 저장하고 상수 시간 비교(`MessageDigest.isEqual`)로 검증한다.
- 입력 엄격 검증: `additionalProperties: false` (`fail-on-unknown-properties=true`). 이름·고민·감정·편지 등 미승인 필드가 섞여 오면 `400 INVALID_INPUT`으로 거부한다.
- 오류 형식:
  ```json
  { "error": { "code": "INVALID_INPUT", "message": "Invalid reminder request" } }
  ```
  `400 INVALID_INPUT` / `401 UNAUTHORIZED` / `403 FORBIDDEN` / `404 NOT_FOUND` / `409 CONFLICT` / `429 RATE_LIMITED`(`Retry-After` 헤더 포함) / `500 INTERNAL_ERROR` / `503`.
- CORS: `/api/v1/**`에만 허용 출처 목록(`CORS_ALLOWED_ORIGINS`, 와일드카드 `*` 미사용, `allowCredentials: false`)을 적용한다.
- 요청 제한: `/api/v1/**`에 IP 기반 고정 윈도우 메모리 제한(`RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS`, 메모리 상한 정리 포함)을 적용한다. *(주의: 단일 인스턴스 기준. 다중 인스턴스 배포 시 공유 저장소 필요 — V2-P3-04 검토)*
- 로그 최소화: `endpoint`, `keys.p256dh`, `keys.auth`, `manageToken`, `Authorization` 원문과 사용자 이름·마음 데이터는 절대 로그에 남기지 않는다(`endpointHashPrefix` 앞 8자리만 사용).

## 엔드포인트

| 메서드 | 경로 | 인증 | 상태 코드 | 설명 |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | 없음 | `200`, `503` | 최소 상태 응답(`status`, `mode`). DB 예외 미노출 (`V2-P3-01`) |
| `GET` | `/api/v1/reminders/config` | 없음 | `200`, `429` | 공개 알림 설정(`pushEnabled`, `vapidPublicKey`). 비공개키 미포함 |
| `POST` | `/api/v1/reminders` | 없음 | `201`, `200`, `400`, `429`, `500` | 구독 등록(`201`) 또는 동일 `endpoint_hash` 재등록(`200`, 재활성화·토큰 회전) |
| `PATCH` | `/api/v1/reminders/{id}` | Bearer | `200`, `400`, `401`, `403`, `404`, `409`, `429` | 알림 시각(`remindTime`) 또는 IANA 시간대(`timeZone`) 변경. 비활성/만료 시 `409` |
| `DELETE` | `/api/v1/reminders/{id}` | Bearer | `204`, `400`, `401`, `403`, `404`, `429` | 즉시 해지(`active=false`, `deactivation_reason='UNSUBSCRIBED'`). 이미 해지 시 멱등 `204` |
| `POST` | `/api/v1/reminders/{id}/one-off` | Bearer | — | **P1 미구현** (특정 날짜 아침 1회 응원 예약, 본 작업 범위 밖) |
| `POST` | `/internal/dispatch/run` | Bearer(`CRON_TRIGGER_TOKEN`) | `200`, `401`, `404`, `409`, `503` | **내부 전용(브라우저 API 아님, CORS 미매핑).** 외부 Cron이 매분 발송 엔진 1회 실행을 요청(`V2-P3-04` G1, [D-028](DECISIONS.md)). 기본 비활성 → `404`. 본문 무시. `200` `{status, cycles, enqueued, dispatched, durationMs}`(집계 정수만), 토큰 불일치 `401`, 같은 인스턴스 실행 중 `409 skipped_in_flight`, 발송 비활성 `503 dispatch_disabled`, 엔진 오류 `503 error`(원문 미노출). 배치가 가득 차고 발송 한 건에 필요한 예산이 남아 있으면 반복. `CRON_TRIGGER_MAX_RUN_DURATION`(기본 20초)에서 경과 시간을 빼고 연결·요청 타임아웃과 완료 기록 여유 시간의 합을 확보할 때만 한 건씩 선점한다. 이미 시작한 DB 작업이나 결과 기록이 지연되면 응답 시간이 이 예산을 넘을 수 있다 |

- 구독 만료(`EXPIRED_404`, `EXPIRED_410`, `CLIENT_EXPIRED`)는 공개 HTTP 엔드포인트로 열지 않고 서비스 계층(`PushSubscriptionService.deactivateAsExpired`)에서 처리하며, `V2-P3-03` 발송 워커가 푸시 서비스의 404/410 응답 시 호출한다.
