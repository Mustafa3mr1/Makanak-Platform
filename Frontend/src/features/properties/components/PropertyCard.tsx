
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
  Heart,
  Scale,
} from 'lucide-react';

import type { PropertyListItemDto } from '@/shared/api/types';
import { Badge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { formatEgp, formatArea } from '@/shared/lib/formatters';
import { getPropertyStatusBadge, getListingTypeBadge, getPropertyTypeLabel } from '../utils';
import { getImageUrl } from '@/shared/api/env';
import { usePropertyToolsStore } from '../store/propertyToolsStore';
import { useOptionalToast } from '@/shared/ui/ToastContext';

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

  const isRTL = i18n.dir() === 'rtl';
  const toast = useOptionalToast();
  const isFavorite = usePropertyToolsStore((s) =>
    s.favorites.some((p) => p.publicId === property.publicId)
  );
  const isCompared = usePropertyToolsStore((s) =>
    s.compareList.some((p) => p.publicId === property.publicId)
  );
  const toggleFavorite = usePropertyToolsStore((s) => s.toggleFavorite);
  const toggleCompare = usePropertyToolsStore((s) => s.toggleCompare);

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

          {/* Quick Favorite & Compare Actions */}
          <div className="absolute bottom-3 end-3 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(property);
              }}
              aria-label={isRTL ? 'حفظ في المفضلة' : 'Save to favorites'}
              title={isRTL ? 'حفظ في المفضلة' : 'Save to favorites'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md shadow transition-all ${
                isFavorite
                  ? 'border-rose-500 bg-rose-500 text-white'
                  : 'border-white/40 bg-white/90 text-slate-700 hover:bg-white hover:text-rose-500'
              }`}
            >
              <Heart size={15} className={isFavorite ? 'fill-white' : ''} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const status = toggleCompare(property);
                if (status === 'full') {
                  toast?.warning(
                    isRTL ? 'الحد الأقصى 3 عقارات' : 'Compare Limit',
                    isRTL
                      ? 'يمكنك مقارنة 3 عقارات كحد أقصى في نفس الوقت.'
                      : 'You can compare up to 3 properties at a time.'
                  );
                }
              }}
              aria-label={isRTL ? 'إضافة للمقارنة' : 'Compare property'}
              title={isRTL ? 'إضافة للمقارنة' : 'Compare property'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md shadow transition-all ${
                isCompared
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-white/40 bg-white/90 text-slate-700 hover:bg-white hover:text-blue-600'
              }`}
            >
              <Scale size={15} />
            </button>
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
            {property.propertyType && (
              <p className="mt-1 text-xs font-semibold text-blue-700">
                {getPropertyTypeLabel(property.propertyType, t)}
              </p>
            )}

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
