import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApartmentStatus } from '@prisma/client';

export class ProjectSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Palm Hills October' })
  name!: string;

  @ApiProperty({ example: '6th of October City', nullable: true, type: String })
  city!: string | null;
}

export class ApartmentImageDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({
    example: 'apartments/0b9dc3a0-…/a1b2c3d4.jpg',
    description: 'Object key inside the storage bucket (stable identifier)',
  })
  key!: string;

  @ApiProperty({
    example:
      'http://localhost:9000/apartment-images/apartments/0b9dc3a0-…/a1b2c3d4.jpg',
    description: 'Public URL derived from the key at read time',
  })
  url!: string;

  @ApiProperty({ example: true })
  isCover!: boolean;

  @ApiProperty({ example: 0 })
  sortOrder!: number;
}

export class ApartmentSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Garden-View Two-Bedroom' })
  unitName!: string;

  @ApiProperty({ example: 'B2-14' })
  unitNumber!: string;

  @ApiProperty({
    example: 4850000,
    description: 'Price in whole currency units',
  })
  price!: number;

  @ApiProperty({ example: 'EGP' })
  currency!: string;

  @ApiProperty({ example: 2 })
  bedrooms!: number;

  @ApiProperty({ example: 2 })
  bathrooms!: number;

  @ApiProperty({ example: 145, description: 'Total area in m²' })
  areaSqm!: number;

  @ApiProperty({ enum: ApartmentStatus, enumName: 'ApartmentStatus' })
  status!: ApartmentStatus;

  @ApiProperty({ type: ProjectSummaryDto })
  project!: ProjectSummaryDto;

  @ApiProperty({ example: '2026-07-08T12:34:56.000Z' })
  createdAt!: string;
}

/** Compact shape used by the listing grid. */
export class ApartmentListItemDto extends ApartmentSummaryDto {
  @ApiPropertyOptional({
    type: ApartmentImageDto,
    nullable: true,
    description: 'The cover photo, or null when no photos are attached yet',
  })
  coverImage!: ApartmentImageDto | null;
}

/** Full shape returned by the details endpoint and after creation. */
export class ApartmentDetailsDto extends ApartmentSummaryDto {
  @ApiProperty({
    example: 'Bright two-bedroom apartment overlooking the central lagoon…',
  })
  description!: string;

  @ApiProperty({ example: 7, nullable: true, type: Number })
  floor!: number | null;

  @ApiProperty({ type: [String], example: ['Balcony', 'Underground parking'] })
  amenities!: string[];

  @ApiProperty({
    type: [ApartmentImageDto],
    description: 'Cover photo first, then by sort order',
  })
  images!: ApartmentImageDto[];

  @ApiProperty({ example: '2026-07-08T12:34:56.000Z' })
  updatedAt!: string;
}
