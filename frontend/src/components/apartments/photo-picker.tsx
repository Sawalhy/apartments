'use client';

import { Check, ImagePlus, TriangleAlert, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { FieldError } from '@/components/ui/field-error';
import { cn } from '@/lib/cn';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB, MAX_PHOTOS_PER_APARTMENT } from '@/lib/uploads';

export type PhotoUploadStatus = 'pending' | 'uploading' | 'uploaded' | 'failed';

export interface SelectedPhoto {
  id: string;
  file: File;
  previewUrl: string;
  status: PhotoUploadStatus;
  progress: number;
  key?: string;
  error?: string;
}

interface PhotoPickerProps {
  photos: SelectedPhoto[];
  disabled?: boolean;
  error?: string;
  onFilesSelected: (files: File[]) => void;
  onRemove: (photoId: string) => void;
}

/**
 * Photo selection with drag-and-drop, previews, per-file upload progress,
 * and per-file failure states. The first photo becomes the listing cover.
 */
export function PhotoPicker({
  photos,
  disabled,
  error,
  onFilesSelected,
  onRemove,
}: PhotoPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragActive(false);
    if (disabled) return;
    onFilesSelected(Array.from(event.dataTransfer.files));
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragActive(true);
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-8',
          'text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          isDragActive ? 'border-accent bg-accent-soft/60' : 'border-line hover:border-ink-faint',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft">
          <ImagePlus aria-hidden className="size-5 text-accent-deep" />
        </span>
        <span className="text-sm font-medium text-ink">
          Drag photos here, or click to browse
        </span>
        <span className="text-xs text-ink-faint">
          JPEG, PNG or WebP · up to {MAX_IMAGE_SIZE_MB} MB each · max {MAX_PHOTOS_PER_APARTMENT}{' '}
          photos · the first photo is the cover
        </span>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        className="sr-only"
        aria-label="Choose apartment photos"
        onChange={(event) => {
          onFilesSelected(Array.from(event.target.files ?? []));
          event.target.value = ''; // allow re-selecting the same file
        }}
      />

      <FieldError message={error} />

      {photos.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              className={cn(
                'relative aspect-square overflow-hidden rounded-lg border',
                photo.status === 'failed' ? 'border-danger' : 'border-line',
              )}
            >
              <Image
                src={photo.previewUrl}
                alt={photo.file.name}
                fill
                unoptimized // object URLs cannot pass through the optimizer
                className={cn(
                  'object-cover',
                  (photo.status === 'uploading' || photo.status === 'failed') && 'opacity-60',
                )}
              />

              {index === 0 && photo.status !== 'failed' && (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-[11px] font-medium text-white">
                  Cover
                </span>
              )}

              {photo.status === 'uploading' && (
                <span
                  role="progressbar"
                  aria-valuenow={photo.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Uploading ${photo.file.name}`}
                  className="absolute inset-x-0 bottom-0 h-1.5 bg-line"
                >
                  <span
                    className="block h-full bg-accent transition-[width]"
                    style={{ width: `${photo.progress}%` }}
                  />
                </span>
              )}

              {photo.status === 'uploaded' && (
                <span className="absolute right-1.5 bottom-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-white">
                  <Check aria-hidden className="size-3" />
                </span>
              )}

              {photo.status === 'failed' && (
                <span
                  title={photo.error}
                  className="absolute right-1.5 bottom-1.5 flex size-5 items-center justify-center rounded-full bg-danger text-white"
                >
                  <TriangleAlert aria-hidden className="size-3" />
                </span>
              )}

              {!disabled && photo.status !== 'uploading' && (
                <button
                  type="button"
                  aria-label={`Remove ${photo.file.name}`}
                  onClick={() => onRemove(photo.id)}
                  className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-ink/75 text-white transition-colors hover:bg-ink"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
