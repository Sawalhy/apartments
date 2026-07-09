import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: 'ok';

  @ApiProperty({ example: 'up' })
  database!: 'up';

  @ApiProperty({ example: 3600, description: 'Process uptime in seconds' })
  uptimeSeconds!: number;

  @ApiProperty({ example: '2026-07-08T12:34:56.000Z' })
  timestamp!: string;
}
