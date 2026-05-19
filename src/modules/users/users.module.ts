import { Module } from '@nestjs/common';

import { USERS_REPOSITORY } from './application/ports/users.repository.port';
import { CreateUserUseCase } from './application/use-cases/create-user.use-case';
import { GetUserByEmailUseCase } from './application/use-cases/get-user-by-email.use-case';
import { GetUserByIdUseCase } from './application/use-cases/get-user-by-id.use-case';
import { PrismaUsersRepository } from './infra/persistence/prisma-users.repository';

@Module({
  providers: [
    CreateUserUseCase,
    GetUserByEmailUseCase,
    GetUserByIdUseCase,
    PrismaUsersRepository,
    {
      provide: USERS_REPOSITORY,
      useExisting: PrismaUsersRepository,
    },
  ],
  exports: [CreateUserUseCase, GetUserByEmailUseCase, GetUserByIdUseCase],
})
export class UsersModule {}
