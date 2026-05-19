# Deployment Guide

> 대상 독자: 서버 배포 경험이 거의 없는 개발자.
> 목표: GitHub Actions에서 Docker 이미지를 만들고, GHCR에 올린 뒤, 임대 클라우드 서버에서 이미지를 받아 실행한다.

이 문서는 실제 서비스 서버를 처음 올리는 순서를 최대한 구체적으로 설명한다. 클라우드 업체와 GitHub UI는 시간이 지나면서 조금씩 바뀔 수 있으므로, 화면 이름이 다르면 같은 의미의 메뉴를 찾는다.

---

## 1. 전체 흐름

```txt
1. 클라우드 서버를 만든다.
2. 서버에 SSH로 접속한다.
3. 서버에 Docker / Docker Compose를 설치한다.
4. Supabase Cloud Postgres 프로젝트를 만든다.
5. GitHub Repository Secrets에 배포 값을 넣는다.
6. GitHub Actions가 Docker image를 빌드한다.
7. GitHub Actions가 image를 GHCR에 push한다.
8. 서버가 GHCR에서 image를 pull한다.
9. 서버에서 docker compose up -d로 NestJS API를 실행한다.
10. /health로 배포 성공 여부를 확인한다.
```

용어:

```txt
Docker image
  실행 가능한 서버 앱 패키지.

Container Registry
  Docker image를 저장하는 원격 창고.

GHCR
  GitHub Container Registry. GitHub가 제공하는 Docker image 저장소.

GitHub Actions
  GitHub에서 CI/CD 작업을 자동으로 실행하는 기능.

Repository Secrets
  GitHub Actions에서 사용할 비밀 값 저장소.
```

---

## 2. 먼저 정해야 하는 값

아래 표를 먼저 채우면서 진행한다. 모르는 값은 나중에 생성되는 시점에 채운다.

| 이름 | 예시 | 어디서 얻는가 | 어디에 넣는가 |
|---|---|---|---|
| `GITHUB_OWNER` | `my-github-id` | GitHub 계정 또는 조직 이름 | GitHub Actions workflow / docker-compose image 이름 |
| `GITHUB_REPO` | `backend-boilerplate` | GitHub repository 이름 | GitHub Actions workflow / docker-compose image 이름 |
| `IMAGE_NAME` | `backend-boilerplate` | 보통 repository 이름과 동일 | GHCR image 이름 |
| `IMAGE_REF` | `ghcr.io/my-github-id/backend-boilerplate:latest` | 위 값 조합 | 서버 `docker-compose.yaml` |
| `SERVER_HOST` | `123.123.123.123` | 클라우드 서버 Public IPv4 | GitHub Repository Secret |
| `SERVER_USER` | `deploy` | 서버에 만든 배포용 Linux 사용자 | GitHub Repository Secret |
| `SERVER_PORT` | `22` | SSH 포트 | GitHub Repository Secret |
| `SERVER_SSH_KEY` | private key 전체 내용 | 로컬에서 생성한 SSH private key | GitHub Repository Secret |
| `DEPLOY_PATH` | `/opt/backend-boilerplate` | 직접 정함 | GitHub Repository Secret 또는 workflow env |
| `DATABASE_URL` | `postgresql://...` | Supabase Dashboard | 서버 `.env` 또는 GitHub Repository Secret |
| `JWT_SECRET` | 긴 랜덤 문자열 | 직접 생성 | 서버 `.env` 또는 GitHub Repository Secret |
| `JWT_EXPIRES_IN` | `1h` | 직접 정함 | 서버 `.env` |
| `APP_NAME` | `backend-boilerplate` | 직접 정함 | 서버 `.env` |

권장 기본값:

```txt
IMAGE_NAME=backend-boilerplate
SERVER_USER=deploy
SERVER_PORT=22
DEPLOY_PATH=/opt/backend-boilerplate
APP_NAME=backend-boilerplate
JWT_EXPIRES_IN=1h
```

---

## 3. 클라우드 서버 선택

처음에는 Kubernetes, Redis, Queue, Load Balancer를 쓰지 않는다. 단일 VPS에 Docker Compose로 시작한다.

서버 최소 조건:

```txt
OS: Ubuntu 24.04 LTS 또는 Ubuntu 22.04 LTS
CPU: 1~2 vCPU 이상
RAM: 1~2GB 이상
Disk: 20~40GB 이상
Network: Public IPv4 제공
Access: SSH 접속 가능
Ports: 22, 80, 443, 임시 3000 사용 가능
```

선택 가능한 업체:

```txt
Oracle Cloud Always Free
Hetzner
Cafe24 VPS
AWS Lightsail
기타 Ubuntu VPS 제공 업체
```

처음에는 다음 기준으로 고른다.

```txt
1. Ubuntu 24.04 LTS를 선택할 수 있는가?
2. Public IPv4가 바로 제공되는가?
3. SSH key를 넣을 수 있는가?
4. 월 비용이 감당 가능한가?
5. 서버 위치가 주요 사용자와 가까운가?
```

클라우드 콘솔에서 서버를 만들 때 선택할 값:

```txt
Image / OS:
  Ubuntu 24.04 LTS

Plan / Size:
  1~2 vCPU, 1~2GB RAM

Disk:
  최소 20GB

Region:
  한국 사용자가 많으면 Seoul, Tokyo, Singapore 중 가까운 곳

SSH Key:
  업체 화면에서 새 key를 만들거나, 로컬 public key를 업로드

Firewall / Security Group:
  22/tcp 허용
  80/tcp 허용
  443/tcp 허용
  3000/tcp는 초기 테스트용으로만 허용
```

서버 생성 후 반드시 기록할 값:

```txt
Public IPv4:
  예: 123.123.123.123

기본 SSH 사용자:
  업체마다 다름
  Ubuntu 계열은 보통 ubuntu 또는 root

SSH Port:
  보통 22
```

---

## 4. 로컬 PC에서 SSH 접속 확인

클라우드 업체가 private key 파일을 제공했다면 그 파일을 사용한다.

Windows PowerShell 예시:

```powershell
ssh ubuntu@123.123.123.123
```

또는 root로 제공되는 서버라면:

```powershell
ssh root@123.123.123.123
```

접속되면 서버 안에서 다음 명령으로 OS를 확인한다.

```bash
lsb_release -a
whoami
pwd
```

정상 예시:

```txt
Distributor ID: Ubuntu
Release: 24.04
whoami 결과: ubuntu 또는 root
```

---

## 5. 서버에 배포용 사용자 만들기

root로 계속 배포하지 않고 `deploy` 사용자를 만든다.

서버에서 실행:

```bash
sudo adduser deploy
sudo usermod -aG sudo deploy
```

`deploy` 사용자로 SSH 접속할 수 있게 public key를 넣는다.

현재 접속한 사용자의 SSH key를 그대로 복사할 수 있으면:

```bash
sudo mkdir -p /home/deploy/.ssh
sudo cp ~/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys
```

로컬 PC에서 다시 접속 확인:

```powershell
ssh deploy@123.123.123.123
```

이 접속이 성공하면 이후 `SERVER_USER`는 `deploy`다.

---

## 6. 서버에 Docker 설치

서버에 `deploy`로 접속한 뒤 실행한다.

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

`deploy` 사용자가 매번 `sudo docker`를 입력하지 않도록 docker 그룹에 추가한다.

```bash
sudo usermod -aG docker deploy
```

중요: 그룹 적용을 위해 SSH를 끊고 다시 접속한다.

```bash
exit
ssh deploy@123.123.123.123
```

설치 확인:

```bash
docker --version
docker compose version
docker run hello-world
```

`hello-world`가 정상 실행되면 Docker 설치는 완료다.

---

## 7. 서버 방화벽 열기

초기에는 SSH, HTTP, HTTPS, 임시 API 포트를 허용한다.

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp
sudo ufw enable
sudo ufw status
```

주의:

```txt
3000/tcp는 초기 테스트용이다.
실제 운영에서는 Caddy 또는 Nginx를 붙여 80/443만 외부에 열고,
3000은 서버 내부에서만 접근하도록 바꾸는 것이 좋다.
```

Docker는 포트 publish 방식에 따라 UFW 규칙을 우회해 보일 수 있다. 운영 보안을 강화할 때는 Docker 네트워크와 방화벽 정책을 별도로 점검한다.

---

## 8. Supabase Cloud Postgres 만들기

Supabase Dashboard에서 진행한다.

1. `https://supabase.com/dashboard` 접속
2. 로그인
3. `New project` 클릭
4. Organization 선택
5. Project name 입력
   - 예: `backend-boilerplate-prod`
6. Database Password 입력
   - 긴 랜덤 문자열 사용
   - 이 값은 다시 확인하기 어려우므로 password manager에 저장
7. Region 선택
   - 서버와 가까운 region 선택
8. Pricing plan 선택
   - 처음에는 Free 또는 가장 작은 plan
9. `Create new project` 클릭

프로젝트가 생성되면 DB 연결 문자열을 가져온다.

1. Supabase 프로젝트 화면으로 이동
2. 상단 또는 좌측의 `Connect` 클릭
3. Prisma 또는 Connection string 섹션 확인
4. 서버 기반 배포라면 우선 `Session pooler` 연결 문자열을 사용
   - 보통 `pooler.supabase.com`
   - 보통 port는 `5432`
5. `[YOUR-PASSWORD]` 부분을 실제 Database Password로 바꾼다.

예시:

```txt
postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres?schema=public
```

이 값을 `DATABASE_URL`로 사용한다.

Prisma migration에서 direct connection을 따로 쓰는 구조라면 `DIRECT_URL`도 준비한다.

```txt
DATABASE_URL:
  애플리케이션 런타임 연결용.
  VPS가 IPv4만 안정적으로 지원하면 Supavisor Session pooler를 우선 사용.

DIRECT_URL:
  Prisma migration용.
  서버/개발 환경에서 direct connection이 가능할 때 사용.
```

---

## 9. 서버에 배포 폴더 만들기

서버에서 실행:

```bash
sudo mkdir -p /opt/backend-boilerplate
sudo chown -R deploy:deploy /opt/backend-boilerplate
cd /opt/backend-boilerplate
```

폴더 확인:

```bash
pwd
```

정상 결과:

```txt
/opt/backend-boilerplate
```

---

## 10. 서버에 `.env` 만들기

서버에서 실행:

```bash
cd /opt/backend-boilerplate
nano .env
```

초기 예시:

```env
NODE_ENV=production
PORT=3000

DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?schema=public"

JWT_SECRET="replace-with-long-random-string"
JWT_EXPIRES_IN="1h"

APP_NAME="backend-boilerplate"
```

`JWT_SECRET` 생성 예시:

```bash
openssl rand -base64 48
```

생성된 값을 `.env`의 `JWT_SECRET`에 넣는다.

권한 설정:

```bash
chmod 600 .env
```

중요:

```txt
.env 파일은 GitHub에 올리지 않는다.
DATABASE_URL, JWT_SECRET은 채팅/문서/커밋에 노출하지 않는다.
```

---

## 11. GHCR image 이름 정하기

형식:

```txt
ghcr.io/<github-owner>/<image-name>:<tag>
```

예시:

```txt
ghcr.io/my-github-id/backend-boilerplate:latest
ghcr.io/my-github-id/backend-boilerplate:1.0.0
```

주의:

```txt
Docker image 이름은 소문자를 권장한다.
GitHub owner나 repository 이름에 대문자가 있으면 image 이름에서는 소문자로 맞춘다.
```

이 문서에서는 아래 값을 예시로 쓴다.

```txt
GITHUB_OWNER=my-github-id
IMAGE_NAME=backend-boilerplate
IMAGE_REF=ghcr.io/my-github-id/backend-boilerplate:latest
```

---

## 12. 서버에 `docker-compose.yaml` 만들기

서버에서 실행:

```bash
cd /opt/backend-boilerplate
nano docker-compose.yaml
```

예시:

```yaml
services:
  api:
    image: ghcr.io/my-github-id/backend-boilerplate:latest
    container_name: backend-boilerplate
    restart: always
    ports:
      - "3000:3000"
    env_file:
      - .env
```

`image` 값은 본인의 GitHub owner/repo에 맞게 수정한다.

확인:

```bash
cat docker-compose.yaml
```

---

## 13. GitHub Actions용 SSH key 만들기

GitHub Actions가 서버에 접속하려면 SSH private key가 필요하다.

로컬 PC PowerShell에서 실행:

```powershell
ssh-keygen -t ed25519 -C "github-actions-backend-boilerplate" -f "$env:USERPROFILE\.ssh\backend_boilerplate_github_actions"
```

생성되는 파일:

```txt
C:\Users\<USER>\.ssh\backend_boilerplate_github_actions
  private key. GitHub Secret에 넣을 값.

C:\Users\<USER>\.ssh\backend_boilerplate_github_actions.pub
  public key. 서버 authorized_keys에 넣을 값.
```

public key 확인:

```powershell
Get-Content "$env:USERPROFILE\.ssh\backend_boilerplate_github_actions.pub"
```

출력된 한 줄 전체를 복사한다.

서버에 접속:

```powershell
ssh deploy@123.123.123.123
```

서버에서 실행:

```bash
mkdir -p ~/.ssh
nano ~/.ssh/authorized_keys
```

파일 맨 아래에 방금 복사한 public key 한 줄을 붙여넣고 저장한다.

권한 설정:

```bash
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
```

로컬에서 GitHub Actions용 key로 접속 테스트:

```powershell
ssh -i "$env:USERPROFILE\.ssh\backend_boilerplate_github_actions" deploy@123.123.123.123
```

이 접속이 성공해야 GitHub Actions도 접속할 수 있다.

---

## 14. GitHub Repository Secrets 넣기

GitHub 웹사이트에서 진행한다.

1. GitHub repository로 이동
2. `Settings` 클릭
3. 왼쪽 메뉴에서 `Secrets and variables` 클릭
4. `Actions` 클릭
5. `New repository secret` 클릭
6. `Name`에 secret 이름 입력
7. `Secret`에 값 입력
8. `Add secret` 클릭

넣을 값:

| Secret name | Secret value |
|---|---|
| `SERVER_HOST` | 서버 Public IPv4. 예: `123.123.123.123` |
| `SERVER_USER` | `deploy` |
| `SERVER_PORT` | `22` |
| `SERVER_SSH_KEY` | `backend_boilerplate_github_actions` private key 전체 내용 |
| `DEPLOY_PATH` | `/opt/backend-boilerplate` |
| `DATABASE_URL` | Supabase 연결 문자열. workflow에서 `.env`를 생성하는 방식일 때 사용 |
| `JWT_SECRET` | 긴 랜덤 문자열. workflow에서 `.env`를 생성하는 방식일 때 사용 |

`SERVER_SSH_KEY` 값 넣는 법:

로컬 PowerShell:

```powershell
Get-Content "$env:USERPROFILE\.ssh\backend_boilerplate_github_actions" -Raw
```

출력 예시는 이런 형태다.

```txt
-----BEGIN OPENSSH PRIVATE KEY-----
...
-----END OPENSSH PRIVATE KEY-----
```

처음 줄부터 마지막 줄까지 전체를 GitHub Secret 값에 붙여넣는다.

주의:

```txt
private key는 절대 repository에 커밋하지 않는다.
private key는 README, issue, PR comment, 메신저에 올리지 않는다.
```

---

## 15. GHCR push 권한 설정

GitHub Actions에서 GHCR에 이미지를 push할 때는 보통 `GITHUB_TOKEN`을 사용한다.

workflow에는 다음 권한이 필요하다.

```yaml
permissions:
  contents: read
  packages: write
```

Docker login은 다음 형태를 사용한다.

```yaml
- name: Log in to GHCR
  uses: docker/login-action@v3
  with:
    registry: ghcr.io
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
```

처음 image를 workflow에서 publish하면 GitHub repository와 package가 자동으로 연결되는 흐름이 가장 단순하다.

GitHub repository 설정도 확인한다.

1. GitHub repository로 이동
2. `Settings` 클릭
3. 왼쪽 메뉴에서 `Actions` 클릭
4. `General` 클릭
5. `Workflow permissions` 확인
6. 필요하면 `Read and write permissions` 선택
7. `Save` 클릭

---

## 16. 서버가 GHCR image를 pull하게 만들기

### 16.1 권장: GHCR image를 public으로 둔다

**1인 프로젝트는 GHCR package를 public으로 두는 것을 권장한다.**

- 소스 코드는 어차피 GitHub repository에 있다. 이미지를 public으로 두는 것이 보안상 큰 차이를 만들지 않는다.
- public이면 서버는 별도 login 없이 바로 pull 할 수 있다 (이 문서의 단계가 절반으로 줄어든다).
- 단, 이미지에 secret이 절대 들어가지 않도록 한다 (Dockerfile에 `JWT_SECRET`, `DATABASE_URL` 등을 `ARG`/`ENV`로 굽지 않는다. 환경변수는 런타임 `.env`로만 주입한다).

GHCR package를 public으로 만드는 법 (최초 1회):

1. GitHub repository → 우측의 `Packages` 섹션에서 image 이름 클릭
   - 또는 `https://github.com/<owner>/<repo>/pkgs/container/<image-name>` 직접 접속
2. 우측의 `Package settings` 클릭
3. 페이지 하단 `Danger Zone` → `Change visibility` 클릭
4. `Public` 선택 후 확인 입력

이후 서버에서는 다음 명령으로 바로 pull 된다.

```bash
docker pull ghcr.io/my-github-id/backend-boilerplate:latest
```

### 16.2 (선택) image를 private으로 유지하는 경우

private을 유지하려면 서버에서 GHCR login이 필요하다. 이 절은 선택 사항이다.

GitHub에서 read token 만들기:

1. GitHub 우측 상단 프로필 클릭
2. `Settings` 클릭
3. 왼쪽 아래 `Developer settings` 클릭
4. `Personal access tokens` 클릭
5. `Tokens (classic)` 클릭
6. `Generate new token` 클릭
7. `Generate new token (classic)` 클릭
8. Note 입력
   - 예: `server-ghcr-read-backend-boilerplate`
9. Expiration 선택
   - 처음에는 90일 등 짧게 시작
10. Scope 선택
   - `read:packages`
11. `Generate token` 클릭
12. 생성된 token을 password manager에 저장

서버에서 GHCR login:

```bash
echo "PASTE_GITHUB_PAT_HERE" | docker login ghcr.io -u my-github-id --password-stdin
```

정상 결과:

```txt
Login Succeeded
```

주의:

```txt
token은 다시 볼 수 없다.
분실하면 새로 만들고 서버에서 docker login을 다시 한다.
token expiration이 오면 다시 재발급해야 한다 (운영 비용 ↑).
```

---

## 17. GitHub Actions 배포 흐름

최종적으로 `main` 브랜치에 merge되면 다음 일이 일어난다.

```txt
1. GitHub Actions CI 실행
2. 테스트 / lint / build 통과
3. Docker image build
4. ghcr.io/<owner>/<image>:latest push
5. GitHub Actions가 SSH로 서버 접속
6. 서버에서 docker compose pull
7. 서버에서 docker compose up -d
8. /health 확인
```

배포 workflow에서 서버에서 실행할 핵심 명령은 대략 다음과 같다.

```bash
cd /opt/backend-boilerplate
docker compose pull
docker compose up -d
docker image prune -f
```

처음에는 workflow가 자동으로 `.env`를 만들지 않고, 서버에 직접 `.env`를 만들어 두는 방식을 추천한다. 익숙해진 뒤 GitHub Secrets로 `.env`를 생성하는 방식으로 바꾼다.

---

## 18. 첫 배포 후 확인

서버에서 확인:

```bash
cd /opt/backend-boilerplate
docker compose ps
docker compose logs -f api
```

로컬 PC에서 확인:

```powershell
curl http://123.123.123.123:3000/health
```

정상 응답 예시:

```json
{
  "status": "ok",
  "timestamp": "2026-05-19T00:00:00.000Z",
  "service": "backend-boilerplate"
}
```

DB 연결 확인:

```powershell
curl http://123.123.123.123:3000/health/db
```

정상 응답 예시:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-05-19T00:00:00.000Z"
}
```

---

## 19. 장애가 났을 때 보는 순서

### 19.1 컨테이너가 떠 있는지 확인

```bash
cd /opt/backend-boilerplate
docker compose ps
```

`api`가 `Up`이면 실행 중이다.

### 19.2 로그 확인

```bash
docker compose logs -f api
```

자주 보는 에러:

```txt
DATABASE_URL 누락
JWT_SECRET 누락
DB password 오류
Supabase 연결 문자열 오류
Prisma migration 미적용
포트 3000 충돌
GHCR pull 권한 없음
```

### 19.3 image pull 확인

```bash
docker pull ghcr.io/my-github-id/backend-boilerplate:latest
```

권한 에러가 나면:

```txt
1. GHCR package가 private인지 확인
   → 1인 프로젝트라면 16.1에 따라 public으로 바꾸는 것이 가장 단순한 해결
2. private 유지가 필요하다면 서버에서 docker login ghcr.io를 했는지 확인
3. PAT를 사용 중이라면 read:packages 권한이 있는지, 만료되지 않았는지 확인
4. owner/image 이름이 정확한지, 대소문자가 맞는지 확인
```

### 19.4 포트 확인

```bash
sudo ss -lntp
```

3000 포트가 열려 있어야 한다.

### 19.5 서버에서 직접 health 확인

```bash
curl http://localhost:3000/health
```

서버 내부에서는 되는데 외부 PC에서 안 되면 방화벽 또는 클라우드 보안그룹 문제일 가능성이 높다.

---

## 20. 자주 헷갈리는 값

### `SERVER_HOST`

```txt
클라우드 서버의 Public IPv4.
Supabase host가 아니다.
GitHub 주소가 아니다.
```

### `SERVER_USER`

```txt
SSH 접속할 Linux 사용자.
이 문서 기준으로는 deploy.
```

### `SERVER_SSH_KEY`

```txt
GitHub Actions가 서버에 SSH 접속할 때 사용하는 private key.
서버에 넣는 값이 아니라 GitHub Repository Secret에 넣는 값.
서버에는 matching public key를 ~/.ssh/authorized_keys에 넣는다.
```

### `DATABASE_URL`

```txt
Supabase Postgres 연결 문자열.
GitHub repository 주소나 GHCR 주소가 아니다.
```

### `IMAGE_REF`

```txt
서버가 pull할 Docker image 주소.
예: ghcr.io/my-github-id/backend-boilerplate:latest
```

---

## 21. 운영 전에 추가로 해야 할 일

초기 배포가 끝난 뒤 다음 작업을 별도 phase로 진행한다.

```txt
1. 도메인 구매 또는 연결
2. DNS A record를 SERVER_HOST로 연결
3. Caddy 또는 Nginx reverse proxy 구성
4. HTTPS 인증서 자동 발급
5. 3000 포트 외부 노출 제거
6. DB migration 자동화 전략 정리
7. error log / Gmail alert 동작 확인
8. backup / rollback 절차 문서화
```

운영 권장 구조:

```txt
사용자
  ↓ HTTPS 443
Caddy 또는 Nginx
  ↓ localhost:3000
NestJS Docker container
  ↓ Prisma
Supabase Cloud Postgres
```

---

## 22. Supabase 연결 트러블슈팅

Supabase Postgres는 연결 옵션이 여러 가지라 처음 연결할 때 헤매는 일이 잦다. 아래는 자주 만나는 증상과 처방이다.

### 22.1 connection string 종류 구분

Supabase Dashboard → `Connect` 메뉴에서 보이는 connection string은 크게 3종류다.

```txt
Direct connection
  형식: postgres://postgres:[PASSWORD]@db.<PROJECT_REF>.supabase.co:5432/postgres
  특징: 일부 환경(특히 IPv4-only VPS, GitHub Actions 일부 러너)에서 연결 실패.
        Supabase의 db.* 호스트는 IPv6만 응답하는 경우가 있다.
  용도: 로컬 개발 / Prisma migration에서 direct가 필요할 때.

Session pooler (Supavisor, port 5432)
  형식: postgresql://postgres.<PROJECT_REF>:[PASSWORD]@aws-0-<REGION>.pooler.supabase.com:5432/postgres
  특징: IPv4로 안정적으로 접속. session 모드라 prepared statement 사용 가능.
  용도: NestJS 같은 서버 앱의 기본 DATABASE_URL.

Transaction pooler (Supavisor, port 6543)
  형식: postgresql://postgres.<PROJECT_REF>:[PASSWORD]@aws-0-<REGION>.pooler.supabase.com:6543/postgres
  특징: transaction 모드. prepared statement / advisory lock 등이 동작하지 않는다.
        Prisma migration이 동작하지 않을 수 있다.
  용도: serverless / 단발성 쿼리.
```

### 22.2 권장 조합 (이 프로젝트 기본)

```env
# 런타임용 — Session pooler (5432)
DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?schema=public"

# Prisma migration용 — Direct (5432, db.* 호스트)
DIRECT_URL="postgresql://postgres:<PASSWORD>@db.<PROJECT_REF>.supabase.co:5432/postgres?schema=public"
```

`schema.prisma`:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

> 서버가 IPv6를 지원하지 않아 `DIRECT_URL`을 못 쓰는 경우, 로컬에서만 `DIRECT_URL`로 migration을 돌리고 서버는 `DATABASE_URL`(pooler)로 운영하면 된다.

### 22.3 자주 나는 에러와 처방

```txt
P1001  Can't reach database server
  → 호스트가 잘못됐거나 IPv4/IPv6 문제.
    db.*.supabase.co 가 IPv6만 응답하는 경우가 있다.
    DATABASE_URL을 Session pooler(pooler.supabase.com)로 바꾼다.

P1000  Authentication failed
  → 비밀번호 오류. Supabase Dashboard → Project Settings → Database에서 비밀번호 재설정.
    URL에 들어가는 비밀번호에 @, :, /, # 같은 특수문자가 있으면 percent-encoding 필요.

P1010  User was denied access on the database
  → connection string의 user 부분이 잘못됨. 보통 postgres 또는 postgres.<PROJECT_REF>.
    pooler 사용 시 user는 반드시 postgres.<PROJECT_REF> 형태여야 한다.

P3009  Migration failed to apply / advisory lock could not be acquired
  → Transaction pooler(6543)에 migration을 돌렸을 때 발생.
    Prisma migration은 Direct 또는 Session pooler(5432)로 실행.

connect ETIMEDOUT
  → VPS 방화벽 또는 클라우드 보안그룹의 outbound 차단.
    Supabase IP/포트(5432, 6543) outbound 허용 확인.

self signed certificate / SSL required
  → connection string 끝에 sslmode=require 추가.
    예: ...:5432/postgres?schema=public&sslmode=require

prepared statement "..." already exists
  → Transaction pooler(6543)에 prepared statement 사용하는 코드가 붙음.
    DATABASE_URL을 Session pooler(5432)로 바꾸거나
    URL에 ?pgbouncer=true 옵션 추가 후 Prisma가 prepared statement를 비활성화하도록 한다.
```

### 22.4 빠른 자가 진단

```bash
# 1) DNS 해석
nslookup db.<PROJECT_REF>.supabase.co
nslookup aws-0-<REGION>.pooler.supabase.com

# 2) 포트 접근
nc -vz aws-0-<REGION>.pooler.supabase.com 5432

# 3) psql 직접 연결 (서버에 psql이 있다면)
psql "postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require"
```

세 명령이 모두 성공하면 connection string 자체는 정상이다. 그래도 앱에서 실패하면 Prisma schema의 `directUrl` 설정이나 환경변수 주입(`.env` 위치, docker `env_file`)을 의심한다.

---

## 23. 환경 분리 전략 (dev / prod)

1인 프로젝트라도 **로컬에서 prod DB를 건드리는 사고**는 무조건 막아야 한다. 비용은 작은데 효과가 크다.

### 23.1 Supabase 프로젝트 2개 운영

```txt
backend-boilerplate-dev    로컬/개발용
backend-boilerplate-prod   배포 서버용
```

- Supabase Dashboard에서 프로젝트를 2개 만든다.
- 각 프로젝트의 connection string은 절대 섞이지 않게 password manager에 라벨링한다.
- Free plan에서도 2개 운영이 가능하므로 비용 부담이 없다.

### 23.2 환경변수 파일 분리

```txt
.env.example      커밋함. 자리 표시자만.
.env              로컬 개발용. DATABASE_URL은 dev 프로젝트. 커밋 금지.
.env.production   서버에 둠. DATABASE_URL은 prod 프로젝트. 커밋 금지.
```

`.gitignore`:

```txt
.env
.env.*
!.env.example
```

`package.json` script 예시:

```json
{
  "scripts": {
    "start:dev": "nest start --watch",
    "prisma:migrate:dev": "dotenv -e .env -- prisma migrate dev",
    "prisma:migrate:deploy": "dotenv -e .env.production -- prisma migrate deploy"
  }
}
```

> 핵심: 로컬에서 prod URL이 들어 있는 `.env.production`을 절대 `.env`로 복사해 쓰지 않는다.
> migration 명령은 환경 파일을 명시적으로 지정한다.

### 23.3 로컬에서 prod 사고를 막는 추가 방어선

- prod Supabase 비밀번호는 password manager에만 두고, 로컬 `.env`에 절대 넣지 않는다.
- prod migration은 가능하면 **서버에서 직접** 실행한다 (`docker compose exec api pnpm prisma migrate deploy`).
- 부득이하게 로컬에서 prod에 접속해야 할 때는 명령 실행 직전 `echo $DATABASE_URL`로 한 번 확인한다.
- 운영 안정화 단계에서는 Supabase Dashboard → Database → Network Restrictions로 prod DB IP 화이트리스트를 적용한다 (로컬 IP 차단).

### 23.4 GitHub Secrets는 prod 기준

`.github/workflows/deploy.yml`에서 사용하는 `DATABASE_URL`, `JWT_SECRET`은 **prod 값**이다.
dev 값은 GitHub Secrets에 절대 넣지 않는다 (실수로 CI에서 prod에 영향을 주거나, dev 비밀이 노출되는 것을 막기 위해).

---

## 24. 롤백 / 응급조치 1페이지

배포가 망가졌을 때 1분 안에 복구하기 위한 절차다. 1인 oncall 기준.

### 24.1 가장 빠른 롤백: 이전 image로 되돌리기

GHCR에는 push할 때마다 image가 누적된다. 직전 정상 image로 즉시 되돌릴 수 있다.

```bash
# 서버에 SSH 접속
cd /opt/backend-boilerplate

# 현재 떠 있는 image 확인
docker ps --format "{{.Image}}"
# 예: ghcr.io/my-github-id/backend-boilerplate:latest

# 직전 정상 SHA 또는 tag 확인 (GHCR 웹에서 확인하거나 로컬 history)
docker images ghcr.io/my-github-id/backend-boilerplate --format "{{.Tag}}\t{{.CreatedSince}}"

# docker-compose.yaml의 image tag를 직전 정상 tag로 수정
nano docker-compose.yaml
# image: ghcr.io/my-github-id/backend-boilerplate:<PREVIOUS_TAG>

# 재기동
docker compose pull
docker compose up -d

# health 확인
curl http://localhost:3000/health
```

### 24.2 image tagging 권장

`latest` 하나만 쓰면 롤백이 어렵다. CI에서 다음 두 tag를 함께 push한다.

```txt
ghcr.io/<owner>/<image>:latest          항상 최신
ghcr.io/<owner>/<image>:<commit-sha>    영구 식별자 (롤백용)
```

GitHub Actions에서 `${{ github.sha }}`를 tag로 함께 push하면 된다.

### 24.3 상황별 응급조치

```txt
[증상] 서버는 살아 있지만 /health 가 5xx
  1. docker compose logs -f api          앱 에러 즉시 확인
  2. .env가 사라졌거나 손상되지 않았는지 확인
  3. Supabase 장애 페이지 확인: https://status.supabase.com
  4. 직전 image로 롤백 (24.1)

[증상] 컨테이너가 계속 재시작
  1. docker compose logs --tail=200 api
  2. 보통 DATABASE_URL / JWT_SECRET 누락 또는 잘못된 값
  3. .env 수정 후 docker compose up -d

[증상] /health 는 OK인데 /health/db 가 실패
  1. Supabase Dashboard에서 프로젝트가 paused 되지 않았는지 확인 (Free plan은 7일 미사용 시 자동 일시 정지)
  2. 22장 트러블슈팅 참고 (특히 pooler 호스트 / IPv6)
  3. Prisma migration 미적용 가능성 확인

[증상] 외부에서 접근 불가, 서버 내부에서는 OK
  1. UFW: sudo ufw status
  2. 클라우드 보안그룹 inbound 3000(또는 80/443) 확인
  3. 도메인 사용 중이라면 DNS 캐시 / A record 확인

[증상] image pull 실패
  1. GHCR package가 public인지 확인 (16.1)
  2. owner/image 이름 대소문자 확인 (소문자 권장)
  3. CI에서 image push가 실제로 성공했는지 GitHub Actions 로그 확인

[증상] 디스크 가득 참
  1. df -h
  2. docker system df
  3. 안 쓰는 image 정리: docker image prune -af
  4. 안 쓰는 컨테이너/볼륨 정리: docker container prune -f && docker volume prune -f
```

### 24.4 사전 예방 권장

- 배포 직후 매번 `/health`, `/health/db` 두 곳을 curl로 확인하는 습관.
- 서버에 `docker compose logs --tail=100 -f api`를 잠시 띄워두고 첫 트래픽을 본다.
- 주요 환경변수(`DATABASE_URL`, `JWT_SECRET`)는 password manager에 백업.
- `docker-compose.yaml` 파일 자체는 별도 백업해 두거나 dotfiles repo에 보관 (서버 분실 시 복구용).

---

## 25. 참고 공식 문서

- GitHub Container Registry: https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry
- GitHub Actions에서 Docker image publish: https://docs.github.com/en/actions/how-tos/use-cases-and-examples/publishing-packages/publishing-docker-images
- GitHub Actions secrets: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
- Docker Engine on Ubuntu: https://docs.docker.com/engine/install/ubuntu/
- Supabase connection strings: https://supabase.com/docs/reference/postgres/connection-strings
- Supabase + Prisma: https://supabase.com/docs/guides/database/prisma
- Supabase status: https://status.supabase.com
