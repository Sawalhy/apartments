'use client';

import { Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { storageUrl } from '@/lib/storage';
import type { ApartmentImage } from '@/lib/types';

interface GalleryProps {
  images: ApartmentImage[];
  alt: string;
}

/**
 * Photo gallery: main image with prev/next controls, arrow-key navigation,
 * and a thumbnail strip. Only the first image loads with priority — the rest
 * lazy-load as the browser reaches them.
 */
export function Gallery({ images, alt }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-line bg-line/40">
        <span className="flex flex-col items-center gap-2 text-ink-faint">
          <Building2 aria-hidden className="size-12" />
          <span className="text-sm">No photos yet</span>
        </span>
      </div>
    );
  }

  const activeImage = images[activeIndex];
  const showControls = images.length > 1;

  const goTo = (index: number) => {
    setActiveIndex((index + images.length) % images.length);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') goTo(activeIndex - 1);
    if (event.key === 'ArrowRight') goTo(activeIndex + 1);
  };

  return (
    <figure
      role="group"
      aria-label={`Photo gallery for ${alt}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-line/40">
        <Image
          key={activeImage.id}
          src={storageUrl(activeImage.key)}
          alt={`${alt} — photo ${activeIndex + 1} of ${images.length}`}
          fill
          priority={activeIndex === 0}
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-cover"
        />

        {showControls && (
          <>
            <GalleryControl direction="previous" onClick={() => goTo(activeIndex - 1)} />
            <GalleryControl direction="next" onClick={() => goTo(activeIndex + 1)} />
            <span className="absolute right-3 bottom-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white">
              {activeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {showControls && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Photos">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-label={`Show photo ${index + 1}`}
              onClick={() => setActiveIndex(index)}
              className={cn(
                'relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg transition-opacity',
                index === activeIndex
                  ? 'ring-2 ring-accent ring-offset-2 ring-offset-canvas'
                  : 'opacity-60 hover:opacity-100',
              )}
            >
              <Image
                src={storageUrl(image.key)}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}

function GalleryControl({
  direction,
  onClick,
}: {
  direction: 'previous' | 'next';
  onClick: () => void;
}) {
  const isPrevious = direction === 'previous';
  const Icon = isPrevious ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      aria-label={isPrevious ? 'Previous photo' : 'Next photo'}
      onClick={onClick}
      className={cn(
        'absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full',
        'bg-surface/85 text-ink shadow-sm backdrop-blur transition-colors hover:bg-surface',
        isPrevious ? 'left-3' : 'right-3',
      )}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
