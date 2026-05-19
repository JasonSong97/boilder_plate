# Architecture Decisions

## ADR-001: Backend-only repository

프론트엔드는 이 레포에 만들지 않는다. API 계약은 Swagger/OpenAPI로 공유하고, 프론트엔드는 추후 별도 레포에서 시작한다.

## ADR-002: Clean Architecture modular monolith

초기에는 단일 NestJS 프로세스로 운영하지만, 비즈니스 모듈은 `domain / application / infra / interface` 경계를 유지한다. 향후 MSA 분리 시 영향을 줄이기 위한 선택이다.

## ADR-003: Supabase Cloud only

Supabase는 관리형 Cloud Postgres로만 사용한다. Docker Compose에는 API 컨테이너만 두고, Supabase self-hosting 구성은 만들지 않는다.

## ADR-004: Custom JWT auth

인증 흐름은 NestJS 백엔드가 소유한다. Supabase Auth를 직접 사용하지 않으므로 프론트엔드는 Supabase를 몰라도 되고, 권한/결제/조직 같은 도메인 확장 시 백엔드 경계를 유지하기 쉽다.

## ADR-005: Tests are added around meaningful behavior

초기 세팅 단계에서는 의미 없는 빈 테스트를 만들지 않는다. 핵심 use-case와 위험도가 높은 인증/권한/DB 경로는 구현 직후 같은 PR 또는 후속 PR에서 테스트를 추가한다.
