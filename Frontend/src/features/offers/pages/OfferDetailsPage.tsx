import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  ArrowLeft,
  AlertCircle,
  Building2,
  Handshake,
  Tag,
  Clock3,
} from 'lucide-react';

import { Skeleton } from '@/shared/ui/Skeleton';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { getPropertyStatusBadge } from '@/features/properties/utils';
import { DealSummaryPrintView } from '../components/DealSummaryPrintView';

import type { OfferHandoffRequestDto } from '@/shared/api/types';
import {
  useOffer,
  useAcceptOffer,
  useRejectOffer,
  useWithdrawOffer,
  useUpdateOfferHandoff,
} from '../hooks/useOffers';

import {
  getAllowedActions,
  computeLatestOfferPrice,
} from '../rules/negotiationEngine';

import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { NegotiationTimeline } from '../components/NegotiationTimeline';
import { NegotiationActionModal } from '../components/NegotiationActionModal';
import { CounterOfferModal } from '../components/CounterOfferModal';
import { OwnerHandoffModal } from '../components/OwnerHandoffModal';
import { SeekerHandoffCard } from '../components/SeekerHandoffCard';

export const OfferDetailsPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const { success, error: showError } = useToast();

  const isOwner = user?.userType === 'Owner';
  const dashboardPath = isOwner ? '/dashboard/owner' : '/seeker';
  const offersListPath = isOwner ? '/owner/offers' : '/seeker/offers';
  const offersListLabel = isOwner
    ? t('nav.incomingOffers')
    : t('nav.offerHistory');

  const { data: offer, isLoading, isError, error, refetch } = useOffer(publicId);

  const acceptMutation = useAcceptOffer();
  const rejectMutation = useRejectOffer();
  const withdrawMutation = useWithdrawOffer();
  const updateHandoffMutation = useUpdateOfferHandoff();

  const [confirmAction, setConfirmAction] = useState<'accept' | 'reject' | null>(null);
  const [isCounterOpen, setIsCounterOpen] = useState(false);
  const [isOwnerAcceptOpen, setIsOwnerAcceptOpen] = useState(false);
  const [isHandoffEditOpen, setIsHandoffEditOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const handleBeforePrint = () => setIsPrinting(true);
    const handleAfterPrint = () => setIsPrinting(false);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const handlePrintDealSummary = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
    }, 50);
  };
  const actionSubmittingRef = useRef(false);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC]">
        <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
          <Skeleton className="w-2/3 sm:w-1/3 h-5 rounded-lg" />

          <Skeleton className="w-full h-56 rounded-2xl" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Skeleton className="w-full h-36 rounded-2xl" />
            <Skeleton className="w-full h-36 rounded-2xl" />
          </div>

          <Skeleton className="w-full h-64 rounded-2xl" />
        </div>
      </main>
    );
  }

  const isNotFound =
    !publicId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(publicId) ||
    (error as { status?: number; response?: { status?: number } } | null)?.status === 404 ||
    (error as { response?: { status?: number } } | null)?.response?.status === 404;

  if (isError || !offer) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-4">
        <Card className="w-full max-w-md p-8 text-center border border-slate-200 bg-white shadow-sm rounded-2xl space-y-5">
          {isNotFound ? (
            <p className="text-5xl font-black text-slate-300">404</p>
          ) : (
            <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-[#142D4E]">
              {isNotFound ? t('negotiation.offerNotFoundTitle') : t('common.errorOccurred')}
            </h2>
            {isNotFound && (
              <p className="text-sm text-slate-500">
                {t('negotiation.offerNotFoundDesc')}
              </p>
            )}
          </div>

          <Link to={offersListPath} className="block">
            <Button
              variant="secondary"
              block
              leftIcon={<ArrowLeft className="w-4 h-4 rtl-mirror" />}
            >
              {offersListLabel}
            </Button>
          </Link>
        </Card>
      </main>
    );
  }

  const allowedActions = getAllowedActions(offer, user?.userType, offer.property);

  const latestPrice = computeLatestOfferPrice(
    offer.latestPrice,
    offer.myOfferPrice
  );

  const isWithdrawn =
    offer.status === 'Rejected' &&
    (offer.history ?? []).some(
      (h) => h.actionType === 'Rejected' && h.actorRole?.toLowerCase() === 'seeker'
    );

  const isPropertySold = offer.property?.status === 'Sold';

  const propertyStatusBadge = getPropertyStatusBadge(
    offer.property?.status,
    offer.property?.listingType,
    t
  );

  const isSeekerPendingWithdraw =
    user?.userType === 'Seeker' && offer.status === 'Pending';

  const isActionPending =
    acceptMutation.isPending ||
    rejectMutation.isPending ||
    withdrawMutation.isPending ||
    updateHandoffMutation.isPending;

  const handleApiError = (err: unknown) => {
    const apiErr = err as { isConcurrencyConflict?: boolean; status?: number; detail?: string };
    if (apiErr?.isConcurrencyConflict || apiErr?.status === 409) {
      showError(t('common.concurrencyError'));
    } else {
      showError(apiErr?.detail || t('common.errorOccurred'));
    }
    refetch();
  };

  const handleOwnerAcceptHandoff = async (dto: OfferHandoffRequestDto) => {
    if (!publicId || actionSubmittingRef.current || isActionPending) return;
    try {
      actionSubmittingRef.current = true;
      await acceptMutation.mutateAsync({ publicId, handoff: dto });
      success(t('common.success'), t('negotiation.acceptSuccess'));
      setIsOwnerAcceptOpen(false);
      refetch();
    } catch (err) {
      handleApiError(err);
      setIsOwnerAcceptOpen(false);
    } finally {
      actionSubmittingRef.current = false;
    }
  };

  const handleUpdateHandoff = async (dto: OfferHandoffRequestDto) => {
    if (!publicId || actionSubmittingRef.current || isActionPending) return;
    try {
      actionSubmittingRef.current = true;
      await updateHandoffMutation.mutateAsync({ publicId, dto });
      success(t('common.success'), t('handoff.updateSuccess'));
      setIsHandoffEditOpen(false);
      refetch();
    } catch (err) {
      handleApiError(err);
    } finally {
      actionSubmittingRef.current = false;
    }
  };

  const handleConfirmAction = async () => {
    if (!publicId || !confirmAction || actionSubmittingRef.current || isActionPending) {
      return;
    }

    try {
      actionSubmittingRef.current = true;
      if (confirmAction === 'accept') {
        await acceptMutation.mutateAsync(publicId);

        success(
          t('common.success'),
          t('negotiation.acceptSuccess')
        );
      } else if (isSeekerPendingWithdraw) {
        await withdrawMutation.mutateAsync({
          publicId,
          rowVersion: offer.rowVersion ?? undefined,
        });

        success(
          t('common.success'),
          t('negotiation.withdrawSuccess')
        );
      } else {
        await rejectMutation.mutateAsync(publicId);

        success(
          t('common.success'),
          t('negotiation.rejectSuccess')
        );
      }

      setConfirmAction(null);
      refetch();
    } catch (err: unknown) {
      const apiErr = err as {
        isConcurrencyConflict?: boolean;
        status?: number;
        detail?: string;
      };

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
    <>
      <main className="min-h-screen bg-[#F8FAFC] print:hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-7">

        {/* Breadcrumb */}
        <nav className="flex items-center flex-wrap gap-2 text-xs sm:text-sm text-slate-500">
          <Link
            to={dashboardPath}
            className="hover:text-blue-600 transition-colors"
          >
            {t('nav.dashboard')}
          </Link>

          <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-slate-400 shrink-0" />

          <Link
            to={offersListPath}
            className="hover:text-blue-600 transition-colors"
          >
            {offersListLabel}
          </Link>

          <ChevronRight className="w-3.5 h-3.5 rtl-mirror text-slate-400 shrink-0" />

          <span className="font-semibold text-[#142D4E] truncate max-w-[180px] sm:max-w-xs">
            {offer.property?.title || t('negotiation.offerDetails')}
          </span>
        </nav>

        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center flex-wrap gap-2 text-blue-600">
              <Handshake className="w-5 h-5" />
              <span className="text-xs font-bold tracking-wide uppercase">
                {t('negotiation.offerDetails')}
              </span>
              {offer.property?.status && (
                <Badge variant={propertyStatusBadge.variant} size="sm">
                  {propertyStatusBadge.label}
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#142D4E]">
              {offer.property?.title || t('negotiation.offerDetails')}
            </h1>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <OfferStatusBadge
              status={offer.status}
              roundNumber={offer.roundNumber}
              isWithdrawn={isWithdrawn}
            />
          </div>
        </div>

        {/* Main Offer Card */}
        <Card className="overflow-hidden border border-slate-200 bg-white shadow-sm rounded-2xl">

          {/* Card Header */}
          <div className="p-5 sm:p-7 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

              <div className="flex items-start gap-4 min-w-0">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      {t('negotiation.roundOf', {
                        current: offer.roundNumber ?? 1,
                        max: 2,
                      })}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-[#142D4E] break-words">
                    {offer.property?.title}
                  </h2>
                </div>
              </div>

              {offer.property?.publicId && (
                <Link
                  to={`/properties/${offer.property.publicId}`}
                  className="shrink-0"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Building2 className="w-4 h-4" />}
                  >
                    {t('negotiation.viewProperty')}
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Pricing Section */}
          <div className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-[#142D4E]">
                {t('negotiation.latestPrice')}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Initial Offer */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-medium text-slate-500 block">
                  {t('negotiation.initialOffer')}
                </span>

                <p className="text-xl sm:text-2xl font-bold text-slate-700">
                  {formatEgp(offer.myOfferPrice, i18n.language)}
                </p>
              </div>

              {/* Latest Price */}
              <div className="relative overflow-hidden p-5 rounded-xl bg-blue-50 border border-blue-100 space-y-2">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-100/50 rounded-full blur-2xl translate-x-1/2 -translate-y-1/2" />

                <span className="relative text-xs font-semibold text-blue-700 block">
                  {t('negotiation.latestPrice')}
                </span>

                <p className="relative text-2xl sm:text-3xl font-extrabold text-blue-700">
                  {formatEgp(latestPrice, i18n.language)}
                </p>
              </div>
            </div>

            {/* Round Information */}
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock3 className="w-4 h-4 shrink-0" />
              <span>
                {t('negotiation.roundOf', {
                  current: offer.roundNumber ?? 1,
                  max: 2,
                })}
              </span>
            </div>
          </div>

          {/* Sold / Rented Lockout Banner */}
          {isPropertySold && (
            <div className="mx-5 sm:mx-7 mb-5 sm:mb-7 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />

              <p className="text-sm font-medium text-amber-800 leading-relaxed">
                {offer.property?.listingType === 'Rent'
                  ? t('negotiation.rentedBanner')
                  : t('negotiation.soldBanner')}
              </p>
            </div>
          )}

          {offer.property?.isHidden && (
            <div className="mx-5 sm:mx-7 mb-5 sm:mb-7 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-start">
              <AlertCircle className="ms-0.5 mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p className="text-sm font-medium leading-relaxed text-amber-800">
                {t('negotiation.hiddenPropertyNotice')}
              </p>
            </div>
          )}

          {offer.property?.isCounterpartyActive === false && (offer.status === 'Pending' || offer.status === 'Countered') && (
            <div className="mx-5 sm:mx-7 mb-5 sm:mb-7 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-start">
              <AlertCircle className="ms-0.5 mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p className="text-sm font-medium leading-relaxed text-amber-800">
                {t('negotiation.suspendedCounterpartyNotice')}
              </p>
            </div>
          )}

          {/* Actions */}
          {!isPropertySold && allowedActions.length > 0 && (
            <div className="px-5 sm:px-7 py-5 bg-slate-50/80 border-t border-slate-100">
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">

                {allowedActions.includes('reject') && (
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => setConfirmAction('reject')}
                  >
                    {isSeekerPendingWithdraw
                      ? t('negotiation.withdraw')
                      : t('negotiation.reject')}
                  </Button>
                )}

                {allowedActions.includes('counter') && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setIsCounterOpen(true)}
                  >
                    {t('negotiation.counter')}
                  </Button>
                )}

                {allowedActions.includes('accept') && (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => (isOwner ? setIsOwnerAcceptOpen(true) : setConfirmAction('accept'))}
                  >
                    {t('negotiation.accept')}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Accepted Offer Viewing & Contact Handoff Card */}
        <SeekerHandoffCard
          offer={offer}
          isOwner={isOwner}
          onEditHandoff={() => setIsHandoffEditOpen(true)}
          onPrint={handlePrintDealSummary}
        />

        {/* Negotiation History */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-sm">
              <Clock3 className="w-5 h-5 text-blue-600" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#142D4E]">
                {t('negotiation.offerDetails')}
              </h2>
            </div>
          </div>

          <NegotiationTimeline history={offer.history} />
        </section>

        {/* Confirmation Modal */}
        <NegotiationActionModal
          isOpen={confirmAction !== null}
          onClose={() => setConfirmAction(null)}
          action={confirmAction}
          onConfirm={handleConfirmAction}
          isSubmitting={isActionPending}
          latestPrice={latestPrice}
          isWithdraw={
            confirmAction === 'reject' && isSeekerPendingWithdraw
          }
        />

        {/* Counter Offer Modal */}
        <CounterOfferModal
          isOpen={isCounterOpen}
          onClose={() => setIsCounterOpen(false)}
          offerPublicId={offer.publicId || publicId || ''}
          currentOfferPrice={latestPrice}
          roundNumber={offer.roundNumber}
          offerStatus={offer.status}
          onSuccess={() => refetch()}
        />

        {/* Owner Accept & Viewing Handoff Modal */}
        <OwnerHandoffModal
          isOpen={isOwnerAcceptOpen}
          onClose={() => setIsOwnerAcceptOpen(false)}
          mode="accept"
          onSubmit={handleOwnerAcceptHandoff}
          isSubmitting={acceptMutation.isPending}
          latestPrice={latestPrice}
          defaultPhone={user?.phoneNumber}
        />

        {/* Owner Edit Viewing Handoff Modal (after Round 2 Acceptance) */}
        <OwnerHandoffModal
          isOpen={isHandoffEditOpen}
          onClose={() => setIsHandoffEditOpen(false)}
          mode="edit"
          onSubmit={handleUpdateHandoff}
          isSubmitting={updateHandoffMutation.isPending}
          defaultPhone={user?.phoneNumber}
          initialValues={{
            hasFlexibleSchedule: offer.hasFlexibleSchedule ?? false,
            viewingSchedule: offer.ownerViewingSchedule ?? '',
            contactInfo: offer.ownerContactInfo ?? user?.phoneNumber ?? '',
            handoffNote: offer.ownerHandoffNote ?? '',
          }}
        />
      </div>
    </main>
      {isPrinting && <DealSummaryPrintView offer={offer} isOwner={isOwner} />}
    </>
  );
};
