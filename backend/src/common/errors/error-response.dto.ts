import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ValidationErrorDetailDto {
  @ApiProperty({
    example: 'price',
    description: 'Dot-separated path of the offending field',
  })
  field!: string;

  @ApiProperty({ type: [String], example: ['price must be a positive number'] })
  messages!: string[];
}

/**
 * The single error envelope returned by every non-2xx response.
 * Clients can rely on this exact shape regardless of what failed.
 */
export class ErrorResponseDto {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: 'Not Found', description: 'HTTP reason phrase' })
  error!: string;

  @ApiProperty({
    example: 'Apartment with id "0b9dc3a0-…" was not found',
    description: 'Human-readable explanation of the failure',
  })
  message!: string;

  @ApiPropertyOptional({
    type: [ValidationErrorDetailDto],
    description:
      'Field-level validation problems (present on 400 validation failures)',
  })
  details?: ValidationErrorDetailDto[];

  @ApiProperty({ example: '/api/v1/apartments/0b9dc3a0-…' })
  path!: string;

  @ApiProperty({ example: '2026-07-08T12:34:56.000Z' })
  timestamp!: string;
}
