import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Calendar, Phone } from 'lucide-react';
import type { OfferHandoffRequestDto } from '@/shared/api/types';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { formatEgp } from '@/shared/lib/formatters';

export interface OwnerHandoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'accept' | 'edit';
  onSubmit: (dto: OfferHandoffRequestDto) => Promise<void>;
  isSubmitting: boolean;
  latestPrice?: number | null;
  defaultPhone?: string | null;
  initialValues?: Partial<OfferHandoffRequestDto>;
}

export const OwnerHandoffModal: React.FC<OwnerHandoffModalProps> = ({
  isOpen,
  onClose,
  mode,
  onSubmit,
  isSubmitting,
  latestPrice,
  defaultPhone,
  initialValues,
}) => {
  const { t, i18n } = useTranslation();
  const [hasFlexibleSchedule, setHasFlexibleSchedule] = useState(false);
  const [viewingSchedule, setViewingSchedule] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [handoffNote, setHandoffNote] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    setHasFlexibleSchedule(initialValues?.hasFlexibleSchedule ?? false);
    setViewingSchedule(initialValues?.viewingSchedule ?? '');
    setContactInfo(initialValues?.contactInfo ?? defaultPhone ?? '');
    setHandoffNote(initialValues?.handoffNote ?? '');
    setContactError(null);
  }, [isOpen, defaultPhone, initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedContact = contactInfo.trim();
    if (!trimmedContact) {
      setContactError(t('handoff.contactInfoRequired'));
      return;
    }

    const normalizedContact = trimmedContact.replace(/[\s-]+/g, '');
    if (!/^(?:(?:\+|00)?20|0)1[0125]\d{8}$/.test(normalizedContact)) {
      const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
      setContactError(
        isRTL
          ? 'يرجى إدخال رقم موبايل مصري صحيح (مثل 01012345678 أو +201012345678).'
          : 'Please enter a valid Egyptian mobile number (e.g., 01012345678 or +201012345678).'
      );
      return;
    }

    setContactError(null);
    await onSubmit({
      hasFlexibleSchedule,
      viewingSchedule: hasFlexibleSchedule ? null : viewingSchedule.trim() || null,
      contactInfo: trimmedContact,
      handoffNote: handoffNote.trim() || null,
    });
  };

  const title = mode === 'accept' ? t('handoff.acceptModalTitle') : t('handoff.editModalTitle');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4 py-1">
        {mode === 'accept' && (
          <div className="space-y-3">
            {latestPrice != null && (
              <div className="p-3 rounded-xl bg-slate-50 border border-line flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium">{t('negotiation.latestPrice')}</span>
                <strong className="text-lg font-extrabold text-primary">
                  {formatEgp(latestPrice, i18n.language)}
                </strong>
              </div>
            )}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t('negotiation.acceptNotice')}</span>
            </div>
          </div>
        )}

        {/* Schedule Mode Radio Group */}
        <div className="space-y-2" role="radiogroup" aria-label={t('handoff.scheduleModeLabel')}>
          <span className="block text-sm font-semibold text-text-primary">
            {t('handoff.scheduleModeLabel')}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              role="radio"
              aria-checked={!hasFlexibleSchedule}
              onClick={() => setHasFlexibleSchedule(false)}
              className={`p-3 rounded-xl border text-start text-xs font-semibold transition-all flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                !hasFlexibleSchedule
                  ? 'border-primary bg-primary-soft/40 text-primary-dark ring-1 ring-primary/20'
                  : 'border-line bg-surface text-text-secondary hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>{t('handoff.specifyTimes')}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={hasFlexibleSchedule}
              onClick={() => setHasFlexibleSchedule(true)}
              className={`p-3 rounded-xl border text-start text-xs font-semibold transition-all flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                hasFlexibleSchedule
                  ? 'border-primary bg-primary-soft/40 text-primary-dark ring-1 ring-primary/20'
                  : 'border-line bg-surface text-text-secondary hover:bg-slate-50'
              }`}
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>{t('handoff.flexibleSchedule')}</span>
            </button>
          </div>
        </div>

        {/* Available Viewing Times (when not flexible) */}
        {!hasFlexibleSchedule && (
          <div className="space-y-1.5">
            <label htmlFor="viewing-schedule" className="block text-sm font-semibold text-text-primary">
              {t('handoff.viewingTimesLabel')}
            </label>
            <textarea
              id="viewing-schedule"
              rows={2}
              maxLength={500}
              value={viewingSchedule}
              onChange={(e) => setViewingSchedule(e.target.value)}
              placeholder={t('handoff.viewingTimesPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-line bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        )}

        {/* Required Contact Info */}
        <Input
          label={t('handoff.contactInfoLabel')}
          placeholder={t('handoff.contactInfoPlaceholder')}
          value={contactInfo}
          onChange={(e) => {
            setContactInfo(e.target.value);
            if (contactError) setContactError(null);
          }}
          error={contactError || undefined}
          required
          maxLength={200}
        />

        {/* Optional Handoff Note */}
        <div className="space-y-1.5">
          <label htmlFor="handoff-note" className="block text-sm font-semibold text-text-primary">
            {t('handoff.notesLabel')}
          </label>
          <textarea
            id="handoff-note"
            rows={2}
            maxLength={1000}
            value={handoffNote}
            onChange={(e) => setHandoffNote(e.target.value)}
            placeholder={t('handoff.notesPlaceholder')}
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-line bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {mode === 'accept' ? t('handoff.confirmAccept') : t('handoff.saveDetails')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
