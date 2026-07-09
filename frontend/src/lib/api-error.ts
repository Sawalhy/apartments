import type { ApiErrorPayload } from './types';

/** Thrown by both the server-side and client-side API helpers. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly payload?: ApiErrorPayload,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function throwApiError(response: Response): Promise<never> {
  let payload: ApiErrorPayload | undefined;
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    // Non-JSON error body — fall through to the generic message.
  }
  throw new ApiError(
    response.status,
    payload?.message ?? `API request failed with status ${response.status}`,
    payload,
  );
}
