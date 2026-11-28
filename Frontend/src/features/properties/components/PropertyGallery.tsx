import React, { useState } from 'react';
import type { PropertyImageItemDto } from '@/shared/api/types';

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
  // Collect all valid image URLs
  const allImages = React.useMemo(() => {
    const list: string[] = [];
    if (primaryImageUrl) list.push(primaryImageUrl);
    if (images && images.length > 0) {
      images.forEach((img) => {
        if (img.url && !list.includes(img.url)) {
          list.push(img.url);
        }
      });
    }
    return list.length > 0 ? list : [FALLBACK_IMAGE];
  }, [primaryImageUrl, images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeLoaded, setActiveLoaded] = useState(false);

  const activeSrc = allImages[activeIndex] || FALLBACK_IMAGE;

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Main Large Image */}
      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100 border border-line">
        {!activeLoaded && <div className="absolute inset-0 bg-slate-200 animate-pulse" />}
        <img
          src={activeSrc}
          alt={`${title} - view ${activeIndex + 1}`}
          loading="eager"
          onLoad={() => setActiveLoaded(true)}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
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

      {/* Thumbnail Selector */}
      {allImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
          {allImages.map((imgUrl, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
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
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
                  }}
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
