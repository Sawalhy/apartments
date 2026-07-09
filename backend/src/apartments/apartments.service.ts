import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DuplicateEntityError,
  EntityNotFoundError,
  InvalidInputError,
} from '../common/errors/domain.errors';
import {
  buildPaginationMeta,
  PaginatedResponseDto,
} from '../common/pagination/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  ApartmentWithRelations,
  toApartmentDetails,
  toApartmentListItem,
} from './apartment.mapper';
import {
  ApartmentDetailsDto,
  ApartmentListItemDto,
} from './dto/apartment-response.dto';
import { CreateApartmentDto } from './dto/create-apartment.dto';
import {
  ApartmentSortOption,
  ListApartmentsQueryDto,
} from './dto/list-apartments-query.dto';

const APARTMENT_INCLUDE = {
  project: true,
  images: true,
} satisfies Prisma.ApartmentInclude;

const SORT_ORDERINGS: Record<
  ApartmentSortOption,
  Prisma.ApartmentOrderByWithRelationInput[]
> = {
  // id as deterministic tie-breaker for stable pagination
  [ApartmentSortOption.Newest]: [{ createdAt: 'desc' }, { id: 'desc' }],
  [ApartmentSortOption.PriceAsc]: [{ price: 'asc' }, { id: 'asc' }],
  [ApartmentSortOption.PriceDesc]: [{ price: 'desc' }, { id: 'asc' }],
};

@Injectable()
export class ApartmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async list(
    query: ListApartmentsQueryDto,
  ): Promise<PaginatedResponseDto<ApartmentListItemDto>> {
    const where = this.buildListFilter(query);

    const [totalItems, apartments] = await this.prisma.$transaction([
      this.prisma.apartment.count({ where }),
      this.prisma.apartment.findMany({
        where,
        orderBy: SORT_ORDERINGS[query.sort],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: APARTMENT_INCLUDE,
      }),
    ]);

    return {
      data: apartments.map((apartment) =>
        toApartmentListItem(apartment, this.storage.publicUrl),
      ),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  async getById(apartmentId: string): Promise<ApartmentDetailsDto> {
    const apartment = await this.prisma.apartment.findUnique({
      where: { id: apartmentId },
      include: APARTMENT_INCLUDE,
    });

    if (!apartment) {
      throw new EntityNotFoundError('Apartment', apartmentId);
    }

    return toApartmentDetails(apartment, this.storage.publicUrl);
  }

  async create(dto: CreateApartmentDto): Promise<ApartmentDetailsDto> {
    const project = await this.resolveProject(dto);

    let apartment: ApartmentWithRelations;
    try {
      apartment = await this.prisma.apartment.create({
        data: {
          unitName: dto.unitName,
          unitNumber: dto.unitNumber,
          description: dto.description,
          price: new Prisma.Decimal(dto.price),
          currency: dto.currency,
          bedrooms: dto.bedrooms,
          bathrooms: dto.bathrooms,
          areaSqm: dto.areaSqm,
          floor: dto.floor ?? null,
          amenities: dto.amenities ?? [],
          ...(dto.status ? { status: dto.status } : {}),
          project,
        },
        include: APARTMENT_INCLUDE,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DuplicateEntityError(
          'Apartment',
          `unit number "${dto.unitNumber}" is already listed in this project`,
        );
      }
      throw error;
    }

    return toApartmentDetails(apartment, this.storage.publicUrl);
  }

  private buildListFilter(
    query: ListApartmentsQueryDto,
  ): Prisma.ApartmentWhereInput {
    const where: Prisma.ApartmentWhereInput = {};

    if (query.search) {
      where.OR = [
        { unitName: { contains: query.search, mode: 'insensitive' } },
        { unitNumber: { contains: query.search, mode: 'insensitive' } },
        {
          project: {
            is: { name: { contains: query.search, mode: 'insensitive' } },
          },
        },
      ];
    }
    if (query.projectId) {
      where.projectId = query.projectId;
    }
    if (query.minBedrooms !== undefined) {
      where.bedrooms = { gte: query.minBedrooms };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }
    if (query.status) {
      where.status = query.status;
    }

    return where;
  }

  /**
   * Resolves the target project from the mutually exclusive inputs:
   * an existing project id, or a project name to create/reuse on the fly.
   */
  private async resolveProject(
    dto: CreateApartmentDto,
  ): Promise<Prisma.ProjectCreateNestedOneWithoutApartmentsInput> {
    if (dto.projectId && dto.projectName) {
      throw new InvalidInputError(
        'Provide either projectId or projectName, not both',
      );
    }

    if (dto.projectId) {
      const exists = await this.prisma.project.findUnique({
        where: { id: dto.projectId },
        select: { id: true },
      });
      if (!exists) {
        throw new EntityNotFoundError('Project', dto.projectId);
      }
      return { connect: { id: dto.projectId } };
    }

    // Validation guarantees projectName is present when projectId is absent.
    return {
      connectOrCreate: {
        where: { name: dto.projectName! },
        create: { name: dto.projectName!, city: dto.projectCity ?? null },
      },
    };
  }
}
