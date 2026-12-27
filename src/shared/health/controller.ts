import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { DatabaseReachable } from '../database/index.js';
import { ErrorResponse } from '../errors/index.js';
import { HealthResponse } from '../responses/index.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseReachable) {}

  @Get()
  @ApiOkResponse({ type: HealthResponse })
  @ApiServiceUnavailableResponse({ type: ErrorResponse })
  async health(): Promise<HealthResponse> {
    if (!(await this.database.reachable())) {
      throw new ServiceUnavailableException();
    }
    return new HealthResponse('ok');
  }
}
