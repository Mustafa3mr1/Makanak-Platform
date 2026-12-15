import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Scale } from 'lucide-react';
import type { OfferStatus } from '@/shared/api/types';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp, formatPriceInput } from '@/shared/lib/formatters';
import { useCounterOffer } from '../hooks/useOffers';
import { validateOfferPrice } from '../rules/negotiationEngine';

export interface CounterOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  offerPublicId: string;
  currentOfferPrice?: number | null;
  roundNumber?: number | null;
  offerStatus?: OfferStatus | null;
  onSuccess: () => void;
}

export const CounterOfferModal: React.FC<CounterOfferModalProps> = ({
  isOpen,
  onClose,
  offerPublicId,
  currentOfferPrice,
  roundNumber,
  offerStatus,
  onSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const counterMutation = useCounterOffer();
  const { success: showSuccess, error: showError } = useToast();

  const [counterPrice, setCounterPrice] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleClose = () => {
    setCounterPrice('');
    setError(null);
    submittingRef.current = false;
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      setCounterPrice('');
      setError(null);
      submittingRef.current = false;
    }
  }, [isOpen, offerPublicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || counterMutation.isPending) {
      return;
    }

    if ((roundNumber != null && roundNumber >= 2) || (offerStatus && offerStatus !== 'Pending')) {
      setError(t('negotiation.counterRoundLimitError'));
      return;
    }

    const validation = validateOfferPrice(counterPrice);
    if (!validation.valid) {
      setError(
        validation.reason === 'required'
          ? t('negotiation.counterAmountRequired')
          : t('negotiation.counterAmountInvalid')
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

    if (currentOfferPrice != null && validation.value <= currentOfferPrice) {
      const minCounterFormatted = formatEgp(currentOfferPrice, i18n.language);
      const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
      setError(
        isRTL
          ? `يجب أن يكون العرض المقابل أعلى من عرض العميل المبدئي (${minCounterFormatted}).`
          : `Counter offer must be greater than the seeker's initial offer (${minCounterFormatted}).`
      );
      return;
    }

    try {
      submittingRef.current = true;
      setError(null);
      await counterMutation.mutateAsync({
        publicId: offerPublicId,
        dto: { counterPrice: validation.value },
      });
      showSuccess(t('common.success'), t('negotiation.counterSuccess'));
      onSuccess();
      handleClose();
    } catch (err: unknown) {
      const apiErr = err as { isConcurrencyConflict?: boolean; detail?: string; status?: number };
      if (apiErr?.isConcurrencyConflict || apiErr?.status === 409) {
        setError(t('common.concurrencyError'));
        showError(t('common.concurrencyError'));
      } else {
        const message = apiErr?.detail || t('common.errorOccurred');
        setError(message);
        showError(message);
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const isConcurrencyError = error === t('common.concurrencyError');

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('negotiation.counter')}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="py-2 space-y-4">
        {/* Round 2 Notice */}
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed flex gap-2.5">
          <Scale className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <span>{t('negotiation.counterNotice')}</span>
        </div>

        {/* Current Seeker Offer */}
        {currentOfferPrice != null && (
          <div className="p-3 rounded-xl bg-slate-50 border border-line flex justify-between items-center text-xs">
            <span className="text-text-secondary">{t('negotiation.currentSeekerOffer')}</span>
            <strong className="text-text-primary">
              {formatEgp(currentOfferPrice, i18n.language)}
            </strong>
          </div>
        )}

        {/* Price Input */}
        <Input
          label={t('negotiation.enterCounterPrice')}
          type="text"
          inputMode="decimal"
          dir="ltr"
          required
          placeholder="e.g. 9,200,000"
          value={counterPrice}
          onChange={(e) => {
            setCounterPrice(formatPriceInput(e.target.value));
            if (error) setError(null);
          }}
          error={error || undefined}
        />

        {isConcurrencyError && (
          <div className="flex items-center justify-between gap-2 text-xs text-error">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onSuccess();
                handleClose();
              }}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={counterMutation.isPending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={counterMutation.isPending}
          >
            {t('negotiation.counter')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
