import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ConfirmImageDto {
  @ApiProperty({
    example: 'apartments/0b9dc3a0-…/f3d1a5c2.jpg',
    description: 'Object key returned by the presign endpoint',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  key!: string;

  @ApiPropertyOptional({
    default: false,
    description:
      'Mark as the cover photo. If none is marked and the apartment has no cover yet, the first image becomes the cover.',
  })
  @IsOptional()
  @IsBoolean()
  isCover?: boolean;

  @ApiPropertyOptional({
    minimum: 0,
    description: 'Display position (defaults to append order)',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ConfirmImageUploadsDto {
  @ApiProperty({ type: [ConfirmImageDto], minItems: 1, maxItems: 10 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ConfirmImageDto)
  images!: ConfirmImageDto[];
}
