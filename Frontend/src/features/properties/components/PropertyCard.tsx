
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bed,
  Bath,
  Maximize2,
  MapPin,
  ArrowUpLeft,
  ImageOff,
} from 'lucide-react';

import type { PropertyListItemDto } from '@/shared/api/types';
import { Badge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { formatEgp } from '@/shared/lib/formatters';
import { getPropertyStatusBadge, getListingTypeBadge } from '../utils';
import { getImageUrl } from '@/shared/api/env';

export interface PropertyCardProps {
  property: PropertyListItemDto;
  className?: string;
}

const FALLBACK_IMAGE = 'https://placehold.co/800x600?text=Property';

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const num = (n?: number) => (n ?? 0).toLocaleString(i18n.language.startsWith('ar') ? 'ar-EG' : 'en-US');

  const isRTL = i18n.dir() === 'rtl';

  const [imgSrc, setImgSrc] = useState(
    getImageUrl(property.primaryImageUrl) || FALLBACK_IMAGE
  );

  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgSrc(getImageUrl(property.primaryImageUrl) || FALLBACK_IMAGE);
    setImgLoaded(false);
    setImgFailed(false);
  }, [property.primaryImageUrl]);

  const statusBadge = getPropertyStatusBadge(
    property.status,
    property.listingType,
    t
  );

  const listingBadge = getListingTypeBadge(property.listingType, t);

  return (
    <Link
      to={`/properties/${property.publicId}`}
      className={`group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 ${className}`}
    >
      <Card
        hoverable
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-0 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-blue-200 group-hover:shadow-xl group-hover:shadow-slate-200/60"
      >
        {/* Property Image */}
        <div className="relative aspect-[16/11] w-full overflow-hidden bg-slate-100">
          {!imgLoaded && (
            <div className="absolute inset-0 z-10 flex animate-pulse items-center justify-center bg-slate-100">
              <ImageOff size={30} className="text-slate-300" />
            </div>
          )}

          <img
            src={imgSrc}
            alt={property.title || 'Property'}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              if (!imgFailed) {
                setImgFailed(true);
                setImgSrc(FALLBACK_IMAGE);
                setImgLoaded(false);
              } else {
                setImgLoaded(true);
              }
            }}
            className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-110 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Image Overlay */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-100" />

          {/* Badges */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <Badge
              variant={listingBadge.variant}
              size="sm"
              className="rounded-lg border border-white/30 shadow-md backdrop-blur-md"
            >
              {listingBadge.label}
            </Badge>

            <Badge
              variant={statusBadge.variant}
              size="sm"
              className="rounded-lg border border-white/30 shadow-md backdrop-blur-md"
            >
              {statusBadge.label}
            </Badge>
          </div>

          {/* Image Bottom Accent */}
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-400 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>

        {/* Property Details */}
        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            {/* Price */}
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xl font-extrabold tracking-tight text-blue-700 sm:text-2xl">
                {formatEgp(property.price, i18n.language)}
              </p>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-all duration-300 group-hover:bg-blue-600 group-hover:text-white">
                <ArrowUpLeft
                  size={17}
                  className={`transition-transform duration-300 ${
                    isRTL
                      ? 'rotate-[-90deg] group-hover:-translate-x-0.5'
                      : 'rotate-0 group-hover:-translate-y-0.5'
                  }`}
                />
              </span>
            </div>

            {/* Title */}
            <h3 className="mb-2 line-clamp-1 text-base font-extrabold text-slate-800 transition-colors duration-200 group-hover:text-blue-700 sm:text-lg">
              {property.title}
            </h3>

            {/* Location */}
            <div className="mb-4 flex min-w-0 items-center gap-2 text-sm text-slate-500">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                <MapPin size={14} />
              </span>

              <span className="truncate">
                {property.city || '—'}
              </span>
            </div>
          </div>

          {/* Property Specifications */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
            <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-slate-50 px-1.5 py-2.5 transition-colors group-hover:bg-blue-50/60">
              <Bed size={17} className="text-slate-400" />
              <span className="text-xs font-bold text-slate-700">
                {property.bedrooms ?? 0}
              </span>
              <span className="text-[10px] text-slate-400">
                {t('property.bedrooms')}
              </span>
            </div>

            <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-slate-50 px-1.5 py-2.5 transition-colors group-hover:bg-blue-50/60">
              <Bath size={17} className="text-slate-400" />
              <span className="text-xs font-bold text-slate-700">
                {property.bathrooms ?? 0}
              </span>
              <span className="text-[10px] text-slate-400">
                {t('property.bathrooms')}
              </span>
            </div>

            <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-slate-50 px-1.5 py-2.5 transition-colors group-hover:bg-blue-50/60">
              <Maximize2 size={17} className="text-slate-400" />
              <span className="text-xs font-bold text-slate-700">
                {formatArea(property.areaSqm)}
              </span>
              <span className="text-[10px] text-slate-400">
                {t('property.area')}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
};
