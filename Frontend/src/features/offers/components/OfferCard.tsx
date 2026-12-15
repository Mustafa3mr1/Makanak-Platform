import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, ArrowRight, User } from 'lucide-react';
import type { OfferListItemDto } from '@/shared/api/types';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { formatEgp, formatDate } from '@/shared/lib/formatters';
import { getPropertyStatusBadge } from '@/features/properties/utils';
import { computeLatestOfferPrice } from '../rules/negotiationEngine';
import { OfferStatusBadge } from './OfferStatusBadge';
import { getImageUrl } from '@/shared/api/env';

export interface OfferCardProps {
  offer: OfferListItemDto;
  detailsBaseUrl?: string;
  className?: string;
}

const FALLBACK_IMAGE = 'https://placehold.co/800x600?text=Property';

export const OfferCard: React.FC<OfferCardProps> = ({
  offer,
  detailsBaseUrl = '/seeker/offers',
  className = '',
}) => {
  const { t, i18n } = useTranslation();

  // Always compute and display latestPrice = CounterPrice ?? InitialPrice
  const displayPrice = computeLatestOfferPrice(offer.latestPrice, offer.myOfferPrice);
  const roundText = t('negotiation.roundOf', {
    current: offer.roundNumber ?? 1,
    max: 2,
  });
  const propertyStatusBadge =
    offer.property?.status === 'Sold'
      ? getPropertyStatusBadge(offer.property.status, offer.property.listingType, t)
      : null;

  return (
    <Card hoverable className={`p-4 sm:p-5 border border-line bg-surface flex flex-col md:flex-row gap-4 sm:gap-5 justify-between items-start md:items-center ${className}`}>
      {/* Property Thumbnail & Info */}
      <div className="flex gap-4 items-center min-w-0 flex-1">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-line">
          <img
            src={getImageUrl(offer.property?.primaryImageUrl) || FALLBACK_IMAGE}
            alt={offer.property?.title || 'Property'}
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="min-w-0 space-y-1">
          {/* Round & Status Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <OfferStatusBadge status={offer.status} roundNumber={offer.roundNumber} />
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-text-secondary border border-line">
              {roundText}
            </span>
            {propertyStatusBadge && (
              <Badge variant={propertyStatusBadge.variant} size="sm">
                {propertyStatusBadge.label}
              </Badge>
            )}
            {offer.property?.isHidden && (
              <Badge variant="error" size="sm">{t('admin.hidden')}</Badge>
            )}
            {offer.status === 'Accepted' && (
              <Badge variant="success" size="sm">
                {t('handoff.readyIndicator')}
              </Badge>
            )}
          </div>

          {/* Property Title */}
          <h3 className="text-base font-bold text-text-primary truncate">
            {offer.property?.title || 'Property Offer'}
          </h3>

          {offer.property?.isHidden && (
            <p className="text-xs text-amber-700">{t('negotiation.hiddenPropertyNotice')}</p>
          )}
          {offer.property?.isCounterpartyActive === false && (offer.status === 'Pending' || offer.status === 'Countered') && (
            <p className="text-xs text-amber-700">{t('negotiation.suspendedCounterpartyNotice')}</p>
          )}

          {/* City / Address */}
          {offer.property?.city && (
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <span className="truncate">
                {t(`cities.${offer.property.city}`, offer.property.city)}
              </span>
            </div>
          )}

          {/* Counterparty / Owner */}
          {offer.counterparty?.fullName && (
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <User className="w-3 h-3 text-text-muted shrink-0" />
              <span className="truncate">{offer.counterparty.fullName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Price & Action */}
      <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-line shrink-0 gap-3">
        <div className="text-start md:text-end">
          <span className="text-[11px] text-text-secondary block font-medium">
            {t('negotiation.latestPrice')}
          </span>
          <span className="text-lg sm:text-xl font-extrabold text-primary">
            {formatEgp(displayPrice, i18n.language)}
          </span>
          {offer.myOfferPrice != null && offer.myOfferPrice !== displayPrice && (
            <span className="text-[11px] text-text-muted block">
              {t('negotiation.initialOffer')}: {formatEgp(offer.myOfferPrice, i18n.language)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-text-muted hidden sm:inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formatDate(offer.createdAt, i18n.language)}
          </span>

          <Link
            to={`${detailsBaseUrl}/${offer.publicId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-soft text-primary-dark font-semibold text-xs hover:bg-primary hover:text-white transition-colors"
          >
            <span>{t('negotiation.viewDetails')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl-mirror" />
          </Link>
        </div>
      </div>
    </Card>
  );
};
