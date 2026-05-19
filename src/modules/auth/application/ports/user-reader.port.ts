export const USER_READER = Symbol('USER_READER');

export interface AuthUser {
  createdAt: Date;
  email: string;
  id: string;
  name: string | null;
  passwordHash: string;
  updatedAt: Date;
}

export interface SafeAuthUser {
  createdAt: Date;
  email: string;
  id: string;
  name: string | null;
  updatedAt: Date;
}

export interface UserReaderPort {
  findByEmail(email: string): Promise<AuthUser | null>;
  findById(id: string): Promise<AuthUser | null>;
}
