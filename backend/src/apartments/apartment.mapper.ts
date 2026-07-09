import { ApartmentImage, Prisma } from '@prisma/client';
import {
  ApartmentDetailsDto,
  ApartmentImageDto,
  ApartmentListItemDto,
} from './dto/apartment-response.dto';

export type ApartmentWithRelations = Prisma.ApartmentGetPayload<{
  include: { project: true; images: true };
}>;

/** Builds a public URL for an object key — injected so mappers stay pure. */
export type ImageUrlBuilder = (key: string) => string;

const decimalToNumber = (value: Prisma.Decimal): number => value.toNumber();

/** Cover photo first, then explicit sort order, then upload time. */
function sortImages(images: ApartmentImage[]): ApartmentImage[] {
  return [...images].sort(
    (a, b) =>
      Number(b.isCover) - Number(a.isCover) ||
      a.sortOrder - b.sortOrder ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

function toImageDto(
  image: ApartmentImage,
  buildUrl: ImageUrlBuilder,
): ApartmentImageDto {
  return {
    id: image.id,
    key: image.s3Key,
    url: buildUrl(image.s3Key),
    isCover: image.isCover,
    sortOrder: image.sortOrder,
  };
}

function toSummaryFields(apartment: ApartmentWithRelations) {
  return {
    id: apartment.id,
    unitName: apartment.unitName,
    unitNumber: apartment.unitNumber,
    price: decimalToNumber(apartment.price),
    currency: apartment.currency,
    bedrooms: apartment.bedrooms,
    bathrooms: apartment.bathrooms,
    areaSqm: apartment.areaSqm,
    status: apartment.status,
    project: {
      id: apartment.project.id,
      name: apartment.project.name,
      city: apartment.project.city,
    },
    createdAt: apartment.createdAt.toISOString(),
  };
}

export function toApartmentListItem(
  apartment: ApartmentWithRelations,
  buildUrl: ImageUrlBuilder,
): ApartmentListItemDto {
  const [cover] = sortImages(apartment.images);
  return {
    ...toSummaryFields(apartment),
    coverImage: cover ? toImageDto(cover, buildUrl) : null,
  };
}

export function toApartmentDetails(
  apartment: ApartmentWithRelations,
  buildUrl: ImageUrlBuilder,
): ApartmentDetailsDto {
  return {
    ...toSummaryFields(apartment),
    description: apartment.description,
    floor: apartment.floor,
    amenities: apartment.amenities,
    images: sortImages(apartment.images).map((image) =>
      toImageDto(image, buildUrl),
    ),
    updatedAt: apartment.updatedAt.toISOString(),
  };
}
