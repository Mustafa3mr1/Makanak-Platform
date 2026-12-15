
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { PropertyImageItemDto } from '@/shared/api/types';
import { getImageUrl } from '@/shared/api/env';

export interface PropertyGalleryProps {
  primaryImageUrl?: string | null;
  images?: PropertyImageItemDto[] | null;
  title?: string;
  className?: string;
}

const FALLBACK_IMAGE = 'https://placehold.co/800x600?text=Property';

export const PropertyGallery: React.FC<PropertyGalleryProps> = ({
  primaryImageUrl,
  images,
  title = 'Property',
  className = '',
}) => {
  // Convert all image paths to full backend URLs
  const allImages = useMemo(() => {
    const list: string[] = [];

    if (primaryImageUrl) {
      list.push(getImageUrl(primaryImageUrl));
    }

    if (images && images.length > 0) {
      images.forEach((img) => {
        if (img.url) {
          const fullUrl = getImageUrl(img.url);

          if (fullUrl && !list.includes(fullUrl)) {
            list.push(fullUrl);
          }
        }
      });
    }

    return list.length > 0 ? list : [FALLBACK_IMAGE];
  }, [primaryImageUrl, images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeLoaded, setActiveLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Reset selected image when property images change
  useEffect(() => {
    setActiveIndex(0);
    setActiveLoaded(false);
  }, [allImages]);

  const activeSrc = allImages[activeIndex] || FALLBACK_IMAGE;

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setActiveLoaded(true);
    }
  }, [activeSrc]);

  return (
    <div className={`space-y-3 select-none ${className}`}>

      {/* Main Image */}
      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100 border border-line">

        {!activeLoaded && (
          <div className="absolute inset-0 bg-slate-200 animate-pulse" />
        )}

        <img
          ref={imgRef}
          key={activeSrc}
          src={activeSrc}
          alt={`${title} - view ${activeIndex + 1}`}
          loading="eager"
          onLoad={() => setActiveLoaded(true)}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== FALLBACK_IMAGE) {
              img.src = FALLBACK_IMAGE;
            }
            setActiveLoaded(true);
          }}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            activeLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {allImages.length > 1 && (
          <div className="absolute bottom-3 end-3 px-2.5 py-1 rounded-full bg-slate-900/70 text-white text-xs font-medium backdrop-blur-xs">
            {activeIndex + 1} / {allImages.length}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {allImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">

          {allImages.map((imgUrl, idx) => {
            const isSelected = idx === activeIndex;

            return (
              <button
                key={imgUrl}
                type="button"
                onClick={() => {
                  if (idx === activeIndex) return;
                  setActiveIndex(idx);
                  setActiveLoaded(false);
                }}
                className={`relative shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/20 scale-[1.02]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`Thumbnail ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}

        </div>
      )}
    </div>
  );
};
