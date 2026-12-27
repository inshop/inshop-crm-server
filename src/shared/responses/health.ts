import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

// The answer of GET /health when the database answers.
export class HealthResponse {
  @Expose()
  @ApiProperty({ example: 'ok' })
  status: string;

  constructor(status: string) {
    this.status = status;
  }
}
