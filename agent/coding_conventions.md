# Coding Conventions

이 프로젝트는 Google TypeScript Style Guide를 기본 방향으로 삼되, NestJS 프로젝트에 맞게 아래 규칙을 우선 적용한다.

## Naming

- 파일: `kebab-case.ts`
- 클래스: `PascalCase`
- 변수/함수: `camelCase`
- 상수: `UPPER_SNAKE_CASE`
- DTO: `*RequestDto`, `*ResponseDto`
- 유스케이스: `*.use-case.ts`, 클래스명은 `CreateUserUseCase` 형태
- Port interface: `*.port.ts`

## TypeScript

- `strict` 모드를 유지한다.
- `any`는 사용하지 않는다. 불가피한 외부 입력은 `unknown`으로 받고 타입을 좁힌다.
- null 가능성이 있는 값은 타입에 명시한다.
- 비밀번호, 토큰, DB URL 같은 secret은 로그에 남기지 않는다.

## Imports

권장 순서:

1. Node/Nest/외부 패키지
2. 같은 레포의 다른 상위 모듈
3. 현재 모듈 내부 상대 경로

모듈 경계 규칙이 import 순서보다 우선한다. 다른 모듈의 `domain`, `infra`, 내부 DTO를 직접 import하지 않는다.

## Comments

- 코드가 무엇을 하는지는 이름과 구조로 드러낸다.
- 주석은 왜 그렇게 했는지 설명할 때만 짧게 쓴다.
- 죽은 코드, TODO만 남긴 빈 구현, 의미 없는 placeholder 테스트를 만들지 않는다.

## Formatting

- Prettier 설정을 따른다.
- ESLint 경고는 방치하지 않는다.
- 큰 리팩토링은 기능 변경과 섞지 않는다.
