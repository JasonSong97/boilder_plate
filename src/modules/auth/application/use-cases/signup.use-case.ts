import { Inject, Injectable } from '@nestjs/common';

import {
  PASSWORD_HASHER,
  PasswordHasherPort,
} from '../ports/password-hasher.port';
import { SafeAuthUser } from '../ports/user-reader.port';
import { USER_WRITER, UserWriterPort } from '../ports/user-writer.port';

export interface SignupCommand {
  email: string;
  name?: string;
  password: string;
}

@Injectable()
export class SignupUseCase {
  constructor(
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(USER_WRITER)
    private readonly userWriter: UserWriterPort,
  ) {}

  async execute(command: SignupCommand): Promise<SafeAuthUser> {
    const passwordHash = await this.passwordHasher.hash(command.password);
    const user = await this.userWriter.create({
      email: command.email,
      passwordHash,
      name: command.name,
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
