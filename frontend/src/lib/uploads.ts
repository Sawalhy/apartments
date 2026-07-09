import type { PresignedUpload } from './types';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_PHOTOS_PER_APARTMENT = 10;

/**
 * Uploads one file straight to object storage using a presigned POST policy.
 *
 * XMLHttpRequest instead of fetch purely for upload progress events — fetch
 * still has no portable way to observe request-body progress.
 */
export function uploadToPresignedPost(
  upload: PresignedUpload,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    // Policy fields must precede the file field — S3 ignores fields after it.
    for (const [field, value] of Object.entries(upload.fields)) {
      formData.append(field, value);
    }
    formData.append('file', file);

    const request = new XMLHttpRequest();
    request.open('POST', upload.url);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        // A storage-policy rejection (too large / wrong type) surfaces here.
        reject(new Error(`Upload rejected by storage (HTTP ${request.status})`));
      }
    };
    request.onerror = () => reject(new Error('Network error during upload'));
    request.onabort = () => reject(new Error('Upload cancelled'));

    request.send(formData);
  });
}
