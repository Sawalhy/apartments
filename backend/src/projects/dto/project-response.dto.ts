import { ApiProperty } from '@nestjs/swagger';

export class ProjectResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f8b9a52-4c1d-4f6e-9b1a-2d7c8e5f0a11',
  })
  id!: string;

  @ApiProperty({ example: 'Palm Hills October' })
  name!: string;

  @ApiProperty({ example: '6th of October City', nullable: true, type: String })
  city!: string | null;

  @ApiProperty({
    example: 4,
    description: 'Number of apartments listed in this project',
  })
  apartmentCount!: number;
}
