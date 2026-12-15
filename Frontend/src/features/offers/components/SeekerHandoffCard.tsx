import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarCheck2, Check, Copy, Edit3, FileText, MessageCircle, Phone, Printer } from 'lucide-react';
import type { OfferDetailsDto } from '@/shared/api/types';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';

export interface SeekerHandoffCardProps {
  offer: OfferDetailsDto;
  isOwner: boolean;
  onEditHandoff?: () => void;
  onPrint?: () => void;
}

export const SeekerHandoffCard: React.FC<SeekerHandoffCardProps> = ({
  offer,
  isOwner,
  onEditHandoff,
  onPrint,
}) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const [copied, setCopied] = useState(false);

  if (offer.status !== 'Accepted') return null;

  const hasHandoffDetails = Boolean(
    offer.hasFlexibleSchedule ||
    offer.ownerViewingSchedule?.trim() ||
    offer.ownerContactInfo?.trim() ||
    offer.ownerHandoffNote?.trim()
  );

  if (!hasHandoffDetails) {
    if (isOwner) {
      return (
        <Card className="p-5 sm:p-7 border-2 border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-blue-50/40 rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <CalendarCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-amber-950">{t('handoff.pendingOwnerTitle')}</h2>
                <p className="text-xs text-amber-900 mt-1 leading-relaxed">{t('handoff.pendingOwnerDesc')}</p>
              </div>
            </div>

            {onEditHandoff && (
              <Button
                type="button"
                variant="primary"
                size="md"
                className="shrink-0"
                leftIcon={<Edit3 className="w-4 h-4" />}
                onClick={onEditHandoff}
              >
                {t('handoff.setHandoffCta')}
              </Button>
            )}
          </div>
        </Card>
      );
    }

    return (
      <Card className="p-5 sm:p-7 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-blue-50/40 rounded-2xl shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950">{t('handoff.waitingOwnerTitle')}</h2>
            <p className="text-xs text-emerald-800 mt-1 leading-relaxed">{t('handoff.waitingOwnerDesc')}</p>
          </div>
        </div>
      </Card>
    );
  }

  const contact = offer.ownerContactInfo?.trim() || '';
  const digitsOnly = contact.replace(/[^\d]/g, '');
  const telValue = contact.replace(/[^\d+]/g, '');
  const whatsappUrl = digitsOnly ? `https://wa.me/${digitsOnly}` : undefined;

  const handleCopy = async () => {
    if (!contact) return;
    try {
      await navigator.clipboard.writeText(contact);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card className="p-5 sm:p-7 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-blue-50/40 rounded-2xl shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950">{t('handoff.cardTitle')}</h2>
            <p className="text-xs text-emerald-800 mt-0.5">
              {isOwner ? t('handoff.ownerPreviewSubtitle') : t('handoff.cardSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="w-3.5 h-3.5" />}
            onClick={() => (onPrint ? onPrint() : window.print())}
          >
            {isRTL ? 'طباعة ملخص الصفقة' : 'Print Deal Summary'}
          </Button>

          {isOwner && onEditHandoff && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              onClick={onEditHandoff}
            >
              {t('handoff.editModalTitle')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Viewing Schedule */}
        <div className="p-4 rounded-xl bg-white border border-emerald-100 space-y-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
            {t('handoff.scheduleLabel')}
          </span>
          {offer.hasFlexibleSchedule ? (
            <Badge variant="success" size="md">{t('handoff.flexibleBadge')}</Badge>
          ) : offer.ownerViewingSchedule ? (
            <p className="text-sm font-semibold text-slate-800 whitespace-pre-line">
              {offer.ownerViewingSchedule}
            </p>
          ) : (
            <p className="text-xs text-slate-500">{t('handoff.noScheduleYet')}</p>
          )}
        </div>

        {/* Owner Contact Info */}
        <div className="p-4 rounded-xl bg-white border border-emerald-100 space-y-2.5">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
            {t('handoff.contactLabel')}
          </span>
          {contact ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-extrabold text-slate-900" dir="ltr">
                  {contact}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCopy}
                  leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {copied ? t('handoff.copied') : t('handoff.copy')}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t('handoff.whatsapp')}</span>
                  </a>
                )}
                {telValue && (
                  <a
                    href={`tel:${telValue}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t('handoff.call')}</span>
                  </a>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">—</p>
          )}
        </div>
      </div>

      {/* Optional Viewing & Contract Notes */}
      {offer.ownerHandoffNote && (
        <div className="p-4 rounded-xl bg-white border border-emerald-100 flex items-start gap-2.5">
          <FileText className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-slate-600 block">{t('handoff.notesTitle')}</span>
            <p className="text-sm text-slate-700 whitespace-pre-line">{offer.ownerHandoffNote}</p>
          </div>
        </div>
      )}
    </Card>
  );
};
