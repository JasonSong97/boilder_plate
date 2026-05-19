# Testing Rules

테스트는 의미 있는 동작을 검증하기 위해 작성한다. 초기 세팅 단계에서 형식만 갖춘 빈 테스트는 만들지 않는다.

## Strategy

- 기능 구현 먼저, 동작 확인 후 같은 PR 또는 직후 PR에서 테스트를 추가한다.
- 인증, 권한, 에러 처리, DB migration처럼 위험도가 높은 영역은 가능한 같은 PR에서 테스트를 붙인다.
- 모든 핵심 use-case는 결국 unit test로 덮는다.

## Location

테스트는 `test/` 아래에 작성하고, `src/`와 동일한 상대 경로를 따른다.

예:

```txt
src/modules/auth/application/use-cases/login.use-case.ts
test/modules/auth/application/use-cases/login.use-case.spec.ts
```

`src/` 내부나 대상 파일 옆에는 테스트를 두지 않는다.

## Types

- Unit: `*.spec.ts`
- Integration: `*.integration-spec.ts`
- E2E: `*.e2e-spec.ts`

## Dependency Rules

- Unit test는 application port를 mock한다.
- DB가 필요한 테스트는 integration test로 분리한다.
- production Supabase DB에는 테스트를 절대 실행하지 않는다.

## CI

초기에는 `pnpm test --passWithNoTests`가 허용된다. 테스트가 추가된 뒤에는 모든 테스트 통과를 필수로 본다.
