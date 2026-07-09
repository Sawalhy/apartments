import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { EnvironmentVariables } from '../common/config/env.validation';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { SEED_PROJECTS, SeedApartment } from './seed-data';

const PHOTO_DOWNLOAD_TIMEOUT_MS = 8_000;

/**
 * Seeds sample projects and apartments (with photos uploaded into object
 * storage) so the app is demonstrable immediately after `docker compose up`.
 *
 * Runs only when SEED_ON_START=true and the database is empty, so restarts
 * and user-created data are never touched. Photo downloads are best-effort:
 * if the machine is offline, seeding completes without photos and the app
 * remains fully functional.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.get('SEED_ON_START', { infer: true })) {
      return;
    }

    const existingProjects = await this.prisma.project.count();
    if (existingProjects > 0) {
      this.logger.log('Database already contains data — skipping seed');
      return;
    }

    this.logger.log('Seeding sample data…');
    let apartmentCount = 0;
    let photoCount = 0;

    for (const seedProject of SEED_PROJECTS) {
      const project = await this.prisma.project.create({
        data: {
          name: seedProject.name,
          city: seedProject.city,
          description: seedProject.description,
        },
      });

      for (const seedApartment of seedProject.apartments) {
        const apartment = await this.prisma.apartment.create({
          data: {
            unitName: seedApartment.unitName,
            unitNumber: seedApartment.unitNumber,
            description: seedApartment.description,
            price: new Prisma.Decimal(seedApartment.price),
            bedrooms: seedApartment.bedrooms,
            bathrooms: seedApartment.bathrooms,
            areaSqm: seedApartment.areaSqm,
            floor: seedApartment.floor ?? null,
            amenities: seedApartment.amenities,
            ...(seedApartment.status ? { status: seedApartment.status } : {}),
            projectId: project.id,
          },
        });

        apartmentCount += 1;
        photoCount += await this.attachSamplePhotos(
          apartment.id,
          seedApartment,
        );
      }
    }

    this.logger.log(
      `Seeded ${SEED_PROJECTS.length} projects, ${apartmentCount} apartments, ${photoCount} photos`,
    );
  }

  private async attachSamplePhotos(
    apartmentId: string,
    seedApartment: SeedApartment,
  ): Promise<number> {
    const imageRows: Prisma.ApartmentImageCreateManyInput[] = [];

    for (const [index, photoId] of seedApartment.samplePhotoIds.entries()) {
      const photo = await this.downloadSamplePhoto(photoId);
      if (!photo) {
        continue;
      }

      const key = `apartments/${apartmentId}/seed-${photoId}.jpg`;
      await this.storage.putObject(key, photo, 'image/jpeg');
      imageRows.push({
        apartmentId,
        s3Key: key,
        sortOrder: index,
        isCover: imageRows.length === 0,
      });
    }

    if (imageRows.length > 0) {
      await this.prisma.apartmentImage.createMany({ data: imageRows });
    }
    return imageRows.length;
  }

  private async downloadSamplePhoto(photoId: number): Promise<Buffer | null> {
    const url = `https://picsum.photos/id/${photoId}/1200/800.jpg`;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(PHOTO_DOWNLOAD_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Skipping sample photo ${photoId} (${reason})`);
      return null;
    }
  }
}
