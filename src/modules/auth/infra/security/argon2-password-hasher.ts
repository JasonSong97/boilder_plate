import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

import { PasswordHasherPort } from '../../application/ports/password-hasher.port';

@Injectable()
export class Argon2PasswordHasher implements PasswordHasherPort {
  hash(plainTextPassword: string): Promise<string> {
    return argon2.hash(plainTextPassword);
  }

  verify(passwordHash: string, plainTextPassword: string): Promise<boolean> {
    return argon2.verify(passwordHash, plainTextPassword);
  }
}
