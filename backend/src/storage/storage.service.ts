import {
  CreateBucketCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from '../common/config/env.validation';

export interface PresignedUploadOptions {
  key: string;
  contentType: string;
  maxSizeBytes: number;
  expiresInSeconds: number;
}

export interface PresignedUpload {
  url: string;
  fields: Record<string, string>;
}

export interface StoredObjectStat {
  sizeBytes: number;
  contentType: string;
}

/**
 * Thin wrapper around S3-compatible object storage. This project runs against
 * MinIO (an open-source S3 implementation) in docker-compose; the S3 API is the
 * de-facto industry standard for object storage, so the same code would talk to
 * any S3-compatible provider by changing configuration alone.
 *
 * Two clients are deliberately kept apart:
 *  - `internalClient` talks to storage over the internal network (HEAD checks,
 *    seeding). Inside Docker that is `http://minio:9000`.
 *  - `signingClient` signs browser-facing presigned POSTs against the *public*
 *    endpoint (`http://localhost:9000` locally). SigV4 signatures include the
 *    host, so signing against the wrong endpoint invalidates the upload.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);

  private readonly internalClient: S3Client;
  private readonly signingClient: S3Client;
  private readonly bucket: string;
  private readonly region: string;
  private readonly customEndpoint?: string;
  private readonly publicEndpoint?: string;
  private readonly forcePathStyle: boolean;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.bucket = config.get('S3_BUCKET', { infer: true });
    this.region = config.get('S3_REGION', { infer: true });
    this.customEndpoint =
      config.get('S3_ENDPOINT', { infer: true }) || undefined;
    this.publicEndpoint =
      config.get('S3_PUBLIC_ENDPOINT', { infer: true }) || this.customEndpoint;
    this.forcePathStyle = config.get('S3_FORCE_PATH_STYLE', { infer: true });

    const credentials = {
      accessKeyId: config.get('S3_ACCESS_KEY', { infer: true }),
      secretAccessKey: config.get('S3_SECRET_KEY', { infer: true }),
    };
    const shared = {
      region: this.region,
      credentials,
      forcePathStyle: this.forcePathStyle,
    };

    this.internalClient = new S3Client({
      ...shared,
      endpoint: this.customEndpoint,
    });
    this.signingClient =
      this.publicEndpoint === this.customEndpoint
        ? this.internalClient
        : new S3Client({ ...shared, endpoint: this.publicEndpoint });
  }

  /**
   * When running against a custom endpoint (MinIO), create the bucket and allow
   * anonymous reads so image URLs work without any manual setup — the whole
   * stack comes up ready from a single `docker compose up`.
   */
  async onModuleInit(): Promise<void> {
    if (this.customEndpoint) {
      await this.ensureBucketExists();
    }
  }

  async createPresignedUpload(
    options: PresignedUploadOptions,
  ): Promise<PresignedUpload> {
    const { url, fields } = await createPresignedPost(this.signingClient, {
      Bucket: this.bucket,
      Key: options.key,
      Conditions: [
        ['content-length-range', 1, options.maxSizeBytes],
        ['eq', '$Content-Type', options.contentType],
      ],
      Fields: { 'Content-Type': options.contentType },
      Expires: options.expiresInSeconds,
    });

    return { url, fields };
  }

  /** Returns object metadata, or null when the object does not exist. */
  async statObject(key: string): Promise<StoredObjectStat | null> {
    try {
      const head = await this.internalClient.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return {
        sizeBytes: head.ContentLength ?? 0,
        contentType: head.ContentType ?? 'application/octet-stream',
      };
    } catch (error) {
      if (this.isNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  /** Server-side upload — used by the database seeder for sample photos. */
  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.internalClient.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  /**
   * Public URL for an object key, derived at read time (never persisted) so the
   * bucket or endpoint can change without a data migration. Path-style URL
   * against the public endpoint — the form MinIO serves.
   */
  publicUrl = (key: string): string => {
    if (!this.publicEndpoint) {
      throw new Error(
        'S3_PUBLIC_ENDPOINT (or S3_ENDPOINT) must be set to build object URLs',
      );
    }
    return `${this.publicEndpoint.replace(/\/$/, '')}/${this.bucket}/${key}`;
  };

  private async ensureBucketExists(): Promise<void> {
    try {
      await this.internalClient.send(
        new HeadBucketCommand({ Bucket: this.bucket }),
      );
      return;
    } catch (error) {
      if (!this.isNotFound(error)) {
        throw error;
      }
    }

    try {
      await this.internalClient.send(
        new CreateBucketCommand({ Bucket: this.bucket }),
      );
      await this.internalClient.send(
        new PutBucketPolicyCommand({
          Bucket: this.bucket,
          Policy: JSON.stringify({
            Version: '2012-10-17',
            Statement: [
              {
                Effect: 'Allow',
                Principal: { AWS: ['*'] },
                Action: ['s3:GetObject'],
                Resource: [`arn:aws:s3:::${this.bucket}/*`],
              },
            ],
          }),
        }),
      );
      this.logger.log(
        `Created bucket "${this.bucket}" with anonymous read access`,
      );
    } catch (error) {
      // Benign race: another instance created it between HEAD and CREATE.
      const name = (error as { name?: string }).name;
      if (
        name !== 'BucketAlreadyOwnedByYou' &&
        name !== 'BucketAlreadyExists'
      ) {
        throw error;
      }
    }
  }

  private isNotFound(error: unknown): boolean {
    const candidate = error as {
      name?: string;
      $metadata?: { httpStatusCode?: number };
    };
    return (
      candidate.name === 'NotFound' ||
      candidate.name === 'NoSuchBucket' ||
      candidate.name === 'NoSuchKey' ||
      candidate.$metadata?.httpStatusCode === 404
    );
  }
}
