import React, { useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ArrowLeft, AlertCircle, Building2 } from 'lucide-react';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { getPropertyStatusBadge } from '@/features/properties/utils';
import { useOffer, useAcceptOffer, useRejectOffer, useWithdrawOffer } from '../hooks/useOffers';
import { getAllowedActions, computeLatestOfferPrice } from '../rules/negotiationEngine';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { NegotiationTimeline } from '../components/NegotiationTimeline';
import { NegotiationActionModal } from '../components/NegotiationActionModal';
import { CounterOfferModal } from '../components/CounterOfferModal';

export const OfferDetailsPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const { success, error: showError } = useToast();

  const isOwner = user?.userType === 'Owner';
  const dashboardPath = isOwner ? '/dashboard/owner' : '/seeker';
  const offersListPath = isOwner ? '/owner/offers' : '/seeker/offers';
  const offersListLabel = isOwner ? t('nav.incomingOffers') : t('nav.offerHistory');

  const { data: offer, isLoading, isError, refetch } = useOffer(publicId);
  const acceptMutation = useAcceptOffer();
  const rejectMutation = useRejectOffer();
  const withdrawMutation = useWithdrawOffer();

  const [confirmAction, setConfirmAction] = useState<'accept' | 'reject' | null>(null);
  const [isCounterOpen, setIsCounterOpen] = useState(false);
  const actionSubmittingRef = useRef(false);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="w-1/3 h-6 rounded" />
        <Skeleton className="w-full h-48 rounded-2xl" />
        <Skeleton className="w-full h-64 rounded-2xl" />
      </div>
    );
  }

  if (isError || !offer) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-error mx-auto" />
        <h2 className="text-xl font-bold text-text-primary">{t('common.errorOccurred')}</h2>
        <Link to={offersListPath}>
          <Button variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4 rtl-mirror" />}>
            {offersListLabel}
          </Button>
        </Link>
      </div>
    );
  }

  const allowedActions = getAllowedActions(offer, user?.userType, offer.property);
  const latestPrice = computeLatestOfferPrice(offer.latestPrice, offer.myOfferPrice);
  const isPropertySold = offer.property?.status === 'Sold';
  const propertyStatusBadge = getPropertyStatusBadge(
    offer.property?.status,
    offer.property?.listingType,
    t
  );
  const isSeekerPendingWithdraw = user?.userType === 'Seeker' && offer.status === 'Pending';
  const isActionPending =
    acceptMutation.isPending || rejectMutation.isPending || withdrawMutation.isPending;

  const handleConfirmAction = async () => {
    if (!publicId || !confirmAction || actionSubmittingRef.current || isActionPending) return;
    try {
      actionSubmittingRef.current = true;
      if (confirmAction === 'accept') {
        await acceptMutation.mutateAsync(publicId);
        success(t('common.success'), t('negotiation.acceptSuccess'));
      } else if (isSeekerPendingWithdraw) {
        await withdrawMutation.mutateAsync({
          publicId,
          rowVersion: offer.rowVersion ?? undefined,
        });
        success(t('common.success'), t('negotiation.withdrawSuccess'));
      } else {
        await rejectMutation.mutateAsync(publicId);
        success(t('common.success'), t('negotiation.rejectSuccess'));
      }
      setConfirmAction(null);
      refetch();
    } catch (err: unknown) {
      const apiErr = err as { isConcurrencyConflict?: boolean; status?: number; detail?: string };
      if (apiErr?.isConcurrencyConflict || apiErr?.status === 409) {
        showError(t('common.concurrencyError'));
      } else {
        showError(apiErr?.detail || t('common.errorOccurred'));
      }
      setConfirmAction(null);
      refetch();
    } finally {
      actionSubmittingRef.current = false;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <nav className="flex items-center gap-2 text-xs text-text-secondary">
        <Link to={dashboardPath} className="hover:text-primary transition-colors">
          {t('nav.dashboard')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-text-muted" />
        <Link to={offersListPath} className="hover:text-primary transition-colors">
          {offersListLabel}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-text-muted" />
        <span className="text-text-primary font-medium truncate max-w-xs">
          {offer.property?.title || t('negotiation.offerDetails')}
        </span>
      </nav>

      {/* Property & Offer Summary Card */}
      <Card className="p-6 border border-line bg-surface space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-line">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <OfferStatusBadge status={offer.status} roundNumber={offer.roundNumber} />
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-text-secondary border border-line">
                {t('negotiation.roundOf', { current: offer.roundNumber ?? 1, max: 2 })}
              </span>
              {offer.property?.status && (
                <Badge variant={propertyStatusBadge.variant} size="sm">
                  {propertyStatusBadge.label}
                </Badge>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-primary">
              {offer.property?.title}
            </h1>
          </div>

          {offer.property?.publicId && (
            <Link to={`/properties/${offer.property.publicId}`}>
              <Button variant="secondary" size="sm" leftIcon={<Building2 className="w-4 h-4" />}>
                {t('negotiation.viewProperty')}
              </Button>
            </Link>
          )}
        </div>

        {/* Pricing Summary */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-line">
          <div>
            <span className="text-xs text-text-secondary block mb-1">
              {t('negotiation.initialOffer')}
            </span>
            <span className="text-base font-bold text-text-primary">
              {formatEgp(offer.myOfferPrice, i18n.language)}
            </span>
          </div>
          <div>
            <span className="text-xs text-text-secondary block mb-1">
              {t('negotiation.latestPrice')}
            </span>
            <span className="text-2xl font-extrabold text-primary">
              {formatEgp(latestPrice, i18n.language)}
            </span>
          </div>
        </div>

        {/* Sold Lockout Banner */}
        {isPropertySold && (
          <div className="p-4 rounded-xl bg-slate-100 border border-line flex items-center gap-3 text-xs font-medium text-text-secondary">
            <AlertCircle className="w-5 h-5 text-text-muted shrink-0" />
            <span>
              {offer.property?.listingType === 'Rent'
                ? t('negotiation.rentedBanner')
                : t('negotiation.soldBanner')}
            </span>
          </div>
        )}

        {!isPropertySold && allowedActions.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {allowedActions.includes('reject') && (
              <Button variant="danger" size="md" onClick={() => setConfirmAction('reject')}>
                {isSeekerPendingWithdraw ? t('negotiation.withdraw') : t('negotiation.reject')}
              </Button>
            )}
            {allowedActions.includes('counter') && (
              <Button variant="secondary" size="md" onClick={() => setIsCounterOpen(true)}>
                {t('negotiation.counter')}
              </Button>
            )}
            {allowedActions.includes('accept') && (
              <Button variant="primary" size="md" onClick={() => setConfirmAction('accept')}>
                {t('negotiation.accept')}
              </Button>
            )}
          </div>
        )}
      </Card>

      <NegotiationTimeline history={offer.history} />

      <NegotiationActionModal
        isOpen={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        action={confirmAction}
        onConfirm={handleConfirmAction}
        isSubmitting={isActionPending}
        latestPrice={latestPrice}
        isWithdraw={confirmAction === 'reject' && isSeekerPendingWithdraw}
      />

      <CounterOfferModal
        isOpen={isCounterOpen}
        onClose={() => setIsCounterOpen(false)}
        offerPublicId={offer.publicId || publicId || ''}
        currentOfferPrice={latestPrice}
        roundNumber={offer.roundNumber}
        offerStatus={offer.status}
        onSuccess={() => refetch()}
      />
    </div>
  );
};
