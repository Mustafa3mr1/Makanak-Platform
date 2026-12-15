import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, User, ShieldCheck, Clock, ArrowRight, RotateCcw } from 'lucide-react';
import type { OfferListItemDto, PropertyDetailsDto } from '@/shared/api/types';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { OfferStatusBadge } from '@/features/offers/components/OfferStatusBadge';
import { computeLatestOfferPrice } from '@/features/offers/rules/negotiationEngine';
import { useReopenProperty } from '../hooks/useProperties';
import { getPropertyStatusBadge } from '../utils';

export interface PropertyActionCardProps {
  property: PropertyDetailsDto;
  activeOffer?: OfferListItemDto | null;
  onOpenOfferModal: () => void;
  className?: string;
}

export const PropertyActionCard: React.FC<PropertyActionCardProps> = ({
  property,
  activeOffer,
  onOpenOfferModal,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const reopenMutation = useReopenProperty();
  const { success: showSuccess, error: showError } = useToast();
  const [isReopenModalOpen, setIsReopenModalOpen] = useState(false);

  const statusBadge = getPropertyStatusBadge(property.status, property.listingType, t);
  const isSoldOrRented = property.status === 'Sold';
  const isPendingProperty = property.status === 'Pending';
  const isOwnerOfProperty = isAuthenticated && user?.publicId === property.owner?.publicId;

  const handleReopen = async () => {
    if (!property.publicId) return;
    try {
      await reopenMutation.mutateAsync(property.publicId);
      showSuccess(t('common.success'), t('property.reopenSuccess'));
      setIsReopenModalOpen(false);
    } catch (err: unknown) {
      const apiErr = err as { detail?: string };
      showError(apiErr?.detail || t('common.errorOccurred'));
    }
  };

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
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-slate-100 border border-line space-y-1.5 text-center">
            <AlertCircle className="w-5 h-5 text-text-secondary mx-auto" />
            <p className="text-xs font-semibold text-text-secondary">
              {property.listingType === 'Rent'
                ? t('property.rentedNotice')
                : t('property.soldNotice')}
            </p>
          </div>
          {isOwnerOfProperty && (
            <Button
              variant="primary"
              size="md"
              block
              leftIcon={<RotateCcw className="w-4 h-4" />}
              onClick={() => setIsReopenModalOpen(true)}
            >
              {t('property.reopenProperty')}
            </Button>
          )}
        </div>
      ) : isPendingProperty ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-center">
          <Clock className="w-5 h-5 text-warning mx-auto" />
          <p className="text-xs font-semibold text-amber-900">
            {t('property.pendingNotice')}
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
      ) : isAuthenticated && user?.userType !== 'Seeker' ? (
        /* Only seekers can submit offers */
        <div className="p-4 rounded-xl bg-slate-100 border border-line text-center">
          <p className="text-xs font-semibold text-text-secondary">
            {t('property.seekerOnlyNotice')}
          </p>
        </div>
      ) : activeOffer ? (
        /* Active Offer Exists — Prevent Duplicate Round 1 Submission */
        <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <OfferStatusBadge status={activeOffer.status} roundNumber={activeOffer.roundNumber} />
            <span className="text-xs font-bold text-primary">
              {formatEgp(
                computeLatestOfferPrice(activeOffer.latestPrice, activeOffer.myOfferPrice),
                i18n.language
              )}
            </span>
          </div>
          <p className="text-xs font-medium text-blue-950">
            {t('property.activeOfferNotice')}
          </p>
          <Button
            variant="primary"
            size="md"
            block
            rightIcon={<ArrowRight className="w-4 h-4 rtl-mirror" />}
            onClick={() => navigate(`/seeker/offers/${activeOffer.publicId}`)}
          >
            {t('property.viewActiveOffer')}
          </Button>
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

      <Modal
        isOpen={isReopenModalOpen}
        onClose={() => setIsReopenModalOpen(false)}
        title={t('property.reopenConfirmTitle')}
      >
        <div className="space-y-5 py-4">
          <div className="flex items-start gap-3 rounded-2xl bg-blue-50 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <RotateCcw className="h-5 w-5" />
            </div>
            <p className="text-sm leading-6 text-slate-600">
              {t('property.reopenConfirmDesc')}
            </p>
          </div>
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setIsReopenModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              isLoading={reopenMutation.isPending}
              onClick={handleReopen}
            >
              <RotateCcw className="h-4 w-4" />
              {t('property.reopenProperty')}
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
};
