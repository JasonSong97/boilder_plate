export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

export interface PasswordHasherPort {
  hash(plainTextPassword: string): Promise<string>;
  verify(passwordHash: string, plainTextPassword: string): Promise<boolean>;
}
