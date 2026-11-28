import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Scale } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { useToast } from '@/shared/ui/ToastContext';
import { useCounterOffer } from '../hooks/useOffers';

export interface CounterOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  offerPublicId: string;
  currentOfferPrice?: number | null;
  onSuccess: () => void;
}

export const CounterOfferModal: React.FC<CounterOfferModalProps> = ({
  isOpen,
  onClose,
  offerPublicId,
  currentOfferPrice,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const counterMutation = useCounterOffer();
  const { success: showSuccess, error: showError } = useToast();

  const [counterPrice, setCounterPrice] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(counterPrice.replace(/,/g, ''));
    if (!priceNum || isNaN(priceNum) || priceNum <= 0) {
      setError(t('common.errorOccurred'));
      return;
    }

    try {
      setError(null);
      await counterMutation.mutateAsync({
        publicId: offerPublicId,
        dto: { counterPrice: priceNum },
      });
      showSuccess(t('common.success'), t('negotiation.counterSuccess'));
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { isConcurrencyConflict?: boolean; detail?: string; status?: number };
      if (apiErr?.isConcurrencyConflict || apiErr?.status === 409) {
        setError(t('common.concurrencyError'));
        showError(t('common.concurrencyError'));
      } else {
        setError(apiErr?.detail || t('common.errorOccurred'));
        showError(apiErr?.detail || t('common.errorOccurred'));
      }
    }
  };

  const handleClose = () => {
    setCounterPrice('');
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('negotiation.counter')}
      size="md"
    >
      <form onSubmit={handleSubmit} className="py-2 space-y-4">
        {/* Round 2 Notice */}
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed flex gap-2.5">
          <Scale className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <span>{t('negotiation.counterNotice')}</span>
        </div>

        {/* Current Seeker Offer */}
        {currentOfferPrice != null && (
          <div className="p-3 rounded-xl bg-slate-50 border border-line flex justify-between items-center text-xs">
            <span className="text-text-secondary">{t('negotiation.currentSeekerOffer')}</span>
            <strong className="text-text-primary">{currentOfferPrice.toLocaleString()} {t('property.egp')}</strong>
          </div>
        )}

        {/* Price Input */}
        <Input
          label={t('negotiation.enterCounterPrice')}
          type="number"
          required
          min={1}
          step="1000"
          placeholder="e.g. 9,200,000"
          value={counterPrice}
          onChange={(e) => setCounterPrice(e.target.value)}
          error={error || undefined}
        />

        {error && (
          <div className="flex items-center justify-between gap-2 text-xs text-error">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {error === t('common.concurrencyError') && (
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
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose}>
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
