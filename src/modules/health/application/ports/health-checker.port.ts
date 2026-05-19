export const HEALTH_CHECKER = Symbol('HEALTH_CHECKER');

export interface HealthCheckerPort {
  checkDatabase(): Promise<void>;
}
