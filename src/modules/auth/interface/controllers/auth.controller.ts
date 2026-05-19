import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  CurrentUser,
  CurrentUserPayload,
} from '../../../../common/interface/decorators/current-user.decorator';
import { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { SignupUseCase } from '../../application/use-cases/signup.use-case';
import { AuthTokenResponseDto, UserResponseDto } from '../dto/auth-response.dto';
import { LoginRequestDto } from '../dto/login-request.dto';
import { SignupRequestDto } from '../dto/signup-request.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly signupUseCase: SignupUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
  ) {}

  @Post('signup')
  @ApiOperation({ summary: 'Create a user account' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  signup(@Body() body: SignupRequestDto): Promise<UserResponseDto> {
    return this.signupUseCase.execute(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Issue an access token' })
  @ApiResponse({ status: 200, type: AuthTokenResponseDto })
  async login(@Body() body: LoginRequestDto): Promise<AuthTokenResponseDto> {
    const token = await this.loginUseCase.execute(body);
    return {
      accessToken: token.accessToken,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the current authenticated user' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  me(@CurrentUser() currentUser: CurrentUserPayload): Promise<UserResponseDto> {
    return this.getCurrentUserUseCase.execute(currentUser.userId);
  }
}
