import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../prisma/prisma.service';
import { HealthCheckerPort } from '../../application/ports/health-checker.port';

@Injectable()
export class PrismaHealthChecker implements HealthCheckerPort {
  constructor(private readonly prismaService: PrismaService) {}

  async checkDatabase(): Promise<void> {
    await this.prismaService.$queryRaw`SELECT 1`;
  }
}
