import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { PropertyDetailsDto } from '@/shared/api/types';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { offersApi } from '../api/offersApi';

export interface SubmitOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: PropertyDetailsDto;
}

export const SubmitOfferModal: React.FC<SubmitOfferModalProps> = ({
  isOpen,
  onClose,
  property,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { success: showSuccess, error: showError } = useToast();
  const { isAuthenticated, user } = useAuthStore();

  const [price, setPrice] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isOwnerOfProperty = isAuthenticated && user?.publicId === property.owner?.publicId;
  const isOwnerRole = isAuthenticated && user?.userType === 'Owner';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOwnerRole) return; // Owners cannot submit offers

    const numericPrice = parseFloat(price.replace(/,/g, ''));
    if (!numericPrice || isNaN(numericPrice) || numericPrice <= 0) {
      setError(t('common.errorOccurred'));
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await offersApi.create({
        propertyPublicId: property.publicId,
        initialPrice: numericPrice,
      });
      setIsSuccess(true);
      showSuccess(t('property.offerSuccess'));
    } catch (err: unknown) {
      const apiErr = err as { detail?: string };
      const detail = apiErr?.detail ?? '';
      // Hide raw technical/server exceptions from the user
      const isTechnical =
        /entity changes|inner exception|exception|stack|sql/i.test(detail);
      const message =
        detail && !isTechnical ? detail : t('common.errorOccurred');
      setError(message);
      showError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setPrice('');
    setError(null);
    setIsSuccess(false);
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
                handleClose();
                navigate('/dashboard/seeker');
              }}
            >
              {t('property.viewInDashboard')}
            </Button>
          </div>
        </div>
      ) : (
        /* Offer Form */
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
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
              <span>Note: You are currently signed in as an Owner.</span>
            </div>
          )}

          {/* Price Input */}
          <Input
            label={t('property.offerAmount')}
            type="number"
            required
            min={1}
            step="1000"
            placeholder={t('property.offerAmountPlaceholder')}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            error={error || undefined}
          />

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <Button type="button" variant="secondary" onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={isOwnerRole}
            >
              {t('property.submitOfferButton')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};