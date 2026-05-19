import { Inject, Injectable } from '@nestjs/common';

import { AppException } from '../../../../common/domain/errors/app.exception';
import { ErrorCode } from '../../../../common/domain/errors/error-code';
import { User } from '../../domain/user.entity';
import {
  CreateUserInput,
  USERS_REPOSITORY,
  UsersRepositoryPort,
} from '../ports/users.repository.port';

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: UsersRepositoryPort,
  ) {}

  async execute(input: CreateUserInput): Promise<User> {
    const existingUser = await this.usersRepository.findByEmail(input.email);
    if (existingUser !== null) {
      throw new AppException(ErrorCode.CONFLICT, 'Email already exists', 409);
    }

    return this.usersRepository.create(input);
  }
}
