import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { UsersModule } from '../users/users.module';
import { PASSWORD_HASHER } from './application/ports/password-hasher.port';
import { TOKEN_GENERATOR } from './application/ports/token-generator.port';
import { USER_READER } from './application/ports/user-reader.port';
import { USER_WRITER } from './application/ports/user-writer.port';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { SignupUseCase } from './application/use-cases/signup.use-case';
import { Argon2PasswordHasher } from './infra/security/argon2-password-hasher';
import { JwtTokenGenerator } from './infra/security/jwt-token-generator';
import { AuthUsersAdapter } from './infra/users/auth-users.adapter';
import { AuthController } from './interface/controllers/auth.controller';
import { JwtStrategy } from './interface/strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const expiresIn = configService.get<string>(
          'JWT_EXPIRES_IN',
          '1h',
        ) as NonNullable<JwtModuleOptions['signOptions']>['expiresIn'];

        return {
          secret: configService.getOrThrow<string>('JWT_SECRET'),
          signOptions: {
            expiresIn,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    SignupUseCase,
    LoginUseCase,
    GetCurrentUserUseCase,
    JwtStrategy,
    Argon2PasswordHasher,
    JwtTokenGenerator,
    AuthUsersAdapter,
    {
      provide: PASSWORD_HASHER,
      useExisting: Argon2PasswordHasher,
    },
    {
      provide: TOKEN_GENERATOR,
      useExisting: JwtTokenGenerator,
    },
    {
      provide: USER_READER,
      useExisting: AuthUsersAdapter,
    },
    {
      provide: USER_WRITER,
      useExisting: AuthUsersAdapter,
    },
  ],
})
export class AuthModule {}
