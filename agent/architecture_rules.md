# Architecture Rules

이 프로젝트는 Clean Architecture 기반 MSA-ready Modular Monolith다.

## Layers

비즈니스 모듈은 다음 4계층을 가진다.

```txt
interface
  -> application
    -> domain

infra
  -> application/domain
```

## Domain

- 엔티티, 값 객체, 도메인 규칙을 둔다.
- NestJS, Prisma, HTTP, JWT, 외부 라이브러리에 의존하지 않는다.
- 순수 TypeScript로 유지한다.

## Application

- 유스케이스와 port interface를 둔다.
- 구현체가 아니라 port에 의존한다.
- Prisma, JWT, argon2 같은 구체 기술을 직접 호출하지 않는다.
- 유스케이스 이름은 `*.use-case.ts`로 끝낸다.

## Interface

- Controller, DTO, Guard, Strategy를 둔다.
- HTTP 입출력 변환과 인증 어댑터 역할만 한다.
- Controller에 비즈니스 로직을 쓰지 않는다.

## Infra

- Prisma repository 구현체, password hashing, token generation 같은 기술 세부사항을 둔다.
- Prisma 직접 호출은 `infra/persistence` 안에서만 허용한다.
- 구현체는 application port를 구현한다.

## Module Boundaries

- 다른 모듈의 `domain`, `infra`, 내부 DTO 직접 import를 피한다.
- 모듈 간 호출은 exported use-case 또는 public application port로만 한다.
- 한 DB 테이블은 한 모듈이 소유한다.
- 모듈 경계를 넘는 트랜잭션은 명시적으로 문서화한다.

## Trivial Module Exception

`health`처럼 도메인 개념이 없고 자체 영속 상태를 소유하지 않는 모듈은 단순 구조를 허용한다. 그래도 Prisma 직접 호출은 infra 쪽에 둔다.

## Forbidden

- 프론트엔드 코드 추가
- 모노레포, pnpm workspace, `packages/shared`
- Supabase self-hosting 또는 Docker Compose 포함
- 단순 `Controller -> Service -> Repository` 비즈니스 구조
- `domain` 또는 `application`에서 Prisma 직접 호출
- 요청받지 않은 대규모 리팩토링
