import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export const ALLOWED_IMAGE_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type AllowedImageContentType =
  (typeof ALLOWED_IMAGE_CONTENT_TYPES)[number];

export class ImageUploadRequestDto {
  @ApiProperty({
    example: 'living-room.jpg',
    maxLength: 200,
    description:
      'Original file name (informational only — storage keys are server-generated)',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  fileName!: string;

  @ApiProperty({ enum: ALLOWED_IMAGE_CONTENT_TYPES, example: 'image/jpeg' })
  @IsIn(ALLOWED_IMAGE_CONTENT_TYPES)
  contentType!: AllowedImageContentType;

  @ApiProperty({
    example: 412345,
    description:
      'Exact file size in bytes — validated against the configured limit',
  })
  @IsInt()
  @IsPositive()
  sizeBytes!: number;
}

export class RequestImageUploadsDto {
  @ApiProperty({ type: [ImageUploadRequestDto], minItems: 1, maxItems: 10 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ImageUploadRequestDto)
  files!: ImageUploadRequestDto[];
}
