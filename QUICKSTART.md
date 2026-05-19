# QUICKSTART

> 본인용 치트시트. 로컬에서 5분 안에 NestJS를 띄우고, 배포까지 가는 최단 경로.
> 처음 한 번만 하면 되는 일은 ✓로, 매번 하는 일은 ▶로 표시한다.
> 상세 설명은 [docs/deployment.md](docs/deployment.md), 규칙은 [AGENTS.md](AGENTS.md), 사양은 [docs/backend-boilerplate-spec.md](docs/backend-boilerplate-spec.md).

---

## 0. 사전 준비 (최초 1회) ✓

- [ ] Node 22 LTS 설치
- [ ] pnpm 설치 (`npm i -g pnpm`)
- [ ] Docker Desktop 설치 (로컬 build 확인용)
- [ ] Supabase Cloud 계정 생성 → **dev 프로젝트** 1개 생성
- [ ] GitHub repository 생성 (이 폴더와 연결)

---

## 1. 로컬에서 처음 띄우기 (5분 시나리오) ▶

```bash
# 1) 의존성 설치
pnpm install

# 2) .env 만들기
cp .env.example .env
#   .env 열어서 다음만 채우면 일단 뜬다
#   DATABASE_URL = Supabase dev 프로젝트의 Session pooler 문자열 (5432)
#   JWT_SECRET   = openssl rand -base64 48 결과
#                  (Windows PowerShell: [Convert]::ToBase64String((1..48 | %{Get-Random -Max 256})))

# 3) Prisma 준비
pnpm prisma generate
pnpm prisma migrate dev

# 4) 기동
pnpm start:dev
```

확인:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/health/db
# 둘 다 200이면 OK. Swagger: http://localhost:3000/docs
```

> `/health/db`가 실패하면 deployment.md §22 (Supabase 트러블슈팅) 바로 확인.

---

## 2. 로컬 실행과 Docker 실행 차이 ▶

이 프로젝트에서 서버를 켜는 방법은 크게 2가지다. 둘 다 같은 NestJS API를 실행하지만, **어디에서 실행하느냐**가 다르다.

### 2.1 개발할 때: 내 PC의 Node.js로 바로 실행

```bash
pnpm start:dev
```

Windows PowerShell에서 `pnpm` 실행 정책 오류가 나면 다음처럼 실행한다.

```powershell
pnpm.cmd run start:dev
```

의미:

```txt
내 PC에 설치된 Node.js가 NestJS 앱을 직접 실행한다.
코드를 수정하면 watch mode로 자동 재시작된다.
일상적인 개발 중에는 이 방식을 기본으로 쓴다.
```

확인:

```bash
curl http://localhost:3000/health
```

Swagger:

```txt
http://localhost:3000/docs
```

### 2.2 배포처럼 확인할 때: Docker 컨테이너로 실행

```bash
docker compose up --build
```

의미:

```txt
Docker가 이 프로젝트를 이미지로 빌드한다.
그 이미지로 컨테이너를 띄운다.
실제 배포 서버에서 뜨는 방식과 더 비슷하다.
```

Docker는 **자동으로 뜨지 않는다.** 위 명령을 직접 실행할 때만 컨테이너가 뜬다.

### 2.3 언제 무엇을 쓰나

```txt
코드 작성/수정 중:
  pnpm start:dev

Windows PowerShell에서 pnpm.ps1 실행 오류가 날 때:
  pnpm.cmd run start:dev

배포 전에 Docker 패키징이 잘 되는지 확인:
  docker compose up --build

배포 서버:
  docker compose pull
  docker compose up -d
```

주의:

```txt
pnpm start:dev 와 docker compose up --build 를 동시에 켜면 둘 다 3000 포트를 쓰려고 해서 충돌할 수 있다.
로컬에서는 한 번에 하나만 켠다.
```

중요:

```txt
Supabase는 Docker로 뜨지 않는다.
이 프로젝트의 Docker는 NestJS API 서버만 띄운다.
DB는 항상 Supabase Cloud에 연결한다.
```

---

## 3. 새 기능 추가할 때 ▶

```bash
# 1) 브랜치
git checkout main && git pull
git checkout -b feat/<scope>-<short>

# 2) 코드 — Clean Architecture 4계층 준수 (AGENTS.md §4)
#    비즈니스 모듈: domain / application / infra / interface
#    trivial 모듈(health 등): 단순 구조 허용

# 3) 동작 확인
pnpm start:dev
# curl 또는 Swagger로 호출

# 4) (가능하면) 핵심 use-case 테스트 추가
#    test/ 아래에 src/ 와 동일한 상대 경로로

# 5) lint / build / test
pnpm lint && pnpm build && pnpm test

# 6) 커밋 & PR (Conventional Commits)
git add . && git commit -m "feat(<scope>): <subject>"
git push -u origin HEAD
gh pr create --fill

# 7) CI 통과 → Squash merge → 브랜치 자동 삭제
```

---

## 4. 환경변수 추가했을 때 ▶

3곳을 동시에 손댄다. 한 곳이라도 빠지면 사고 난다.

- [ ] `.env.example` (커밋함)
- [ ] `src/config/env.validation.ts` (검증 추가)
- [ ] `docs/deployment.md` §2 사전 정의 값 표 (배포 영향 있으면)

---

## 5. DB schema 변경할 때 ▶

```bash
# 1) prisma/schema.prisma 수정

# 2) migration 생성 (로컬 dev DB에 적용 + 파일 생성)
pnpm prisma migrate dev --name <short-description>

# 3) 생성된 파일을 커밋 (prisma/migrations/<timestamp>_<name>/)

# 주의: Supabase Dashboard에서 운영 DB 스키마를 직접 수정하지 않는다.
```

배포 시 prod migration:

```bash
# 서버에서 (또는 deploy workflow에서)
docker compose exec api pnpm prisma migrate deploy
```

---

## 6. 첫 배포 (최초 1회) ✓

상세 절차는 [docs/deployment.md](docs/deployment.md). 핵심 체크리스트만 옮기면:

- [ ] 클라우드 VPS 1대 (Ubuntu 24.04 LTS, 공인 IP, SSH)
- [ ] 서버에 Docker / Docker Compose 설치 (deployment.md §6)
- [ ] 서버에 `deploy` 사용자 + SSH key (§5, §13)
- [ ] `/opt/backend-boilerplate/` 폴더 + `.env` (prod 값) + `docker-compose.yaml` (§9~12)
- [ ] Supabase **prod 프로젝트** 별도 생성 → prod DATABASE_URL 확보 (§8, §23)
- [ ] GHCR package를 **public**으로 전환 (§16.1)
- [ ] GitHub Repository Secrets 등록 (§14)
- [ ] CI/CD workflow 동작 확인 → `main` push → 자동 배포
- [ ] `curl http://<SERVER_IP>:3000/health` 200

---

## 7. 매 배포 후 ▶

```bash
# 1) /health, /health/db 확인
curl http://<SERVER_HOST>:3000/health
curl http://<SERVER_HOST>:3000/health/db

# 2) 첫 트래픽 로그 1분 모니터
ssh deploy@<SERVER_HOST> 'cd /opt/backend-boilerplate && docker compose logs --tail=100 -f api'
```

문제 발생 시: deployment.md §24 (롤백 / 응급조치) 즉시 참조.

---

## 8. 자주 쓰는 명령

| 목적 | 명령 |
|---|---|
| 로컬 기동 | `pnpm start:dev` |
| Windows PowerShell 로컬 기동 | `pnpm.cmd run start:dev` |
| lint+build+test | `pnpm lint && pnpm build && pnpm test` |
| Windows PowerShell lint+build+test | `pnpm.cmd run lint; pnpm.cmd run build; pnpm.cmd run test` |
| Prisma Studio | `pnpm prisma studio` |
| Docker Compose 실행 | `docker compose up --build` |
| Docker 로컬 빌드 | `docker build -t backend-boilerplate .` |
| Docker 로컬 실행 | `docker run --env-file .env -p 3000:3000 backend-boilerplate` |
| 서버 로그 | `ssh deploy@<HOST> 'cd /opt/backend-boilerplate && docker compose logs -f api'` |
| 서버 재기동 | `ssh deploy@<HOST> 'cd /opt/backend-boilerplate && docker compose pull && docker compose up -d'` |
| 서버 롤백 | deployment.md §24.1 |

---

## 9. 막혔을 때 1차 점검 순서

1. `/health` 200 → 앱 자체는 산다
2. `/health/db` 200 → DB 연결도 산다
3. 둘 중 하나라도 실패 → **deployment.md §22 (Supabase)** 또는 **§24.3 (응급조치)** 표 보기
4. 코드 규칙 의심되면 **AGENTS.md §2 Top 10** 다시 보기
5. 그래도 모르겠으면 사양서 [docs/backend-boilerplate-spec.md](docs/backend-boilerplate-spec.md) 해당 섹션 검색
