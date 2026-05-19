# Backend Boilerplate

NestJS + Prisma + Supabase Cloud 기반의 백엔드 전용 스타터 보일러플레이트입니다. 프론트엔드는 이 레포에 만들지 않고, 추후 별도 레포로 분리하는 전제를 둡니다.

## Stack

- TypeScript, NestJS
- Prisma ORM
- Supabase Cloud Postgres
- 자체 JWT auth
- Swagger / OpenAPI
- Docker, Docker Compose
- GitHub Actions CI/CD

## Architecture

비즈니스 모듈은 Clean Architecture 기반의 `domain / application / infra / interface` 4계층 구조를 따릅니다.

```txt
interface ──┐
            ├──► application ──► domain
infra ──────┘
```

핵심 규칙:

- Prisma 직접 호출은 `infra/persistence` 안에서만 합니다.
- Controller에는 비즈니스 로직을 두지 않습니다.
- 유스케이스는 `application/use-cases/*.use-case.ts`에 둡니다.
- 모듈 간 internal 파일 직접 import를 피하고 public application 경계로만 통신합니다.
- Supabase는 Cloud 관리형만 사용하며 Docker Compose에 포함하지 않습니다.

상세 규칙은 [AGENTS.md](AGENTS.md)와 [docs/backend-boilerplate-spec.md](docs/backend-boilerplate-spec.md)를 기준으로 합니다.

## Quick Start

```bash
pnpm install
cp .env.example .env
pnpm prisma generate
pnpm prisma migrate dev
pnpm start:dev
```

필수로 채울 환경변수:

```env
DATABASE_URL="Supabase dev project Session pooler URL"
DIRECT_URL="Supabase dev project direct URL"
JWT_SECRET="32자 이상의 긴 랜덤 문자열"
```

확인:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/health/db
```

Swagger는 `http://localhost:3000/docs`에서 확인합니다.

## API

기본 엔드포인트:

- `GET /health`
- `GET /health/db`
- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/me`

API 계약은 [docs/api-contract.md](docs/api-contract.md)에 정리되어 있고, 실행 중에는 Swagger가 단일 출처입니다.

## Commands

```bash
pnpm start:dev
pnpm lint
pnpm build
pnpm test
pnpm prisma generate
pnpm prisma migrate dev
```

## Docker

```bash
docker build -t backend-boilerplate .
docker run --env-file .env -p 3000:3000 backend-boilerplate
```

또는:

```bash
docker compose up --build
```

`docker-compose.yaml`은 API 컨테이너만 실행합니다. Supabase는 포함하지 않습니다.

## CI/CD

- `.github/workflows/ci.yml`: PR/main push에서 install, Prisma generate, lint, build, test 실행
- `.github/workflows/deploy.yml`: main push에서 GHCR image build/push까지 수행, 실제 서버 SSH 배포는 서버 확정 후 추가

배포 상세는 [docs/deployment.md](docs/deployment.md)를 따릅니다.

## AI Agent Guide

AI 에이전트는 작업 전 다음 문서를 순서대로 확인합니다.

1. [AGENTS.md](AGENTS.md)
2. [agent/coding_conventions.md](agent/coding_conventions.md)
3. [agent/architecture_rules.md](agent/architecture_rules.md)
4. [agent/testing_rules.md](agent/testing_rules.md)
