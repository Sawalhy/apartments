/** API contract types — mirrors the backend response DTOs. */

export type ApartmentStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export interface ProjectSummary {
  id: string;
  name: string;
  city: string | null;
}

export interface Project extends ProjectSummary {
  apartmentCount: number;
}

export interface ApartmentImage {
  id: string;
  key: string;
  url: string;
  isCover: boolean;
  sortOrder: number;
}

export interface ApartmentSummary {
  id: string;
  unitName: string;
  unitNumber: string;
  price: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  status: ApartmentStatus;
  project: ProjectSummary;
  createdAt: string;
}

export interface ApartmentListItem extends ApartmentSummary {
  coverImage: ApartmentImage | null;
}

export interface ApartmentDetails extends ApartmentSummary {
  description: string;
  floor: number | null;
  amenities: string[];
  images: ApartmentImage[];
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface Paginated<TData> {
  data: TData[];
  meta: PaginationMeta;
}

export interface ValidationErrorDetail {
  field: string;
  messages: string[];
}

/** The single error envelope every backend failure responds with. */
export interface ApiErrorPayload {
  statusCode: number;
  error: string;
  message: string;
  details?: ValidationErrorDetail[];
  path: string;
  timestamp: string;
}

export interface CreateApartmentInput {
  unitName: string;
  unitNumber: string;
  price: number;
  currency?: string;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  floor?: number;
  description: string;
  amenities?: string[];
  status?: ApartmentStatus;
  projectId?: string;
  projectName?: string;
  projectCity?: string;
}

export interface ImageUploadRequest {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface PresignedUpload {
  key: string;
  url: string;
  fields: Record<string, string>;
  expiresInSeconds: number;
}

export interface RequestImageUploadsResponse {
  uploads: PresignedUpload[];
  maxSizeBytes: number;
}

export interface ConfirmImageInput {
  key: string;
  isCover?: boolean;
  sortOrder?: number;
}
