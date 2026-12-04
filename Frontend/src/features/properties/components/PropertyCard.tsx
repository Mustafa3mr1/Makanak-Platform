
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bed, Bath, Maximize2, MapPin } from 'lucide-react';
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

  const [imgSrc, setImgSrc] = useState(
    getImageUrl(property.primaryImageUrl) || FALLBACK_IMAGE
  );

  const [imgLoaded, setImgLoaded] = useState(false);

  // Update image when property data changes
  useEffect(() => {
    setImgSrc(getImageUrl(property.primaryImageUrl) || FALLBACK_IMAGE);
    setImgLoaded(false);
  }, [property.primaryImageUrl]);

  const statusBadge = getPropertyStatusBadge(
    property.status,
    property.listingType,
    t
  );

  const listingBadge = getListingTypeBadge(
    property.listingType,
    t
  );

  return (
    <Link
      to={`/properties/${property.publicId}`}
      className={`group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-card ${className}`}
    >
      <Card hoverable className="h-full flex flex-col p-0 overflow-hidden border border-line bg-surface">

        {/* Image */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">

          {!imgLoaded && (
            <div className="absolute inset-0 bg-slate-200 animate-pulse" />
          )}

          <img
            src={imgSrc}
            alt={property.title || 'Property'}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgSrc(FALLBACK_IMAGE);
              setImgLoaded(false);
            }}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Badges */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
            <Badge variant={listingBadge.variant} size="sm" className="shadow-sm backdrop-blur-xs">
              {listingBadge.label}
            </Badge>

            <Badge variant={statusBadge.variant} size="sm" className="shadow-sm backdrop-blur-xs">
              {statusBadge.label}
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col justify-between">
          <div>

            {/* Price */}
            <div className="text-xl font-bold text-primary mb-1">
              {formatEgp(property.price, i18n.language)}
            </div>

            {/* Title */}
            <h3 className="text-base font-semibold text-text-primary line-clamp-1 group-hover:text-primary transition-colors mb-2">
              {property.title}
            </h3>

            {/* Location */}
            <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-3">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-text-muted" />
              <span className="line-clamp-1">
                {property.city ? t('cities.' + property.city, property.city) : property.title}
              </span>
            </div>
          </div>

          {/* Specs */}
          <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-text-secondary">

            <div className="flex items-center gap-1" title={t('property.bedrooms')}>
              <Bed className="w-4 h-4 text-text-muted" />
              <span>{num(property.bedrooms)}</span>
            </div>

            <div className="flex items-center gap-1" title={t('property.bathrooms')}>
              <Bath className="w-4 h-4 text-text-muted" />
              <span>{num(property.bathrooms)}</span>
            </div>

            <div className="flex items-center gap-1" title={t('property.area')}>
              <Maximize2 className="w-4 h-4 text-text-muted" />
              <span>{num(property.areaSqm)} {t('property.sqm')}</span>
            </div>

          </div>
        </div>
      </Card>
    </Link>
  );
};
