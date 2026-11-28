import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, User, ShieldCheck } from 'lucide-react';
import type { PropertyDetailsDto } from '@/shared/api/types';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { formatEgp } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { getPropertyStatusBadge } from '../utils';

export interface PropertyActionCardProps {
  property: PropertyDetailsDto;
  onOpenOfferModal: () => void;
  className?: string;
}

export const PropertyActionCard: React.FC<PropertyActionCardProps> = ({
  property,
  onOpenOfferModal,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const statusBadge = getPropertyStatusBadge(property.status, property.listingType, t);
  const isSoldOrRented = property.status === 'Sold';
  const isOwnerOfProperty = isAuthenticated && user?.publicId === property.owner?.publicId;

  const handleOfferClick = () => {
    if (!isAuthenticated) {
      const returnUrl = encodeURIComponent(`/properties/${property.publicId}`);
      navigate(`/login?returnUrl=${returnUrl}`);
      return;
    }
    onOpenOfferModal();
  };

  return (
    <Card className={`p-6 border border-line bg-surface space-y-6 sticky top-24 ${className}`}>
      {/* Price & Status */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            {t('property.price')}
          </span>
          <Badge variant={statusBadge.variant} size="md">
            {statusBadge.label}
          </Badge>
        </div>
        <div className="text-3xl font-extrabold text-primary">
          {formatEgp(property.price, i18n.language)}
        </div>
      </div>

      {/* Terminal Sold / Rented Banner */}
      {isSoldOrRented ? (
        <div className="p-4 rounded-xl bg-slate-100 border border-line space-y-1.5 text-center">
          <AlertCircle className="w-5 h-5 text-text-secondary mx-auto" />
          <p className="text-xs font-semibold text-text-secondary">
            {property.listingType === 'Rent'
              ? t('property.rentedNotice')
              : t('property.soldNotice')}
          </p>
        </div>
      ) : isOwnerOfProperty ? (
        /* Owner Notice */
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-1.5 text-center">
          <ShieldCheck className="w-5 h-5 text-primary mx-auto" />
          <p className="text-xs font-semibold text-primary-dark">
            {t('property.ownPropertyNotice')}
          </p>
        </div>
      ) : (
        /* Make Offer Button */
        <Button
          variant="primary"
          size="lg"
          block
          onClick={handleOfferClick}
          className="shadow-sm"
        >
          {t('property.makeOffer')}
        </Button>
      )}

      {/* Direct Negotiation Engine Info */}
      <div className="pt-4 border-t border-line space-y-2 text-xs text-text-secondary">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-success shrink-0" />
          <span>{t('home.feature1Title')}</span>
        </div>
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-primary shrink-0" />
          <span>
            {t('property.owner')}:{' '}
            <strong className="text-text-primary">
              {property.owner?.fullName || 'Verified Owner'}
            </strong>
          </span>
        </div>
      </div>
    </Card>
  );
};
