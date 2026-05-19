import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  HEALTH_CHECKER,
  HealthCheckerPort,
} from './application/ports/health-checker.port';

interface HealthResponse {
  service: string;
  status: 'ok';
  timestamp: string;
}

interface DatabaseHealthResponse {
  database: 'connected';
  status: 'ok';
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(HEALTH_CHECKER)
    private readonly healthChecker: HealthCheckerPort,
  ) {}

  getHealth(): HealthResponse {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: this.configService.get<string>('APP_NAME', 'backend-boilerplate'),
    };
  }

  async getDatabaseHealth(): Promise<DatabaseHealthResponse> {
    await this.healthChecker.checkDatabase();

    return {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
