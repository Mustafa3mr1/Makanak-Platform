import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { OfferListItemDto, PropertyDetailsDto } from '@/shared/api/types';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp, formatPriceInput } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { offerKeys, useCreateOffer } from '../hooks/useOffers';
import { validateOfferPrice } from '../rules/negotiationEngine';

export interface SubmitOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: PropertyDetailsDto;
  activeOffer?: OfferListItemDto | null;
}

export const SubmitOfferModal: React.FC<SubmitOfferModalProps> = ({
  isOpen,
  onClose,
  property,
  activeOffer,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { success: showSuccess, error: showError } = useToast();
  const { isAuthenticated, user } = useAuthStore();
  const createOfferMutation = useCreateOffer();

  const [price, setPrice] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [createdOfferId, setCreatedOfferId] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const isSuccess = createdOfferId !== null;
  const isOwnerOfProperty = isAuthenticated && user?.publicId === property.owner?.publicId;
  const isOwnerRole = isAuthenticated && user?.userType === 'Owner';
  const isPropertyUnavailable = property.status !== 'Available';

  useEffect(() => {
    if (isOpen) {
      setPrice('');
      setError(null);
      setCreatedOfferId(null);
      submittingRef.current = false;
    }
  }, [isOpen, property.publicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || createOfferMutation.isPending || isSuccess) {
      return;
    }

    if (isPropertyUnavailable) {
      setError(t('property.unavailableForOffers'));
      return;
    }

    if (activeOffer) {
      setError(t('property.activeOfferNotice'));
      return;
    }

    const validation = validateOfferPrice(price);
    if (!validation.valid) {
      setError(
        validation.reason === 'required'
          ? t('property.offerAmountRequired')
          : t('property.offerAmountInvalid')
      );
      return;
    }

    if (validation.value > 1_000_000_000) {
      const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
      setError(
        isRTL
          ? 'السعر المدخل كبير جداً (الحد الأقصى 1,000,000,000 ج.م).'
          : 'Offer price cannot exceed 1,000,000,000 EGP.'
      );
      return;
    }

    if (property.price && validation.value < property.price * 0.5) {
      const minPriceFormatted = formatEgp(Math.ceil(property.price * 0.5), i18n.language);
      const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
      setError(
        isRTL
          ? `يجب ألا يقل العرض المبدئي عن 50% من السعر المطلوب (${minPriceFormatted}).`
          : `Initial offer must be at least 50% of the asking price (${minPriceFormatted}).`
      );
      return;
    }

    if (property.price && validation.value > property.price) {
      const maxPriceFormatted = formatEgp(property.price, i18n.language);
      const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
      setError(
        isRTL
          ? `لا يمكن أن يتجاوز العرض السعر المطلوب للعقار (${maxPriceFormatted}).`
          : `Initial offer cannot exceed the asking price (${maxPriceFormatted}).`
      );
      return;
    }

    if (!property.publicId) {
      setError(t('common.errorOccurred'));
      return;
    }

    try {
      submittingRef.current = true;
      setError(null);
      const created = await createOfferMutation.mutateAsync({
        propertyPublicId: property.publicId,
        initialPrice: validation.value,
      });
      setCreatedOfferId(created.publicId || 'created');
      showSuccess(t('property.offerSuccess'));
    } catch (err: unknown) {
      const apiErr = err as { detail?: string; code?: string; status?: number };
      if (apiErr?.code === 'duplicate_active_offer' || apiErr?.status === 409) {
        queryClient.invalidateQueries({ queryKey: offerKeys.all });
      }
      const message = apiErr?.detail || t('common.errorOccurred');
      setError(message);
      showError(message);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleClose = () => {
    setPrice('');
    setError(null);
    setCreatedOfferId(null);
    submittingRef.current = false;
    onClose();
  };

  const handleLoginRedirect = () => {
    const returnUrl = encodeURIComponent(`/properties/${property.publicId}`);
    navigate(`/login?returnUrl=${returnUrl}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isSuccess ? t('common.success') : t('property.offerModalTitle')}
      size="md"
    >
      {/* Unauthenticated View */}
      {!isAuthenticated ? (
        <div className="py-4 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-primary flex items-center justify-center mx-auto">
            <Info className="w-6 h-6" />
          </div>
          <p className="text-sm text-text-secondary max-w-sm mx-auto">
            {t('auth.guestOfferNotice')}
          </p>
          <Button block variant="primary" onClick={handleLoginRedirect}>
            {t('auth.signIn')}
          </Button>
        </div>
      ) : isOwnerOfProperty ? (
        /* Owner of property cannot offer */
        <div className="py-4 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-warning mx-auto" />
          <p className="text-sm font-semibold text-text-primary">
            {t('property.ownPropertyNotice')}
          </p>
        </div>
      ) : isSuccess ? (
        /* Success State */
        <div className="py-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-success-soft text-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-text-primary">
            {t('property.offerSuccess')}
          </h4>
          <p className="text-xs text-text-secondary max-w-xs mx-auto">
            {t('property.offerRoundRule')}
          </p>
          <div className="pt-2 flex gap-3">
            <Button variant="secondary" block onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              block
              onClick={() => {
                const target =
                  createdOfferId && createdOfferId !== 'created'
                    ? `/seeker/offers/${createdOfferId}`
                    : '/dashboard/seeker';
                handleClose();
                navigate(target);
              }}
            >
              {createdOfferId && createdOfferId !== 'created'
                ? t('negotiation.viewDetails')
                : t('property.viewInDashboard')}
            </Button>
          </div>
        </div>
      ) : isPropertyUnavailable ? (
        <div className="py-4 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-warning mx-auto" />
          <p className="text-sm font-semibold text-text-primary">
            {property.status === 'Sold'
              ? property.listingType === 'Rent'
                ? t('property.rentedNotice')
                : t('property.soldNotice')
              : t('property.pendingNotice')}
          </p>
        </div>
      ) : activeOffer ? (
        <div className="py-4 text-center space-y-4">
          <Info className="w-10 h-10 text-primary mx-auto" />
          <p className="text-sm font-semibold text-text-primary">
            {t('property.activeOfferNotice')}
          </p>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" block onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              block
              onClick={() => {
                handleClose();
                navigate(`/seeker/offers/${activeOffer.publicId}`);
              }}
            >
              {t('property.viewActiveOffer')}
            </Button>
          </div>
        </div>
      ) : (
        /* Offer Form */
        <form onSubmit={handleSubmit} noValidate className="space-y-4 py-2">
          {/* Property Summary */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-line flex items-center justify-between">
            <div>
              <span className="text-xs text-text-secondary block">
                {t('property.askingPrice')}
              </span>
              <span className="text-base font-bold text-primary">
                {formatEgp(property.price, i18n.language)}
              </span>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-line text-text-secondary">
              {t('negotiation.roundOf', { current: 1, max: 2 })}
            </span>
          </div>

          {/* 2-Round Negotiation Explanatory Rule */}
          <div className="flex gap-2.5 p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900 leading-relaxed">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>{t('property.offerRoundRule')}</span>
          </div>

          {/* Warning if user role is Owner */}
          {isOwnerRole && (
            <div className="flex gap-2 p-3 rounded-xl bg-warning-soft text-xs text-warning-text">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t('property.ownerRoleOfferWarning')}</span>
            </div>
          )}

          {/* Price Input */}
          <Input
            label={t('property.offerAmount')}
            type="text"
            inputMode="decimal"
            dir="ltr"
            required
            placeholder={t('property.offerAmountPlaceholder')}
            value={price}
            onChange={(e) => {
              setPrice(formatPriceInput(e.target.value));
              if (error) setError(null);
            }}
            error={error || undefined}
          />

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={createOfferMutation.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createOfferMutation.isPending}
            >
              {t('property.submitOfferButton')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
