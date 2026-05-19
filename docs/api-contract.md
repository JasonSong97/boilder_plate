# API Contract

이 문서는 초기 API 계약의 사람이 읽는 요약입니다. 실행 중인 서버의 최종 계약은 Swagger `GET /docs`를 단일 출처로 봅니다.

## Health

### GET /health

서버 프로세스 상태를 확인합니다.

Response `200`:

```json
{
  "status": "ok",
  "timestamp": "2026-05-19T00:00:00.000Z",
  "service": "backend-boilerplate"
}
```

### GET /health/db

Prisma를 통해 Supabase Cloud Postgres 연결 상태를 확인합니다.

Response `200`:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-05-19T00:00:00.000Z"
}
```

## Auth

### POST /auth/signup

Request:

```json
{
  "email": "user@example.com",
  "password": "strong-password",
  "name": "Jane Doe"
}
```

Response `201`:

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Jane Doe",
  "createdAt": "2026-05-19T00:00:00.000Z",
  "updatedAt": "2026-05-19T00:00:00.000Z"
}
```

### POST /auth/login

Request:

```json
{
  "email": "user@example.com",
  "password": "strong-password"
}
```

Response `200`:

```json
{
  "accessToken": "jwt"
}
```

### GET /auth/me

Header:

```txt
Authorization: Bearer <accessToken>
```

Response `200`:

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Jane Doe",
  "createdAt": "2026-05-19T00:00:00.000Z",
  "updatedAt": "2026-05-19T00:00:00.000Z"
}
```

## Error Shape

공통 에러 응답:

```json
{
  "code": "UNAUTHORIZED",
  "message": "Invalid credentials",
  "statusCode": 401,
  "path": "/auth/login",
  "timestamp": "2026-05-19T00:00:00.000Z"
}
```
