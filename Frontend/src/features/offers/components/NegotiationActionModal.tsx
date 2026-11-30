import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { formatEgp } from '@/shared/lib/formatters';

export interface NegotiationActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: 'accept' | 'reject' | null;
  onConfirm: () => Promise<void>;
  isSubmitting: boolean;
  latestPrice?: number | null;
  isWithdraw?: boolean;
}

export const NegotiationActionModal: React.FC<NegotiationActionModalProps> = ({
  isOpen,
  onClose,
  action,
  onConfirm,
  isSubmitting,
  latestPrice,
  isWithdraw = false,
}) => {
  const { t, i18n } = useTranslation();

  if (!action) return null;

  const isAccept = action === 'accept';
  const title = isWithdraw
    ? t('negotiation.withdraw')
    : isAccept
      ? t('negotiation.accept')
      : t('negotiation.reject');
  const notice = isWithdraw
    ? t('negotiation.withdrawNotice')
    : isAccept
      ? t('negotiation.acceptNotice')
      : t('negotiation.rejectNotice');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="py-4 space-y-4">
        {/* Warning Icon */}
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
            isAccept ? 'bg-success-soft text-success' : 'bg-error-soft text-error'
          }`}
        >
          {isAccept ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
        </div>

        {/* Price callout if available */}
        {latestPrice != null && (
          <div className="text-center">
            <span className="text-xs text-text-secondary block">
              {t('negotiation.latestPrice')}
            </span>
            <span className="text-2xl font-extrabold text-primary">
              {formatEgp(latestPrice, i18n.language)}
            </span>
          </div>
        )}

        {/* Irreversible Action Banner */}
        <div
          className={`p-3.5 rounded-xl border text-xs leading-relaxed flex gap-2.5 ${
            isAccept
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>

        {/* Confirmation buttons */}
        <div className="flex items-center justify-end gap-3 pt-3">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={isAccept ? 'primary' : 'danger'}
            onClick={onConfirm}
            isLoading={isSubmitting}
          >
            {title}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
