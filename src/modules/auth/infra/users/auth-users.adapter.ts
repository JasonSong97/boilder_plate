import { Injectable } from '@nestjs/common';

import { CreateUserUseCase } from '../../../users/application/use-cases/create-user.use-case';
import { GetUserByEmailUseCase } from '../../../users/application/use-cases/get-user-by-email.use-case';
import { GetUserByIdUseCase } from '../../../users/application/use-cases/get-user-by-id.use-case';
import { AuthUser, UserReaderPort } from '../../application/ports/user-reader.port';
import {
  CreateAuthUserInput,
  UserWriterPort,
} from '../../application/ports/user-writer.port';

type UsersUseCaseUser = Awaited<ReturnType<CreateUserUseCase['execute']>>;

@Injectable()
export class AuthUsersAdapter implements UserReaderPort, UserWriterPort {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly getUserByEmailUseCase: GetUserByEmailUseCase,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
  ) {}

  async create(input: CreateAuthUserInput): Promise<AuthUser> {
    const user = await this.createUserUseCase.execute(input);
    return this.toAuthUser(user);
  }

  async findByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.getUserByEmailUseCase.execute(email);
    return user === null ? null : this.toAuthUser(user);
  }

  async findById(id: string): Promise<AuthUser | null> {
    const user = await this.getUserByIdUseCase.execute(id);
    return user === null ? null : this.toAuthUser(user);
  }

  private toAuthUser(user: UsersUseCaseUser): AuthUser {
    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
