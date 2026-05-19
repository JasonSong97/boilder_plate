import { AuthUser } from './user-reader.port';

export const USER_WRITER = Symbol('USER_WRITER');

export interface CreateAuthUserInput {
  email: string;
  name?: string;
  passwordHash: string;
}

export interface UserWriterPort {
  create(input: CreateAuthUserInput): Promise<AuthUser>;
}
