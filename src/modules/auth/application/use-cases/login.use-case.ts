import { Inject, Injectable } from '@nestjs/common';

import { AppException } from '../../../../common/domain/errors/app.exception';
import { ErrorCode } from '../../../../common/domain/errors/error-code';
import { AuthToken } from '../../domain/auth-token.value-object';
import {
  PASSWORD_HASHER,
  PasswordHasherPort,
} from '../ports/password-hasher.port';
import {
  TOKEN_GENERATOR,
  TokenGeneratorPort,
} from '../ports/token-generator.port';
import { USER_READER, UserReaderPort } from '../ports/user-reader.port';

export interface LoginCommand {
  email: string;
  password: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_READER)
    private readonly userReader: UserReaderPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(TOKEN_GENERATOR)
    private readonly tokenGenerator: TokenGeneratorPort,
  ) {}

  async execute(command: LoginCommand): Promise<AuthToken> {
    const user = await this.userReader.findByEmail(command.email);
    if (user === null) {
      throw new AppException(ErrorCode.UNAUTHORIZED, 'Invalid credentials', 401);
    }

    const passwordMatches = await this.passwordHasher.verify(
      user.passwordHash,
      command.password,
    );
    if (!passwordMatches) {
      throw new AppException(ErrorCode.UNAUTHORIZED, 'Invalid credentials', 401);
    }

    const accessToken = await this.tokenGenerator.generateAccessToken({
      sub: user.id,
      email: user.email,
    });

    return new AuthToken(accessToken);
  }
}
