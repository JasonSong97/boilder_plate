import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API process health' })
  @ApiResponse({ status: 200, description: 'API process is healthy' })
  getHealth(): ReturnType<HealthService['getHealth']> {
    return this.healthService.getHealth();
  }

  @Get('db')
  @ApiOperation({ summary: 'Check database connectivity' })
  @ApiResponse({ status: 200, description: 'Database connection is healthy' })
  getDatabaseHealth(): ReturnType<HealthService['getDatabaseHealth']> {
    return this.healthService.getDatabaseHealth();
  }
}
