import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { EnvironmentVariables } from '../common/config/env.validation';
import {
  DuplicateEntityError,
  EntityNotFoundError,
  InvalidInputError,
  UploadVerificationError,
} from '../common/errors/domain.errors';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { ApartmentsService } from './apartments.service';
import { ApartmentDetailsDto } from './dto/apartment-response.dto';
import { ConfirmImageUploadsDto } from './dto/confirm-image-uploads.dto';
import {
  ALLOWED_IMAGE_CONTENT_TYPES,
  AllowedImageContentType,
  ImageUploadRequestDto,
  RequestImageUploadsDto,
} from './dto/request-image-uploads.dto';
import { RequestImageUploadsResponseDto } from './dto/presigned-upload-response.dto';

const UPLOAD_EXPIRY_SECONDS = 300;

const FILE_EXTENSIONS: Record<AllowedImageContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Photo upload lifecycle for an apartment:
 *
 *  1. `requestUploads` — validates limits and issues short-lived presigned POST
 *     policies. The browser then uploads straight to object storage; the file
 *     bytes never pass through this API.
 *  2. `confirmUploads` — re-verifies each object actually exists in storage
 *     (size and content type included) before persisting database records.
 */
@Injectable()
export class ApartmentImagesService {
  private readonly maxSizeBytes: number;
  private readonly maxImagesPerApartment: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly apartmentsService: ApartmentsService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.maxSizeBytes =
      config.get('MAX_IMAGE_SIZE_MB', { infer: true }) * 1024 * 1024;
    this.maxImagesPerApartment = config.get('MAX_IMAGES_PER_APARTMENT', {
      infer: true,
    });
  }

  async requestUploads(
    apartmentId: string,
    dto: RequestImageUploadsDto,
  ): Promise<RequestImageUploadsResponseDto> {
    await this.assertApartmentExists(apartmentId);
    await this.assertImageCapacity(apartmentId, dto.files.length);
    dto.files.forEach((file) => this.assertFileSizeAllowed(file));

    const uploads = await Promise.all(
      dto.files.map(async (file) => {
        const key = this.buildObjectKey(apartmentId, file.contentType);
        const presigned = await this.storage.createPresignedUpload({
          key,
          contentType: file.contentType,
          maxSizeBytes: this.maxSizeBytes,
          expiresInSeconds: UPLOAD_EXPIRY_SECONDS,
        });

        return {
          key,
          url: presigned.url,
          fields: presigned.fields,
          expiresInSeconds: UPLOAD_EXPIRY_SECONDS,
        };
      }),
    );

    return { uploads, maxSizeBytes: this.maxSizeBytes };
  }

  async confirmUploads(
    apartmentId: string,
    dto: ConfirmImageUploadsDto,
  ): Promise<ApartmentDetailsDto> {
    await this.assertApartmentExists(apartmentId);
    await this.assertImageCapacity(apartmentId, dto.images.length);
    this.assertKeysBelongToApartment(
      apartmentId,
      dto.images.map((image) => image.key),
    );
    await this.assertKeysNotAlreadyConfirmed(
      dto.images.map((image) => image.key),
    );
    await Promise.all(
      dto.images.map((image) => this.verifyUploadedObject(image.key)),
    );

    const [existingImageCount, existingCoverCount] =
      await this.prisma.$transaction([
        this.prisma.apartmentImage.count({ where: { apartmentId } }),
        this.prisma.apartmentImage.count({
          where: { apartmentId, isCover: true },
        }),
      ]);

    // Exactly one cover per apartment: the first explicitly marked image wins;
    // otherwise the first upload becomes the cover when none exists yet.
    const requestedCoverIndex = dto.images.findIndex((image) => image.isCover);
    const coverIndex =
      requestedCoverIndex >= 0
        ? requestedCoverIndex
        : existingCoverCount === 0
          ? 0
          : -1;

    await this.prisma.$transaction(async (tx) => {
      if (coverIndex >= 0) {
        await tx.apartmentImage.updateMany({
          where: { apartmentId, isCover: true },
          data: { isCover: false },
        });
      }
      await tx.apartmentImage.createMany({
        data: dto.images.map((image, index) => ({
          apartmentId,
          s3Key: image.key,
          sortOrder: image.sortOrder ?? existingImageCount + index,
          isCover: index === coverIndex,
        })),
      });
    });

    return this.apartmentsService.getById(apartmentId);
  }

  private buildObjectKey(
    apartmentId: string,
    contentType: AllowedImageContentType,
  ): string {
    return `apartments/${apartmentId}/${randomUUID()}.${FILE_EXTENSIONS[contentType]}`;
  }

  private async assertApartmentExists(apartmentId: string): Promise<void> {
    const apartment = await this.prisma.apartment.findUnique({
      where: { id: apartmentId },
      select: { id: true },
    });
    if (!apartment) {
      throw new EntityNotFoundError('Apartment', apartmentId);
    }
  }

  private async assertImageCapacity(
    apartmentId: string,
    incomingCount: number,
  ): Promise<void> {
    const existingCount = await this.prisma.apartmentImage.count({
      where: { apartmentId },
    });
    if (existingCount + incomingCount > this.maxImagesPerApartment) {
      throw new InvalidInputError(
        `An apartment can have at most ${this.maxImagesPerApartment} photos ` +
          `(${existingCount} already attached, ${incomingCount} requested)`,
      );
    }
  }

  private assertFileSizeAllowed(file: ImageUploadRequestDto): void {
    if (file.sizeBytes > this.maxSizeBytes) {
      const sizeMb = (file.sizeBytes / 1024 / 1024).toFixed(1);
      const limitMb = Math.round(this.maxSizeBytes / 1024 / 1024);
      throw new InvalidInputError(
        `"${file.fileName}" is ${sizeMb} MB — the limit is ${limitMb} MB per photo`,
      );
    }
  }

  /** Uploads may only be attached to the apartment whose presign issued them. */
  private assertKeysBelongToApartment(
    apartmentId: string,
    keys: string[],
  ): void {
    const requiredPrefix = `apartments/${apartmentId}/`;
    for (const key of keys) {
      if (!key.startsWith(requiredPrefix)) {
        throw new InvalidInputError(
          `Object key "${key}" does not belong to apartment ${apartmentId}`,
        );
      }
    }
  }

  private async assertKeysNotAlreadyConfirmed(keys: string[]): Promise<void> {
    const existing = await this.prisma.apartmentImage.findFirst({
      where: { s3Key: { in: keys } },
      select: { s3Key: true },
    });
    if (existing) {
      throw new DuplicateEntityError(
        'Image',
        `object "${existing.s3Key}" is already confirmed`,
      );
    }
  }

  /** The storage object is the source of truth — HEAD it before trusting the client. */
  private async verifyUploadedObject(key: string): Promise<void> {
    const stat = await this.storage.statObject(key);

    if (!stat) {
      throw new UploadVerificationError(
        `Object "${key}" was not found in storage — upload it before confirming`,
      );
    }
    if (stat.sizeBytes > this.maxSizeBytes) {
      throw new UploadVerificationError(
        `Object "${key}" exceeds the ${Math.round(this.maxSizeBytes / 1024 / 1024)} MB size limit`,
      );
    }
    if (
      !ALLOWED_IMAGE_CONTENT_TYPES.includes(
        stat.contentType as AllowedImageContentType,
      )
    ) {
      throw new UploadVerificationError(
        `Object "${key}" has unsupported content type "${stat.contentType}"`,
      );
    }
  }
}
