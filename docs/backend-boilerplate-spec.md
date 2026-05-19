# Backend Boilerplate 사양서

> 이 문서는 백엔드 전용 스타터 보일러플레이트의 **단일 사양 문서(Single Source of Truth)**다.
> AI Agent(Codex/Claude 등)와 사람 개발자 모두 이 문서를 기준으로 작업한다.

---

## 1. 프로젝트 목적

이 프로젝트는 개인 비즈니스/사이드 프로젝트를 빠르게 시작하기 위한 **백엔드 전용 스타터 보일러플레이트**다.

- 현재 폴더는 **백엔드 전용 폴더**다.
- 프론트엔드는 **나중에 별도 레포지토리**로 분리해서 만든다.
- **모노레포는 사용하지 않는다.**
- 초기 목표는 특정 서비스 구현이 아니라, 여러 개인 프로젝트에서 재사용 가능한 NestJS 백엔드 기본 골격을 만드는 것이다.

---

## 2. 기술 스택

### 2.1 최종 배포 구조

```txt
사용자
  ↓
특정 클라우드 서버 (임대)
  ↓
GitHub Actions (CI/CD)
  ↓
NestJS (Dockerfile + docker-compose.yaml)
  ↓
Supabase Cloud (Postgres)
```

### 2.2 구성 요소

| 영역 | 선택 |
|------|------|
| Language | TypeScript |
| Framework | NestJS |
| ORM | Prisma |
| Database | Supabase Cloud Postgres (관리형) |
| Auth | 자체 JWT (NestJS 자체 구현) |
| API Docs | Swagger / OpenAPI |
| Container | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Registry | GitHub Container Registry (GHCR) |
| Hosting | **특정 클라우드 서버 임대 (TBD)** |

### 2.3 클라우드 서버 (TBD)

배포 대상 클라우드 서버는 아직 미정이다. 후보:

- 아이폰에이징 클라우드 서버
- Oracle Cloud Always Free
- Hetzner
- Cafe24 VPS
- AWS Lightsail

선정 기준:

- Ubuntu 22.04 또는 24.04 LTS 가능
- Docker / Docker Compose 설치 가능
- 공인 IP 제공
- SSH 접속 가능
- 80, 443 포트 사용 가능
- 최소 1~2 vCPU / RAM 1~2GB / Disk 20~40GB
- 월 비용 가능한 한 저렴할 것

> 클라우드 서버가 확정되기 전까지 `deploy.yml`은 **골격만** 작성하고, 실제 SSH 배포 스텝은 placeholder로 둔다.

---

## 3. 아키텍처 원칙

### 3.1 데이터 흐름

```txt
Frontend (별도 레포, 추후)
  ↓ HTTP API
NestJS Backend (이 레포)
  ↓ Prisma
Supabase Cloud Postgres
```

### 3.2 핵심 원칙

- 프론트엔드는 Supabase에 **절대 직접 접근하지 않는다.**
- 모든 데이터 접근은 NestJS API를 통한다.
- Supabase는 **self-hosting 하지 않는다.** Cloud 관리형만 사용한다.
- Supabase는 Docker Compose에 포함하지 않는다.
- Docker로 패키징하는 것은 **NestJS 서버뿐**이다.
- Supabase의 `service_role key`는 백엔드 서버에서만 사용한다. 프론트엔드에 절대 노출하지 않는다.

### 3.3 아키텍처 스타일: Clean Architecture 기반 MSA-ready Modular Monolith

이 프로젝트는 **Clean Architecture 기반의 MSA-ready Modular Monolith**를 채택한다.

- 초기에는 단일 NestJS 프로세스로 운영한다 (모듈러 모놀리스).
- 단, 각 모듈을 향후 **독립 서비스로 분리할 수 있도록** 경계를 명확히 설계한다.
- 설계 기반:
  - **Clean Architecture** 계층 의존성 규칙 준수
  - **SOLID 원칙** 준수
  - **DDD (Domain-Driven Design)** 기반의 모듈/도메인 구분
  - 모듈 간 직접 의존 금지 → 추상화된 인터페이스 또는 이벤트로만 통신

#### 3.3.1 Clean Architecture 계층 원칙

각 비즈니스 모듈은 다음 계층을 가진다.

```txt
interface
  → application
    → domain

infra
  → application/domain
```

- `domain`: 엔티티, 값 객체, 도메인 규칙, 도메인 예외를 둔다.
- `application`: 유스케이스와 port interface를 둔다. 비즈니스 흐름을 조합한다.
- `interface`: controller, request/response dto, guard, strategy 등 외부 입출력 어댑터를 둔다.
- `infra`: Prisma repository 구현체, 외부 API/Gmail/암호화/JWT 구현체 등 기술 세부사항을 둔다.
- 의존성은 바깥에서 안쪽으로만 향한다.
- `domain`은 NestJS, Prisma, HTTP, DB, 외부 라이브러리에 의존하지 않는다.
- `application`은 구현체가 아니라 port interface에 의존한다.
- `interface`와 `infra`는 `application`이 정의한 port/use-case에 의존한다.
- Prisma 직접 호출은 `infra` 계층의 repository 구현체에서만 허용한다.
- 각 NestJS `*.module.ts`는 해당 모듈의 composition root 역할을 하며, port와 구현체 바인딩을 담당한다.
- 일반적인 `*.service.ts` 중심 구조는 사용하지 않고, 유스케이스는 `*.use-case.ts`로 명명한다.
- 기존의 단순 `Controller → Service → Repository` 계층 구조는 사용하지 않는다.

#### 3.3.2 모듈 경계 원칙

- 각 모듈은 자체 `domain / application / infra / interface`를 가진다.
- 모듈 외부에서는 해당 모듈의 **public application port 또는 exported use-case**만 접근한다.
- 다른 모듈의 `domain`, `infra`, Prisma 모델, 내부 DTO를 **직접 import 금지**.
- 모듈 간 호출이 필요하면 NestJS DI를 통해 application port로만 한다.
- 트랜잭션이 모듈 경계를 넘는 경우에는 명시적으로 문서화한다 (MSA 전환 시 잠재적 분산 트랜잭션 지점이 되므로).

#### 3.3.3 MSA 전환 가능성을 위한 가드레일

- 모듈 간 공유 DB 테이블 금지 (한 테이블은 한 모듈이 소유).
- 모듈 간 통신은 HTTP/이벤트로 치환 가능한 형태여야 한다 (즉, in-process 호출이지만 의미상 RPC 가능 형태).
- 글로벌 상태 / 글로벌 캐시 / 글로벌 싱글톤 금지.
- 모듈은 자기 자신의 도메인 외부의 비즈니스 로직을 알면 안 된다.

#### 3.3.4 Trivial 모듈 예외

다음 조건을 **모두** 만족하는 모듈은 4계층(`domain / application / infra / interface`)을 강제하지 않고
단순 구조(`*.module.ts` + `*.controller.ts` (+필요 시 `*.service.ts`))를 허용한다.

- 비즈니스 도메인 개념이 없다 (엔티티/값 객체가 없음).
- 영속 상태를 직접 소유하지 않는다 (자체 DB 테이블 없음).
- 다른 모듈에서 import해 사용하는 public port를 노출하지 않는다.
- MSA 전환 시 독립 서비스로 분리될 후보가 아니다.

대표 예시: `health` (Health Check), 단순 정보성 endpoint.

이외의 **모든 비즈니스 모듈**(`auth`, `users`, 향후 추가될 도메인 모듈 등)은
예외 없이 4계층 구조를 따른다.

---

## 4. 레포 전략

- **백엔드 단독 레포**로 구성한다.
- 모노레포(turborepo, nx, pnpm workspace 등) **사용하지 않는다.**
- `packages/shared` 같은 공유 패키지 폴더도 만들지 않는다.
- 프론트엔드는 추후 별도 레포(`frontend-app` 등)로 생성한다.
- 프론트와의 API 계약은 **Swagger/OpenAPI**로만 공유한다.

### 4.1 GitHub 브랜치 전략

이 프로젝트는 **GitHub Flow**를 기본 전략으로 사용한다.
**1인 + AI 작업**을 전제로 하므로 다인 팀용 규칙(승인 리뷰 등)은 적용하지 않는다.

- `main` 브랜치는 항상 배포 가능한 상태를 유지한다.
- `main` 브랜치는 protected branch로 설정한다.
- `main` 직접 push를 금지하고, 모든 변경은 Pull Request를 통해 병합한다.
- Pull Request 병합 전 GitHub Actions CI 통과를 필수로 한다.
- **승인 리뷰는 요구하지 않는다** (1인 작업이므로 본인 PR 본인 승인은 무의미).
- 병합 방식은 **Squash merge**를 기본으로 한다.
- 커밋 메시지와 PR 제목은 **Conventional Commits**를 따른다.
- 작업 브랜치는 짧게 유지하고, 기능 단위로 자주 병합한다.

브랜치 명명 규칙:

```txt
feature/<short-description>  기능 추가
fix/<short-description>      버그 수정
docs/<short-description>     문서 수정
test/<short-description>     테스트 추가/수정
refactor/<short-description> 리팩토링
chore/<short-description>    설정, 빌드, CI 등 기타 작업
```

커밋/PR 제목 예시:

```txt
feat(auth): add jwt login
feat(rbac): add user role model
fix(auth): reject invalid credentials
docs(api): update auth contract
test(users): add create user use-case specs
chore(ci): add github actions workflow
```

---

## 5. 1차 POC 범위

다음을 최소 동작 목표로 한다.

1. NestJS 서버 기동
2. `GET /health` → 서버 프로세스 정상 응답
3. `GET /health/db` → Prisma를 통한 Supabase Cloud Postgres 연결 확인
4. **자체 JWT Auth 골격** (`POST /auth/signup`, `POST /auth/login`, `GET /auth/me`)
5. Swagger 문서 (`/docs`)
6. Dockerfile + docker-compose.yaml 작성 및 로컬 빌드 성공
7. GitHub Actions CI (lint / build / test) 성공
8. GitHub Actions CD 골격 작성 (실제 서버 배포 스텝은 placeholder)
9. `agent/` 폴더 문서 3종 작성

---

## 6. 폴더 구조

```txt
backend-boilerplate/
  src/
    modules/
      # health: trivial 모듈 예외 (3.3.4 참조) → 단순 구조 허용
      health/
        health.module.ts
        health.controller.ts
        health.service.ts

      auth/
        auth.module.ts
        interface/
          controllers/
            auth.controller.ts
          dto/
            login-request.dto.ts
            signup-request.dto.ts
          guards/
            jwt-auth.guard.ts
          strategies/
            jwt.strategy.ts
        application/
          use-cases/
            signup.use-case.ts
            login.use-case.ts
            get-current-user.use-case.ts
          ports/
            password-hasher.port.ts
            token-generator.port.ts
            user-reader.port.ts
            user-writer.port.ts
        domain/
          auth-token.value-object.ts
        infra/
          security/
            argon2-password-hasher.ts
            jwt-token-generator.ts

      users/
        users.module.ts
        interface/
          controllers/
            users.controller.ts
          dto/
        application/
          use-cases/
            create-user.use-case.ts
            get-user-by-id.use-case.ts
            get-user-by-email.use-case.ts
          ports/
            users.repository.port.ts
        domain/
          user.entity.ts
        infra/
          persistence/
            prisma-users.repository.ts

    common/
      domain/
        errors/
          app.exception.ts
          error-code.ts
      interface/
        filters/
          http-exception.filter.ts
        interceptors/
          logging.interceptor.ts
        decorators/
          current-user.decorator.ts
      application/
        ports/
          error-log.repository.port.ts
          error-notifier.port.ts
      infra/
        persistence/
          prisma-error-log.repository.ts
        notification/
          gmail-error-notifier.ts

    config/
      env.validation.ts
      config.module.ts

    prisma/
      prisma.module.ts
      prisma.service.ts

    app.module.ts
    main.ts

  prisma/
    schema.prisma
    migrations/

  agent/
    coding_conventions.md
    architecture_rules.md
    testing_rules.md

  docs/
    deployment.md
    decisions.md
    api-contract.md

  test/
    (테스트 파일은 src/ 하위 구조와 동일한 상대 경로로 작성한다)
    (테스트가 없는 초기 시점에는 빈 폴더로 둔다)

  .github/
    workflows/
      ci.yml
      deploy.yml
    pull_request_template.md

  Dockerfile
  docker-compose.yaml
  .dockerignore
  .env.example
  AGENTS.md                 # AI 에이전트 진입 문서 (Claude Code / Codex / Cursor가 자동 로드)
  QUICKSTART.md             # 본인용 5분 시작 치트시트
  README.md
  package.json
  tsconfig.json
  nest-cli.json
```

> 각 비즈니스 모듈(`users`, `auth` 등)은 위와 같이 **자체 domain/application/infra/interface**를 가진다. 이는 Clean Architecture + SOLID + DDD + MSA-ready 원칙을 위해서다.
> 단, `health`처럼 §3.3.4의 trivial 모듈 조건을 만족하는 모듈은 단순 구조를 허용한다.

---

## 7. Auth 전략

### 7.1 방식

**자체 JWT Auth**를 사용한다. Supabase Auth는 사용하지 않는다.

이유:

- 프론트가 Supabase를 몰라도 됨
- 백엔드가 인증/권한 흐름을 완전히 소유
- 향후 Supabase → 다른 Postgres/RDS 이전 용이
- 결제/구독/권한 도메인 확장 시 구조 명확
- 프론트/백엔드 책임 분리 구조에 적합

### 7.2 1차 구현 범위

```txt
POST /auth/signup
POST /auth/login
GET  /auth/me   (JwtAuthGuard 적용)
```

### 7.3 Auth 보안 기본값

- 비밀번호 평문 저장 금지
- `bcrypt` 또는 `argon2` 사용 (택1, 권장: `argon2`)
- Access Token 발급
- Refresh Token은 1차 범위에서는 선택 사항 (TODO로 표기)
- JWT secret은 환경변수로 관리 (`JWT_SECRET`)
- `.env`는 절대 커밋하지 않음

---

## 8. API 요구사항

### 8.1 GET /health

서버 프로세스 정상 동작 확인.

```json
{
  "status": "ok",
  "timestamp": "2026-05-19T00:00:00.000Z",
  "service": "backend-boilerplate"
}
```

### 8.2 GET /health/db

Prisma → Supabase Cloud Postgres 연결 확인.

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-05-19T00:00:00.000Z"
}
```

연결 실패 시 적절한 HTTP error 반환.

### 8.3 Auth API

#### POST /auth/signup

Request:
```json
{ "email": "user@example.com", "password": "...", "name": "Optional" }
```

Response: `201 Created` + user 정보(비밀번호 제외).

#### POST /auth/login

Request:
```json
{ "email": "user@example.com", "password": "..." }
```

Response:
```json
{ "accessToken": "..." }
```

#### GET /auth/me

Header: `Authorization: Bearer <accessToken>`

Response: 현재 로그인 사용자 정보.

---

## 9. Prisma 요구사항

### 9.1 기본 설정

- Prisma Client를 NestJS `PrismaService`로 감싼다.
- `PrismaService`는 `OnModuleInit`/`OnModuleDestroy`로 connection 라이프사이클을 관리한다.
- DB URL은 `.env`의 `DATABASE_URL`에서 읽는다.

### 9.2 ID 전략

- 모든 주요 도메인 테이블의 기본 ID는 UUID를 사용한다.
- Prisma 모델의 ID 필드는 기본적으로 `String @id @default(uuid())` 형태로 정의한다.
- Snowflake ID는 기본 전략으로 사용하지 않는다.
- 생성 시간 순 정렬이 필요한 경우 ID 정렬에 의존하지 않고 `createdAt` 기준으로 정렬한다.
- 외부 API 응답에서도 ID는 문자열로 취급한다.

### 9.3 초기 User 모델

```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  name         String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}
```

### 9.4 Migration 원칙

- DB 스키마 변경은 Prisma migration으로만 관리한다.
- Supabase Dashboard에서 운영 DB 스키마를 직접 수정하지 않는다.
- schema 변경 시 migration 파일을 반드시 생성한다.

### 9.5 Persistence 계층

- Prisma 직접 호출은 **각 모듈의 `infra/persistence` 계층 구현체에서만** 한다.
- `domain`, `application`, `interface` 계층은 Prisma를 직접 호출하지 않는다.
- `application` 계층은 repository port interface에만 의존한다.
- repository port interface는 `application/ports`에 두고, Prisma 구현체는 `infra/persistence`에 둔다.
- 이는 향후 ORM 교체 / MSA 분리 시 영향 범위를 최소화하기 위함이다.

---

## 10. Docker 요구사항

### 10.1 목적

- NestJS 백엔드를 어디서든 동일하게 실행 가능한 배포 단위로 만든다.
- Docker는 **NestJS API 서버 패키징 용도**다. Supabase 컨테이너화 용도가 아니다.

### 10.2 Dockerfile

- multi-stage build
- production dependency만 최종 이미지에 포함
- 베이스 이미지: `node:22-alpine` (또는 안정 LTS)
- 실행 명령: `node dist/main.js`

### 10.3 docker-compose.yaml

- API container 단일 서비스
- `.env` 파일 주입
- restart policy 설정
- 3000 포트 노출
- **Supabase는 절대 포함하지 않는다.**

예시:

```yaml
services:
  api:
    image: ghcr.io/YOUR_ID/backend-boilerplate:latest
    container_name: backend-boilerplate
    restart: always
    ports:
      - "3000:3000"
    env_file:
      - .env
```

### 10.4 로컬 Docker 테스트

```bash
docker build -t backend-boilerplate .
docker run --env-file .env -p 3000:3000 backend-boilerplate
curl http://localhost:3000/health
```

---

## 11. GitHub Actions 요구사항

### 11.1 GitHub 운영 정책

- `main` 브랜치 보호를 활성화한다.
- Pull Request 없이 `main`에 직접 push하지 않는다.
- Pull Request 병합 전 `ci.yml` 통과를 필수 조건으로 설정한다.
- **승인 리뷰는 요구하지 않는다** (1인 작업 전제).
- stale branch는 병합 전 최신 `main` 기준으로 rebase 또는 update한다.
- merge commit 대신 squash merge를 사용해 `main` 히스토리를 단순하게 유지한다.
- release tag는 필요해지는 시점에 `vMAJOR.MINOR.PATCH` 형식으로 도입한다.

### 11.2 CI (`ci.yml`)

트리거: PR, push

```txt
1. checkout
2. pnpm install
3. lint
4. build
5. test (Jest --passWithNoTests)
```

> `--passWithNoTests` 옵션 덕분에 아직 테스트가 하나도 없어도 CI는 통과한다.
> 테스트 파일이 추가되는 순간부터 자연스럽게 통과 조건이 강해진다.

### 11.3 CD (`deploy.yml`)

트리거: `main` 브랜치 push

목표 흐름:

```txt
main push
→ GitHub Actions 실행
→ Docker image build
→ GHCR push
→ 클라우드 서버 SSH 접속
→ docker compose pull
→ docker compose up -d
→ /health 체크
```

> 클라우드 서버 미정이므로 **CD는 골격만** 작성. SSH 스텝은 placeholder 또는 주석 처리.

### 11.4 필요한 GitHub Secrets (예정)

```txt
SERVER_HOST
SERVER_USER
SERVER_SSH_KEY
GHCR_TOKEN 또는 GITHUB_TOKEN
DATABASE_URL (배포용)
JWT_SECRET (배포용)
```

---

## 12. 환경변수

`.env.example`에 최소 포함:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"

JWT_SECRET="replace-this-secret"
JWT_EXPIRES_IN="1h"

APP_NAME="backend-boilerplate"
```

- 실제 `.env`는 커밋 금지.
- 환경변수는 `ConfigModule` + `env.validation.ts`에서 schema 검증한다.

---

## 13. Swagger

- 처음부터 설정한다.
- 기본 경로: `/docs`
- 모든 controller에 `@ApiTags`, `@ApiOperation`, `@ApiResponse`를 명시한다.
- 프론트와의 API 계약은 Swagger/OpenAPI를 단일 출처로 한다.

---

## 14. Agent 폴더 (필수)

이 프로젝트는 AI 기반 개발을 전제로 한다.

진입 문서는 레포 루트의 [`AGENTS.md`](../AGENTS.md)이다. Claude Code / Codex / Cursor 등 대부분의 AI 에이전트가 이 파일을 자동으로 읽는다.
`AGENTS.md`는 핵심 규칙 요약 + 작업 루프 가이드를 담고, 상세 규칙은 `agent/` 폴더의 3개 문서로 위임한다.

AI Agent는 작업 시작 전 반드시 다음 순서로 읽어야 한다.

1. 레포 루트 [`AGENTS.md`](../AGENTS.md) — 핵심 규칙 요약 (Top 10), 의존성 방향, 작업 루프
2. `agent/coding_conventions.md` — Google 기반 코드 컨벤션
3. `agent/architecture_rules.md` — Clean Architecture + SOLID + DDD + MSA-ready
4. `agent/testing_rules.md` — 테스트 작성 규칙

본인이 로컬에서 빠르게 시작할 때는 [`QUICKSTART.md`](../QUICKSTART.md)를 사용한다.

### 14.1 `agent/coding_conventions.md`

**Google 기반 코드 컨벤션 규칙**을 정의한다.

포함할 내용:

- 베이스: [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html)
- 네이밍 규칙
  - 파일: `kebab-case.ts`
  - 클래스: `PascalCase`
  - 변수/함수: `camelCase`
  - 상수: `UPPER_SNAKE_CASE`
  - DTO/Entity 접미사 규칙
- import 순서 (Google 스타일: 표준 → 외부 → 내부)
- 함수 길이/복잡도 가이드
- 주석 정책 (WHY만 작성, WHAT 금지)
- ESLint / Prettier 설정 기준
- TypeScript strict mode 필수
- `any` 사용 금지, 불가피하면 `unknown` 후 좁히기

### 14.2 `agent/architecture_rules.md`

**소프트웨어 아키텍처 규칙**을 정의한다.
**Clean Architecture + SOLID + DDD 기반의 MSA-ready Modular Monolith**.

포함할 내용:

- 아키텍처 스타일 정의: Clean Architecture 기반 MSA-ready Modular Monolith
- 계층 정의
  - `domain`: 엔티티, 값 객체, 도메인 규칙, 도메인 예외
  - `application`: 유스케이스, port interface, 트랜잭션 경계
  - `interface`: controller, dto, guard, strategy, filter, interceptor
  - `infra`: Prisma, Gmail, JWT, password hashing, 외부 API 등 기술 구현체
- SOLID 원칙 각각의 NestJS 적용 예시
  - SRP: Controller는 HTTP 입출력만, UseCase는 유스케이스만, Repository 구현체는 데이터 접근만
  - OCP: 인터페이스 기반 의존성 주입
  - LSP: 추상 타입 계약 준수
  - ISP: 거대한 port interface 금지
  - DIP: application은 구현체가 아닌 port interface에 의존
- DDD 적용
  - 모듈 = bounded context
  - domain 폴더에 entity / value object 정의
  - use-case / domain service 구분
  - 도메인 이벤트 사용 가이드 (선택)
- 모듈 경계 규칙
  - 다른 모듈의 internal 직접 import 금지
  - 모듈 간 통신은 public application port 또는 exported use-case로만
  - 모듈 간 DB 테이블 공유 금지
- MSA 전환 가드레일
  - in-process 호출이지만 RPC 가능 형태 유지
  - 트랜잭션이 모듈 경계를 넘으면 명시적 문서화
  - 글로벌 상태/싱글톤 금지
- 계층 구조
  - `interface` → `application` → `domain`
  - `infra` → `application/domain`
  - `domain`은 어떤 바깥 계층에도 의존하지 않음
  - `application`은 Prisma, HTTP, Gmail, JWT 구현체에 직접 의존하지 않음
  - Controller에 비즈니스 로직 작성 금지
  - 단순 `Controller → Service → Repository` 구조 금지

### 14.3 `agent/testing_rules.md`

**테스트 코드 작성 규칙**을 정의한다.

포함할 내용:

- 테스트 도입 전략
  - **개발 흐름: 기능 구현 먼저 → 동작 확인 → 같은 PR 또는 직후 PR에서 테스트 추가.**
  - 기능 구현 단계에서 의미 없는 빈 테스트 / 형식적 테스트 파일 작성을 금지한다.
  - 모든 use-case는 결국 테스트로 덮인다 (커버리지 목표는 안정화 단계에서 강제).
  - 인증, 권한, 에러 처리, DB migration, 결제/과금 등 위험도가 높은 영역은 기능과 같은 PR에서 테스트를 함께 작성한다.
- 테스트 종류
  - Unit Test (Jest)
  - Integration Test (Supertest + 실제 DB)
  - E2E Test (Jest + Supertest)
- 파일/폴더 규칙
  - 모든 테스트 코드는 `test/` 폴더 아래에 작성한다.
  - `test/` 하위 구조는 반드시 `src/` 하위 구조와 동일한 상대 경로를 따른다.
  - 예: `src/modules/auth/application/use-cases/login.use-case.ts` → `test/modules/auth/application/use-cases/login.use-case.spec.ts`
  - 예: `src/common/interface/filters/http-exception.filter.ts` → `test/common/interface/filters/http-exception.filter.spec.ts`
  - Unit: `*.spec.ts`
  - Integration: `*.integration-spec.ts`
  - E2E: `*.e2e-spec.ts`
  - 테스트 파일을 `src/` 내부 또는 대상 파일 옆에 작성하지 않는다.
- 명명 규칙
  - `describe('ClassName', ...)`, `it('should do X when Y', ...)`
  - Given-When-Then 구조 권장
- 커버리지 목표
  - 초기 단계에서는 커버리지 수치를 강제하지 않지만, 핵심 use-case는 작성 직후 테스트로 덮는 것을 기본으로 한다.
  - 운영 안정화 단계에서 application/use-case 계층 80% 이상을 목표로 한다.
  - interface/controller 계층은 주요 경로만 검증한다.
  - infra/persistence 계층은 integration test로 검증한다.
- 외부 의존성
  - Unit test는 application port를 mock
  - DB가 필요한 테스트는 integration test로 분리
  - **production DB(Supabase Cloud)에 절대 테스트 실행 금지** → 별도 test DB 사용
- 테스트 데이터
  - Fixture / Factory 패턴 권장
  - 각 테스트는 독립적 (테스트 간 상태 공유 금지)
- CI 정책
  - CI는 `lint / build / test` 3단계로 운영한다.
  - 테스트 파일이 하나도 없는 초기 시점에는 `pnpm test`가 "no tests found"로 통과해도 무방하다 (Jest `--passWithNoTests`).
  - 테스트가 추가된 이후로는 CI에서 모든 테스트 통과를 필수로 한다.

---

## 15. AI Agent 작업 기본 규칙

AI Agent(Codex, Claude 등)는 다음을 지켜야 한다.

```txt
- 요청받지 않은 리팩토링 금지
- 수정 가능한 파일 범위를 먼저 확인
- package.json 변경은 필요한 경우에만 수행
- DB schema 변경 시 Prisma migration 필수
- 기능 구현이 먼저, 테스트는 같은 PR 또는 직후 PR에서 추가
- 의미 없는 빈 테스트 / 형식적 테스트 파일 생성 금지
- 테스트는 반드시 `test/` 아래에 `src/`와 동일한 상대 경로 구조로 작성
- Controller에 비즈니스 로직 작성 금지
- 유스케이스 로직은 `application/use-cases`에 작성
- repository/external dependency 계약은 `application/ports`에 작성
- Prisma 직접 호출은 `infra/persistence` 구현체에서만 작성
- `domain`은 NestJS/Prisma/HTTP/Gmail/JWT 등 외부 기술에 의존하지 않음
- API response shape 변경 시 docs/api-contract.md 업데이트
- 환경변수 추가 시 .env.example 업데이트
- 작업 후 변경 파일 요약 작성
- agent/ 폴더 3개 문서를 작업 전 반드시 읽음
```

---

## 16. 금지 사항

다음을 명시적으로 금지한다.

```txt
- 프론트엔드 프로젝트 생성 금지
- 모노레포 설정 금지 (turborepo, nx, pnpm workspace 등)
- packages/shared 생성 금지
- Supabase self-hosting 구성 금지
- Supabase를 Docker Compose로 운영 배포하는 구성 금지
- 프론트에서 Supabase 직접 접근하는 코드 작성 금지
- Supabase service_role key를 프론트에 노출하는 구조 금지
- Controller에 비즈니스 로직 작성 금지
- 비즈니스 모듈에서 단순 `Controller → Service → Repository` 구조 사용 금지 (단, §3.3.4 trivial 모듈은 예외)
- `domain` 또는 `application`에서 Prisma 직접 호출 금지
- Prisma 직접 호출은 `infra/persistence` 외부에서 금지
- 모듈 간 internal 파일(`domain`, `infra`, 내부 DTO 등) 직접 import 금지
- 모듈 간 DB 테이블 공유 금지
- 글로벌 싱글톤/글로벌 상태 사용 금지
- Kubernetes 도입 금지 (초기 단계)
- Redis/Queue/Worker 도입 금지 (초기 단계, 필요 시 별도 논의)
- 결제/구독 도메인 초기 구현 금지
- TypeScript any 사용 금지 (불가피 시 unknown)
- .env 커밋 금지
```

---

## 17. 구현 순서 (Phase)

### Phase 1. NestJS 기본 서버

1. NestJS 프로젝트 초기화
2. ConfigModule + env.validation 설정
3. ValidationPipe 글로벌 설정
4. Swagger 설정 (`/docs`)
5. Global Exception Filter 설정
6. Logging Interceptor 설정
7. `GET /health` 구현

### Phase 2. Prisma + Supabase Cloud 연결

1. Prisma 설치 / init
2. `schema.prisma` 설정 (Supabase Cloud Postgres)
3. User 모델 추가
4. `PrismaService` 작성
5. `GET /health/db` 구현
6. Supabase Cloud `DATABASE_URL` 연결 확인

### Phase 3. Auth 골격

1. `users` 모듈 Clean Architecture 구조 작성 (`domain / application / infra / interface`)
2. `auth` 모듈 Clean Architecture 구조 작성 (`domain / application / infra / interface`)
3. `POST /auth/signup`
4. `POST /auth/login` + JWT 발급
5. `GET /auth/me` + `JwtAuthGuard`
6. password hashing (argon2 권장)

### Phase 4. Docker

1. `Dockerfile` (multi-stage)
2. `.dockerignore`
3. 로컬 `docker build` 성공 확인
4. `docker-compose.yaml` 작성
5. 로컬 `docker compose up` 동작 확인

### Phase 5. GitHub Actions

1. `ci.yml` (lint / build / test) — Jest `--passWithNoTests`로 시작
2. `deploy.yml` 골격 (build → GHCR push까지)
3. 실 서버 SSH 스텝은 placeholder

### Phase 6. Agent 문서

1. `agent/coding_conventions.md` 작성
2. `agent/architecture_rules.md` 작성
3. `agent/testing_rules.md` 작성

### Phase 7. README / 문서

1. `README.md`
2. `docs/deployment.md`
   - 서버 배포 경험이 없는 개발자도 따라갈 수 있도록 클라우드 서버 선택, SSH key, Docker 설치, Supabase 연결 문자열, GitHub Secrets, GHCR, docker compose, health check, 장애 확인 순서를 클릭/값 단위로 상세히 작성한다.
3. `docs/decisions.md`
4. `docs/api-contract.md`

### Phase 8. 테스트 강화

테스트는 **각 기능 PR 직후** 또는 **같은 PR 안에서** 추가하는 것이 기본이다.
Phase 8은 별도 단계라기보다 "이 시점까지 누적된 테스트를 점검하고, 강제 조건을 끌어올리는 마일스톤"이다.

1. 핵심 API smoke/e2e 테스트 보강 (`GET /health`, `GET /health/db`, `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`)
2. 인증/권한/에러 처리 use-case unit test 보강
3. Prisma persistence integration test 보강
4. CI에서 `--passWithNoTests`를 제거하고, 테스트 누락을 실패로 간주하도록 강제 조건 강화
5. 안정화 단계에서 application/use-case 계층 80% 이상 커버리지 목표 적용

---

## 18. 완료 기준

```txt
- pnpm install 성공
- pnpm build 성공
- pnpm lint 성공
- pnpm test 성공 (테스트가 0개여도 --passWithNoTests로 통과)
- GET /health 정상 응답
- GET /health/db 정상 응답 (Supabase Cloud 연결 확인)
- POST /auth/signup / POST /auth/login / GET /auth/me 정상 동작
- Swagger /docs 접근 가능
- docker build 성공
- docker compose up 으로 로컬 기동 성공
- GitHub Actions CI 통과 (lint / build / test)
- GitHub Actions CD 골격 작성 완료
- 핵심 use-case에 대한 테스트는 Phase 8까지 점진적으로 추가 (1차 완료 기준에서 모든 테스트 작성을 강제하지는 않음)
- agent/ 3개 문서 작성 완료
- README 작성 완료
```

---

## 19. 로컬 실행 예시

```bash
pnpm install
cp .env.example .env
pnpm prisma generate
pnpm prisma migrate dev
pnpm start:dev
```

Health check:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/health/db
```

Docker:

```bash
docker build -t backend-boilerplate .
docker run --env-file .env -p 3000:3000 backend-boilerplate
```

---

## 20. README에 포함할 내용

```txt
- 프로젝트 목적
- 기술 스택
- 아키텍처 (Clean Architecture 기반 MSA-ready Modular Monolith) 요약
- 빠른 시작 → QUICKSTART.md 링크
- 로컬 실행 방법 (요약)
- 환경변수 설정 방법
- Prisma migration 방법
- Health check API
- Auth API 사용법
- Swagger 경로 (/docs)
- Docker build / run 방법
- GitHub Actions secrets 설명
- 클라우드 서버 배포 개요 (TBD 명시, 상세 절차는 `docs/deployment.md` 참조)
- AI 에이전트 사용 안내 → AGENTS.md 링크 (Claude Code / Codex / Cursor 자동 로드)
- agent/ 폴더 3개 문서 사용법
```

---

## 21. 최종 요약

```txt
프로젝트:
  백엔드 전용 스타터 보일러플레이트

레포 구조:
  백엔드 단독 레포 (모노레포 X)

기술 스택:
  특정 클라우드 서버 (TBD)
    → GitHub Actions CI/CD
      → NestJS (Dockerfile + docker-compose.yaml)
        → Supabase Cloud Postgres

아키텍처:
  SOLID + DDD 기반의 MSA-ready Modular Monolith

Auth:
  자체 JWT (signup / login / me)

필수 폴더:
  agent/
    coding_conventions.md   (Google 기반 코드 컨벤션)
    architecture_rules.md   (SOLID + DDD + MSA-ready Modular Monolith)
    testing_rules.md        (테스트 코드 작성 규칙)

프론트엔드:
  이 레포에서 만들지 않음
  추후 별도 레포로 분리
```
