import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

const toBoolean = ({ value }: { value: unknown }): boolean =>
  value === true || value === 'true' || value === '1';

/**
 * Every environment variable the application reads, validated once at boot.
 * A missing or malformed value fails fast with a readable message instead of
 * surfacing later as a confusing runtime error.
 */
export class EnvironmentVariables {
  @IsOptional()
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  /**
   * S3-compatible storage endpoint. Points at the MinIO container
   * (`http://minio:9000`) in docker-compose.
   */
  @IsOptional()
  @IsString()
  S3_ENDPOINT?: string;

  /**
   * Browser-reachable storage endpoint. Presigned uploads are signed against
   * this host — the signature must match the URL the browser actually posts to.
   * Defaults to S3_ENDPOINT when unset.
   */
  @IsOptional()
  @IsString()
  S3_PUBLIC_ENDPOINT?: string;

  @IsString()
  @IsNotEmpty()
  S3_REGION: string = 'us-east-1';

  @IsString()
  @IsNotEmpty()
  S3_BUCKET!: string;

  @IsString()
  @IsNotEmpty()
  S3_ACCESS_KEY!: string;

  @IsString()
  @IsNotEmpty()
  S3_SECRET_KEY!: string;

  /** Path-style URLs (endpoint/bucket/key) — required by MinIO. */
  @Transform(toBoolean)
  @IsBoolean()
  S3_FORCE_PATH_STYLE: boolean = false;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  MAX_IMAGE_SIZE_MB: number = 5;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  MAX_IMAGES_PER_APARTMENT: number = 10;

  /** Seed sample data (projects, apartments, photos) into an empty database on boot. */
  @Transform(toBoolean)
  @IsBoolean()
  SEED_ON_START: boolean = false;
}

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const problems = errors
      .map((error) => Object.values(error.constraints ?? {}).join(', '))
      .join('\n  - ');
    throw new Error(`Environment validation failed:\n  - ${problems}`);
  }

  return validated;
}
