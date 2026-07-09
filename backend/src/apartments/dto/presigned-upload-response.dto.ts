import { ApiProperty } from '@nestjs/swagger';

export class PresignedUploadDto {
  @ApiProperty({
    example: 'apartments/0b9dc3a0-…/f3d1a5c2.jpg',
    description:
      'Server-generated object key — echo it back to the confirm endpoint after uploading',
  })
  key!: string;

  @ApiProperty({
    example: 'http://localhost:9000/apartment-images',
    description: 'URL to POST the multipart/form-data upload to',
  })
  url!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    description:
      'Signed policy fields that must be included in the form data before the file field',
  })
  fields!: Record<string, string>;

  @ApiProperty({ example: 300 })
  expiresInSeconds!: number;
}

export class RequestImageUploadsResponseDto {
  @ApiProperty({ type: [PresignedUploadDto] })
  uploads!: PresignedUploadDto[];

  @ApiProperty({
    example: 5242880,
    description:
      'Hard per-file size limit (bytes) enforced by the storage policy',
  })
  maxSizeBytes!: number;
}
