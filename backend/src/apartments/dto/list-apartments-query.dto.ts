import { ApiPropertyOptional } from '@nestjs/swagger';
import { ApartmentStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination.dto';

export enum ApartmentSortOption {
  Newest = 'newest',
  PriceAsc = 'price_asc',
  PriceDesc = 'price_desc',
}

export class ListApartmentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: 'palm',
    maxLength: 200,
    description:
      'Case-insensitive substring match against unit name, unit number, or project name',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : (value as string),
  )
  search?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Only apartments in this project',
  })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 20,
    description: 'Minimum number of bedrooms',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  minBedrooms?: number;

  @ApiPropertyOptional({ minimum: 0, description: 'Minimum price (inclusive)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 0, description: 'Maximum price (inclusive)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: ApartmentStatus, enumName: 'ApartmentStatus' })
  @IsOptional()
  @IsEnum(ApartmentStatus)
  status?: ApartmentStatus;

  @ApiPropertyOptional({
    enum: ApartmentSortOption,
    enumName: 'ApartmentSortOption',
    default: ApartmentSortOption.Newest,
  })
  @IsOptional()
  @IsEnum(ApartmentSortOption)
  sort: ApartmentSortOption = ApartmentSortOption.Newest;
}
