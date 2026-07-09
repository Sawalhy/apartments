import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApartmentStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const trimmed = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateApartmentDto {
  @ApiProperty({ example: 'Garden-View Two-Bedroom', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(trimmed)
  unitName!: string;

  @ApiProperty({
    example: 'B2-14',
    maxLength: 30,
    description: 'Unique within the project',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Transform(trimmed)
  unitNumber!: string;

  @ApiProperty({
    example: 4850000,
    description: 'Listing price in whole currency units (max 2 decimal places)',
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(9_999_999_999)
  price!: number;

  @ApiPropertyOptional({
    example: 'EGP',
    default: 'EGP',
    pattern: '^[A-Z]{3}$',
  })
  @IsOptional()
  @Matches(/^[A-Z]{3}$/, {
    message: 'currency must be a 3-letter ISO 4217 code',
  })
  currency: string = 'EGP';

  @ApiProperty({
    example: 2,
    minimum: 0,
    maximum: 20,
    description: '0 means studio',
  })
  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms!: number;

  @ApiProperty({ example: 2, minimum: 1, maximum: 20 })
  @IsInt()
  @Min(1)
  @Max(20)
  bathrooms!: number;

  @ApiProperty({
    example: 145,
    minimum: 1,
    maximum: 10000,
    description: 'Total area in m²',
  })
  @IsInt()
  @IsPositive()
  @Max(10_000)
  areaSqm!: number;

  @ApiPropertyOptional({ example: 7, minimum: 0, maximum: 200 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(200)
  floor?: number;

  @ApiProperty({
    example:
      'Bright two-bedroom apartment overlooking the central lagoon, with a fitted kitchen and a south-facing balcony.',
    maxLength: 5000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  @Transform(trimmed)
  description!: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['Balcony', 'Underground parking', 'Clubhouse access'],
    maxItems: 30,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  amenities?: string[];

  @ApiPropertyOptional({
    enum: ApartmentStatus,
    enumName: 'ApartmentStatus',
    default: ApartmentStatus.AVAILABLE,
  })
  @IsOptional()
  @IsEnum(ApartmentStatus)
  status?: ApartmentStatus;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Attach to an existing project. Provide exactly one of projectId or projectName.',
  })
  @ValidateIf((dto: CreateApartmentDto) => dto.projectName === undefined)
  @IsUUID('4', {
    message: 'projectId must be a valid UUID (or provide projectName instead)',
  })
  projectId?: string;

  @ApiPropertyOptional({
    example: 'Palm Hills October',
    maxLength: 120,
    description:
      'Create the project on the fly (or reuse it if the name already exists). ' +
      'Provide exactly one of projectId or projectName.',
  })
  @ValidateIf((dto: CreateApartmentDto) => dto.projectId === undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(trimmed)
  projectName?: string;

  @ApiPropertyOptional({
    example: '6th of October City',
    maxLength: 120,
    description:
      'Optional city — only used when creating a new project via projectName',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(trimmed)
  projectCity?: string;
}
