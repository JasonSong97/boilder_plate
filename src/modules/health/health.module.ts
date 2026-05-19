import { Module } from '@nestjs/common';

import { HEALTH_CHECKER } from './application/ports/health-checker.port';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { PrismaHealthChecker } from './infra/persistence/prisma-health-checker';

@Module({
  controllers: [HealthController],
  providers: [
    HealthService,
    PrismaHealthChecker,
    {
      provide: HEALTH_CHECKER,
      useExisting: PrismaHealthChecker,
    },
  ],
})
export class HealthModule {}
