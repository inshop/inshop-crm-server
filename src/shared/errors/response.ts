import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

// The answer of every refusal: the request id, the status and a fixed text.
export class ErrorResponse {
  @Expose()
  @ApiProperty({ example: '3f0c9a7e-2d5b-4c1a-9e8f-7b6a5d4c3b2a' })
  id: string;

  @Expose()
  @ApiProperty({ example: 503 })
  statusCode: number;

  @Expose()
  @ApiProperty({ example: 'Service Unavailable' })
  message: string;

  constructor(id: string, statusCode: number, message: string) {
    this.id = id;
    this.statusCode = statusCode;
    this.message = message;
  }
}
