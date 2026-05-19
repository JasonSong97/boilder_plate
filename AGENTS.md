# AGENTS.md

> 이 파일은 AI 코딩 에이전트(Claude Code / Codex / Cursor 등)가 **이 저장소에 들어왔을 때 가장 먼저 읽는 진입 문서**다.
> 사람도 이 문서 한 장으로 프로젝트의 작업 규칙을 파악할 수 있어야 한다.
> 자세한 사양은 [docs/backend-boilerplate-spec.md](docs/backend-boilerplate-spec.md), 배포는 [docs/deployment.md](docs/deployment.md), 빠른 시작은 [QUICKSTART.md](QUICKSTART.md) 참고.

---

## 1. 프로젝트 한 줄 요약

NestJS + Prisma + Supabase Cloud 기반의 **백엔드 전용 1인 스타터 보일러플레이트**. Clean Architecture + MSA-ready Modular Monolith.

---

## 2. 작업 전 반드시 확인할 것 (Top 10)

1. **백엔드 전용 레포다.** 프론트엔드 코드를 만들지 않는다. 모노레포 / `packages/shared` 만들지 않는다.
2. **Clean Architecture 4계층**: `domain / application / infra / interface`. 의존성은 바깥 → 안쪽으로만.
3. **비즈니스 모듈은 4계층 필수**. `health` 같은 trivial 모듈만 단순 구조 허용 (spec §3.3.4).
4. **단순 `Controller → Service → Repository` 구조 금지**. 유스케이스는 `*.use-case.ts`로 작성.
5. **Prisma 직접 호출은 `infra/persistence` 안에서만**. `domain`, `application`, `interface`에서 Prisma import 금지.
6. **모듈 간 internal import 금지**. 다른 모듈의 `domain`/`infra`/내부 DTO 직접 import 금지. public application port로만 호출.
7. **Supabase는 Cloud 관리형만 사용**. self-hosting 금지, Docker Compose에 포함 금지, 프론트 직접 접근 금지, `service_role key` 노출 금지.
8. **기능 먼저, 테스트 직후**. 의미 없는 빈 테스트 금지. 테스트는 `test/` 아래에 `src/`와 **동일한 상대 경로**로 작성.
9. **요청받지 않은 리팩토링 금지**. 수정 범위는 요청 범위 안에서만.
10. **TypeScript `any` 금지**. 불가피하면 `unknown` 후 좁히기.

---

## 3. 폴더 구조 (요약)

```txt
src/
  modules/
    <module-name>/
      <module-name>.module.ts          # composition root (port ↔ 구현체 바인딩)
      interface/                        # controller, dto, guard, strategy
      application/
        use-cases/                      # *.use-case.ts
        ports/                          # *.port.ts (interface 정의)
      domain/                           # entity, value object, 도메인 규칙
      infra/                            # Prisma repo 구현체, JWT, argon2, 외부 API 등
  common/                               # 동일한 4계층 구조
  config/                               # env.validation, ConfigModule
  prisma/                               # PrismaService, PrismaModule
prisma/
  schema.prisma
  migrations/
test/                                   # src/ 와 동일한 상대 경로 미러링
agent/                                  # AI 규칙 문서 3종
docs/
  backend-boilerplate-spec.md           # 단일 사양서 (Single Source of Truth)
  deployment.md                         # 배포 가이드
```

`health`처럼 비즈니스 도메인 개념이 없고 다른 모듈에 노출하는 port가 없는 모듈은 단순 구조(`*.module.ts` + `*.controller.ts` + `*.service.ts`) 허용.

---

## 4. 의존성 방향 (절대 위반 금지)

```txt
interface ──┐
            ├──► application ──► domain
infra ──────┘
```

- `domain`은 **어떤 외부도 import하지 않는다** (NestJS, Prisma, HTTP, 외부 라이브러리 전부 금지).
- `application`은 port interface에만 의존. Prisma/JWT/HTTP/Gmail 구현체 직접 import 금지.
- `interface`, `infra`는 `application`이 정의한 port/use-case에 의존.
- Prisma 직접 호출은 **오직** `infra/persistence` 안에서만.

검증법: 새 파일을 만들었으면 import 문을 보고 위 화살표를 위반하지 않았는지 확인.

---

## 5. AI 작업 루프 (1 PR 단위)

이 프로젝트는 1인 + AI 작업을 전제로 한다. 작업은 **PR 1개 = 1개의 의미 있는 변경**으로 자른다.

### 5.1 PR 단위 가이드

| 단위 | 예시 |
|---|---|
| 1 use-case | `feature/auth-login-jwt` — LoginUseCase + token port + controller endpoint 1개 |
| 1 module 골격 | `feature/users-module-clean-architecture` — domain/application/infra/interface 빈 골격 + 기본 entity |
| 1 인프라 작업 | `chore/docker-multi-stage`, `chore/ci-github-actions` |
| 1 문서 작업 | `docs/api-contract-auth` |

**금지:** "전체 Phase 3을 한 PR에 다 넣기", "여러 모듈을 한 번에 수정". 충돌 비용과 리뷰 비용이 폭발한다.

### 5.2 작업 흐름

```txt
1. main 최신화 → 작업 브랜치 생성 (feat/, fix/, docs/, test/, refactor/, chore/)
2. 코드 작성 — 위 §2 Top 10 규칙 준수
3. 동작 확인 — curl / Swagger / 로컬 기동
4. (가능하면 같은 PR에서) 핵심 use-case 테스트 추가
5. 커밋 (Conventional Commits) → push → PR
6. CI 통과 확인 → Squash merge → 브랜치 삭제
```

### 5.3 작업 직후 self-review 체크리스트 (3줄)

- [ ] 의존성 방향 위반 없음 (§4)
- [ ] 새 환경변수 추가 시 `.env.example` 업데이트 + `env.validation.ts`에 검증 추가
- [ ] DB schema 변경 시 `prisma migrate dev` 실행해 migration 파일 생성

---

## 6. Conventional Commits

```txt
<type>(<scope>): <subject>

type:  feat | fix | docs | test | refactor | chore
scope: 모듈 이름(auth, users, health) 또는 횡단(ci, docker, deployment, common, prisma)

예시:
  feat(auth): add jwt login use-case
  fix(auth): reject login when password hash mismatch
  docs(deployment): clarify supabase pooler url format
  chore(ci): add lint job to github actions
```

PR 제목도 동일 형식. Squash merge되므로 PR 제목이 곧 `main`의 커밋 메시지가 된다.

---

## 7. 금지 사항 빠른 참조

```txt
- 프론트엔드 코드 추가
- 모노레포 / packages/shared
- Supabase self-hosting / Docker Compose 포함 / 프론트 직접 접근 / service_role key 노출
- 비즈니스 모듈에서 단순 Controller→Service→Repository 구조 (trivial 모듈은 예외)
- domain / application 에서 Prisma 직접 호출
- Prisma 호출을 infra/persistence 외부에서 작성
- 모듈 간 internal 파일 직접 import
- 모듈 간 DB 테이블 공유
- Kubernetes / Redis / Queue / Worker (초기 단계)
- 결제/구독 도메인 구현 (초기 단계)
- TypeScript any (불가피하면 unknown)
- .env 커밋
- 의미 없는 빈 테스트 파일
- 요청받지 않은 리팩토링
```

---

## 8. 작업 시 자주 참조할 문서

| 상황 | 문서 |
|---|---|
| 처음 코드 짤 때 | [docs/backend-boilerplate-spec.md](docs/backend-boilerplate-spec.md) §6 폴더 구조, §14 Agent 규칙 |
| Auth 작업 | spec §7, §8.3 |
| Prisma 작업 | spec §9, deployment.md §22 Supabase 트러블슈팅 |
| Docker / CI | spec §10, §11 |
| 환경변수 추가 | spec §12, deployment.md §23 환경 분리 |
| 배포 / 롤백 | deployment.md §24 |
| 코딩 컨벤션 / 아키텍처 / 테스트 상세 | `agent/coding_conventions.md`, `agent/architecture_rules.md`, `agent/testing_rules.md` |

---

## 9. 한 줄 요약

> **작은 단위로 자주 PR, Clean Architecture 4계층 유지, Prisma는 infra에서만, 기능 먼저-테스트 직후, Supabase는 Cloud만.**
