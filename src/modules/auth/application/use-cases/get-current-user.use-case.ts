import { Inject, Injectable } from '@nestjs/common';

import { AppException } from '../../../../common/domain/errors/app.exception';
import { ErrorCode } from '../../../../common/domain/errors/error-code';
import {
  SafeAuthUser,
  USER_READER,
  UserReaderPort,
} from '../ports/user-reader.port';

@Injectable()
export class GetCurrentUserUseCase {
  constructor(
    @Inject(USER_READER)
    private readonly userReader: UserReaderPort,
  ) {}

  async execute(userId: string): Promise<SafeAuthUser> {
    const user = await this.userReader.findById(userId);
    if (user === null) {
      throw new AppException(ErrorCode.NOT_FOUND, 'User not found', 404);
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
