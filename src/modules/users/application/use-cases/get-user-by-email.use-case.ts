import { Inject, Injectable } from '@nestjs/common';

import { User } from '../../domain/user.entity';
import {
  USERS_REPOSITORY,
  UsersRepositoryPort,
} from '../ports/users.repository.port';

@Injectable()
export class GetUserByEmailUseCase {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: UsersRepositoryPort,
  ) {}

  execute(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }
}
