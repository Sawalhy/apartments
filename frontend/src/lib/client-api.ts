/**
 * Browser-side API client — used by Client Components (the create form).
 *
 * Calls are same-origin (`/api/...`) and reach the backend through the
 * Next.js rewrite proxy, so no CORS configuration is needed anywhere.
 */
import { throwApiError } from './api-error';
import type {
  ApartmentDetails,
  ConfirmImageInput,
  CreateApartmentInput,
  ImageUploadRequest,
  RequestImageUploadsResponse,
} from './types';

async function postJson<TResponse>(path: string, body: unknown): Promise<TResponse> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    await throwApiError(response);
  }
  return (await response.json()) as TResponse;
}

export function createApartment(input: CreateApartmentInput): Promise<ApartmentDetails> {
  return postJson<ApartmentDetails>('/api/v1/apartments', input);
}

export function requestImageUploads(
  apartmentId: string,
  files: ImageUploadRequest[],
): Promise<RequestImageUploadsResponse> {
  return postJson<RequestImageUploadsResponse>(
    `/api/v1/apartments/${apartmentId}/images/presign`,
    { files },
  );
}

export function confirmImageUploads(
  apartmentId: string,
  images: ConfirmImageInput[],
): Promise<ApartmentDetails> {
  return postJson<ApartmentDetails>(`/api/v1/apartments/${apartmentId}/images/confirm`, {
    images,
  });
}
