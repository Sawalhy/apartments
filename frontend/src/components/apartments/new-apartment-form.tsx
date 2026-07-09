'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { z } from 'zod';
import { Button, buttonClasses } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import {
  confirmImageUploads,
  createApartment,
  requestImageUploads,
} from '@/lib/client-api';
import type { ApartmentDetails, CreateApartmentInput, Project } from '@/lib/types';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_MB,
  MAX_PHOTOS_PER_APARTMENT,
  uploadToPresignedPost,
} from '@/lib/uploads';
import { PhotoPicker, type SelectedPhoto } from './photo-picker';

/* ------------------------------ validation ------------------------------ */

/**
 * Inputs keep string values (what HTML forms produce); numbers are validated
 * as numeric strings here and converted once, in buildCreatePayload().
 */
function numericString(
  label: string,
  options: { integer?: boolean; min: number; max: number },
) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((value) => Number.isFinite(Number(value)), `${label} must be a number`)
    .refine(
      (value) => !options.integer || Number.isInteger(Number(value)),
      `${label} must be a whole number`,
    )
    .refine(
      (value) => Number(value) >= options.min,
      `${label} must be at least ${options.min.toLocaleString()}`,
    )
    .refine(
      (value) => Number(value) <= options.max,
      `${label} must be at most ${options.max.toLocaleString()}`,
    );
}

const optionalFloor = z
  .string()
  .trim()
  .refine((value) => {
    if (value === '') return true;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 200;
  }, 'Floor must be a whole number between 0 and 200');

const apartmentFormSchema = z
  .object({
    projectMode: z.enum(['existing', 'new']),
    projectId: z.string(),
    projectName: z.string().trim().max(120, 'Project name is too long'),
    projectCity: z.string().trim().max(120, 'City is too long'),
    unitName: z.string().trim().min(1, 'Unit name is required').max(120, 'Unit name is too long'),
    unitNumber: z
      .string()
      .trim()
      .min(1, 'Unit number is required')
      .max(30, 'Unit number is too long'),
    price: numericString('Price', { min: 1, max: 9_999_999_999 }),
    bedrooms: z.string().min(1, 'Select the number of bedrooms'),
    bathrooms: z.string().min(1, 'Select the number of bathrooms'),
    areaSqm: numericString('Area', { integer: true, min: 1, max: 10_000 }),
    floor: optionalFloor,
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(5000, 'Description is too long'),
    amenitiesText: z.string().trim().max(600, 'Amenities list is too long'),
    status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']),
  })
  .superRefine((values, ctx) => {
    if (values.projectMode === 'existing' && !values.projectId) {
      ctx.addIssue({ code: 'custom', path: ['projectId'], message: 'Choose a project' });
    }
    if (values.projectMode === 'new' && !values.projectName) {
      ctx.addIssue({
        code: 'custom',
        path: ['projectName'],
        message: 'Project name is required',
      });
    }
  });

type ApartmentFormValues = z.infer<typeof apartmentFormSchema>;

const DEFAULT_VALUES: ApartmentFormValues = {
  projectMode: 'existing',
  projectId: '',
  projectName: '',
  projectCity: '',
  unitName: '',
  unitNumber: '',
  price: '',
  bedrooms: '',
  bathrooms: '',
  areaSqm: '',
  floor: '',
  description: '',
  amenitiesText: '',
  status: 'AVAILABLE',
};

function buildCreatePayload(values: ApartmentFormValues): CreateApartmentInput {
  const amenities = values.amenitiesText
    .split(',')
    .map((amenity) => amenity.trim())
    .filter(Boolean);

  return {
    unitName: values.unitName,
    unitNumber: values.unitNumber,
    price: Number(values.price),
    bedrooms: Number(values.bedrooms),
    bathrooms: Number(values.bathrooms),
    areaSqm: Number(values.areaSqm),
    ...(values.floor !== '' ? { floor: Number(values.floor) } : {}),
    description: values.description,
    ...(amenities.length > 0 ? { amenities } : {}),
    status: values.status,
    ...(values.projectMode === 'existing'
      ? { projectId: values.projectId }
      : {
          projectName: values.projectName,
          ...(values.projectCity ? { projectCity: values.projectCity } : {}),
        }),
  };
}

/* --------------------------------- form --------------------------------- */

export function NewApartmentForm({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ApartmentFormValues>({
    resolver: zodResolver(apartmentFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const projectMode = watch('projectMode');

  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  // Once the apartment exists, resubmits only retry photo uploads —
  // guaranteeing a double submit can never create a duplicate listing.
  const [createdApartment, setCreatedApartment] = useState<ApartmentDetails | null>(null);

  // Revoke preview object URLs when the form unmounts.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)),
    [],
  );

  const addPhotos = (files: File[]) => {
    const rejections: string[] = [];
    const accepted: SelectedPhoto[] = [];
    let currentCount = photos.length;

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        rejections.push(`"${file.name}" is not a JPEG, PNG, or WebP image`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        rejections.push(`"${file.name}" is larger than ${MAX_IMAGE_SIZE_MB} MB`);
        continue;
      }
      if (currentCount >= MAX_PHOTOS_PER_APARTMENT) {
        rejections.push(`Photo limit reached (${MAX_PHOTOS_PER_APARTMENT})`);
        break;
      }
      currentCount += 1;
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'pending',
        progress: 0,
      });
    }

    if (accepted.length > 0) setPhotos((existing) => [...existing, ...accepted]);
    setPhotoError(rejections.length > 0 ? rejections.join('. ') : undefined);
  };

  const removePhoto = (photoId: string) => {
    setPhotos((existing) => {
      const photo = existing.find(({ id }) => id === photoId);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      return existing.filter(({ id }) => id !== photoId);
    });
  };

  const updatePhoto = (photoId: string, patch: Partial<SelectedPhoto>) => {
    setPhotos((existing) =>
      existing.map((photo) => (photo.id === photoId ? { ...photo, ...patch } : photo)),
    );
  };

  /** Maps the backend's field-level validation details onto form fields. */
  const applyApiError = (error: unknown) => {
    if (error instanceof ApiError) {
      const unmappedMessages: string[] = [];
      for (const detail of error.payload?.details ?? []) {
        if (detail.field in DEFAULT_VALUES) {
          setError(detail.field as FieldPath<ApartmentFormValues>, {
            type: 'server',
            message: detail.messages.join(', '),
          });
        } else {
          unmappedMessages.push(`${detail.field}: ${detail.messages.join(', ')}`);
        }
      }
      setFormError([error.message, ...unmappedMessages].join(' — '));
      return;
    }
    setFormError(error instanceof Error ? error.message : 'Something went wrong');
  };

  /** Presign → parallel direct-to-storage uploads → confirm. Returns failure count. */
  const uploadPhotos = async (apartmentId: string): Promise<number | 'aborted'> => {
    const pendingPhotos = photos.filter((photo) => photo.status !== 'uploaded');
    if (pendingPhotos.length === 0) return 0;

    let uploads;
    try {
      ({ uploads } = await requestImageUploads(
        apartmentId,
        pendingPhotos.map(({ file }) => ({
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
        })),
      ));
    } catch (error) {
      applyApiError(error);
      return 'aborted';
    }

    // The backend returns one presigned slot per requested file, same order.
    const results = await Promise.allSettled(
      pendingPhotos.map(async (photo, index) => {
        const upload = uploads[index];
        updatePhoto(photo.id, { status: 'uploading', progress: 0, key: upload.key });
        try {
          await uploadToPresignedPost(upload, photo.file, (progress) =>
            updatePhoto(photo.id, { progress }),
          );
          updatePhoto(photo.id, { status: 'uploaded', progress: 100 });
          return upload.key;
        } catch (error) {
          updatePhoto(photo.id, {
            status: 'failed',
            error: error instanceof Error ? error.message : 'Upload failed',
          });
          throw error;
        }
      }),
    );

    const uploadedKeys = results
      .filter((result): result is PromiseFulfilledResult<string> => result.status === 'fulfilled')
      .map((result) => result.value);

    if (uploadedKeys.length > 0) {
      try {
        await confirmImageUploads(
          apartmentId,
          uploadedKeys.map((key, index) => ({ key, sortOrder: index })),
        );
      } catch (error) {
        applyApiError(error);
        return 'aborted';
      }
    }

    return results.filter((result) => result.status === 'rejected').length;
  };

  const onSubmit = async (values: ApartmentFormValues) => {
    setFormError(null);

    let apartment = createdApartment;
    if (!apartment) {
      try {
        apartment = await createApartment(buildCreatePayload(values));
        setCreatedApartment(apartment);
      } catch (error) {
        applyApiError(error);
        return;
      }
    }

    if (photos.length > 0) {
      const failureCount = await uploadPhotos(apartment.id);
      if (failureCount === 'aborted') return;
      if (failureCount > 0) {
        setFormError(
          `The listing was created, but ${failureCount} photo${failureCount > 1 ? 's' : ''} failed to upload. ` +
            'Submit again to retry the failed photos, remove them, or continue to the listing.',
        );
        return;
      }
    }

    router.push(`/apartments/${apartment.id}`);
  };

  const listingFieldsLocked = createdApartment !== null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-10">
      {createdApartment && (
        <div className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent-soft p-4 text-sm text-accent-deep">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>
            <strong>“{createdApartment.unitName}” was created.</strong> Listing details are now
            locked — finishing photo uploads.{' '}
            <Link href={`/apartments/${createdApartment.id}`} className="underline">
              View the listing
            </Link>{' '}
            at any time.
          </p>
        </div>
      )}

      <fieldset disabled={listingFieldsLocked} className="space-y-10">
        {/* ------------------------------ project ------------------------------ */}
        <section>
          <SectionHeading
            title="Project"
            subtitle="Attach the unit to an existing project or create a new one."
          />

          <div
            role="radiogroup"
            aria-label="Project selection mode"
            className="mb-4 inline-flex rounded-full border border-line bg-surface p-1"
          >
            {(['existing', 'new'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={projectMode === mode}
                onClick={() => setValue('projectMode', mode)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                  projectMode === mode
                    ? 'bg-accent text-white'
                    : 'text-ink-soft hover:text-ink',
                )}
              >
                {mode === 'existing' ? 'Existing project' : 'New project'}
              </button>
            ))}
          </div>

          {projectMode === 'existing' ? (
            <div className="max-w-md">
              <Label htmlFor="projectId">Project</Label>
              <Select
                id="projectId"
                aria-invalid={!!errors.projectId}
                {...register('projectId')}
              >
                <option value="">Choose a project…</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                    {project.city ? ` — ${project.city}` : ''}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.projectId?.message} />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="projectName">Project name</Label>
                <Input
                  id="projectName"
                  placeholder="e.g. Palm Hills October"
                  aria-invalid={!!errors.projectName}
                  {...register('projectName')}
                />
                <FieldError message={errors.projectName?.message} />
              </div>
              <div>
                <Label htmlFor="projectCity">
                  City <span className="font-normal text-ink-faint">(optional)</span>
                </Label>
                <Input
                  id="projectCity"
                  placeholder="e.g. 6th of October City"
                  aria-invalid={!!errors.projectCity}
                  {...register('projectCity')}
                />
                <FieldError message={errors.projectCity?.message} />
              </div>
            </div>
          )}
        </section>

        {/* ---------------------------- unit details --------------------------- */}
        <section>
          <SectionHeading
            title="Unit details"
            subtitle="The essentials shown on the listing card."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="unitName">Unit name</Label>
              <Input
                id="unitName"
                placeholder="e.g. Garden-View Two-Bedroom"
                aria-invalid={!!errors.unitName}
                {...register('unitName')}
              />
              <FieldError message={errors.unitName?.message} />
            </div>
            <div>
              <Label htmlFor="unitNumber">Unit number</Label>
              <Input
                id="unitNumber"
                placeholder="e.g. B2-14"
                aria-invalid={!!errors.unitNumber}
                {...register('unitNumber')}
              />
              <FieldError message={errors.unitNumber?.message} />
            </div>
            <div>
              <Label htmlFor="bedrooms">Bedrooms</Label>
              <Select id="bedrooms" aria-invalid={!!errors.bedrooms} {...register('bedrooms')}>
                <option value="">Choose…</option>
                <option value="0">Studio</option>
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.bedrooms?.message} />
            </div>
            <div>
              <Label htmlFor="bathrooms">Bathrooms</Label>
              <Select
                id="bathrooms"
                aria-invalid={!!errors.bathrooms}
                {...register('bathrooms')}
              >
                <option value="">Choose…</option>
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.bathrooms?.message} />
            </div>
            <div>
              <Label htmlFor="areaSqm">Area (m²)</Label>
              <Input
                id="areaSqm"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="e.g. 145"
                aria-invalid={!!errors.areaSqm}
                {...register('areaSqm')}
              />
              <FieldError message={errors.areaSqm?.message} />
            </div>
            <div>
              <Label htmlFor="floor">
                Floor <span className="font-normal text-ink-faint">(optional)</span>
              </Label>
              <Input
                id="floor"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="e.g. 7"
                aria-invalid={!!errors.floor}
                {...register('floor')}
              />
              <FieldError message={errors.floor?.message} />
            </div>
          </div>
        </section>

        {/* ------------------------------ pricing ------------------------------ */}
        <section>
          <SectionHeading title="Pricing & availability" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="price">Price (EGP)</Label>
              <Input
                id="price"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="e.g. 4850000"
                aria-invalid={!!errors.price}
                {...register('price')}
              />
              <FieldError message={errors.price?.message} />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select id="status" aria-invalid={!!errors.status} {...register('status')}>
                <option value="AVAILABLE">Available</option>
                <option value="RESERVED">Reserved</option>
                <option value="SOLD">Sold</option>
              </Select>
              <FieldError message={errors.status?.message} />
            </div>
          </div>
        </section>

        {/* ---------------------------- description ---------------------------- */}
        <section>
          <SectionHeading title="Description" />
          <div className="space-y-4">
            <div>
              <Label htmlFor="description">About this home</Label>
              <Textarea
                id="description"
                placeholder="Layout, finishes, views, nearby amenities…"
                aria-invalid={!!errors.description}
                {...register('description')}
              />
              <FieldError message={errors.description?.message} />
            </div>
            <div>
              <Label htmlFor="amenitiesText">
                Amenities <span className="font-normal text-ink-faint">(comma-separated)</span>
              </Label>
              <Input
                id="amenitiesText"
                placeholder="e.g. Balcony, Underground parking, Clubhouse access"
                aria-invalid={!!errors.amenitiesText}
                {...register('amenitiesText')}
              />
              <FieldError message={errors.amenitiesText?.message} />
            </div>
          </div>
        </section>
      </fieldset>

      {/* ------------------------------- photos ------------------------------- */}
      <section>
        <SectionHeading
          title="Photos"
          subtitle="Uploaded straight to object storage — the API never handles the file bytes."
        />
        <PhotoPicker
          photos={photos}
          disabled={isSubmitting}
          error={photoError}
          onFilesSelected={addPhotos}
          onRemove={removePhoto}
        />
      </section>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>{formError}</p>
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-line pt-6">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          {isSubmitting
            ? 'Publishing…'
            : createdApartment
              ? 'Finish & view listing'
              : 'Publish listing'}
        </Button>
        <Link href="/" className={buttonClasses({ variant: 'ghost', size: 'lg' })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl text-ink">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </div>
  );
}
