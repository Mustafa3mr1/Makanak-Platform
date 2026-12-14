import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OfferDetailsDto } from '@/shared/api/types';
import { formatEgp, formatDate } from '@/shared/lib/formatters';

export interface DealSummaryPrintViewProps {
  offer: OfferDetailsDto;
  isOwner: boolean;
}

export const DealSummaryPrintView: React.FC<DealSummaryPrintViewProps> = ({
  offer,
  isOwner,
}) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');

  if (offer.status !== 'Accepted') return null;

  const finalPrice = offer.latestPrice ?? offer.myOfferPrice ?? 0;
  const counterpartyLabel = isOwner
    ? isRTL
      ? 'المشتري / المستأجر'
      : 'Seeker / Buyer'
    : isRTL
      ? 'مالك العقار'
      : 'Property Owner';

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      className="hidden print:block p-6 bg-white text-slate-900 space-y-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
            Makanak · مكانك
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            {isRTL ? 'ملخص الصفقة وموعد المعاينة' : 'Deal & Viewing Summary'}
          </h1>
        </div>
        <div className={`text-xs text-slate-600 ${isRTL ? 'text-left' : 'text-right'}`}>
          <p>
            <span className="font-semibold">
              {isRTL ? 'مرجع الصفقة:' : 'Deal Ref:'}
            </span>{' '}
            <span dir="ltr">{offer.publicId}</span>
          </p>
          <p className="mt-1">
            <span className="font-semibold">
              {isRTL ? 'تاريخ الطباعة:' : 'Printed:'}
            </span>{' '}
            {formatDate(new Date().toISOString(), i18n.language)}
          </p>
        </div>
      </div>

      {/* Property & Pricing */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-300 p-4">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {isRTL ? 'العقار' : 'Property'}
          </p>
          <p className="text-base font-bold text-slate-900 mt-0.5">
            {offer.property?.title || '—'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {offer.property?.city || '—'} •{' '}
            {offer.property?.listingType === 'Rent'
              ? isRTL
                ? 'إيجار'
                : 'Rent'
              : isRTL
                ? 'بيع'
                : 'Sale'}
          </p>
        </div>

        <div className="space-y-1">
          <div>
            <span className="text-xs text-slate-500">
              {t('negotiation.initialOffer')}:{' '}
            </span>
            <span className="text-sm font-semibold text-slate-800">
              {formatEgp(offer.myOfferPrice, i18n.language)}
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-700">
              {isRTL ? 'السعر النهائي المتفق عليه:' : 'Agreed Final Price:'}{' '}
            </span>
            <span className="text-lg font-extrabold text-blue-700">
              {formatEgp(finalPrice, i18n.language)}
            </span>
          </div>
        </div>
      </div>

      {/* Viewing & Contact Handoff */}
      <div className="rounded-xl border border-slate-300 p-4 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-200 pb-2">
          {t('handoff.cardTitle')}
        </h2>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">{counterpartyLabel}</p>
            <p className="font-bold text-slate-900 mt-0.5">
              {offer.counterparty?.fullName || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {t('handoff.contactLabel')}
            </p>
            <p className="font-bold text-slate-900 mt-0.5" dir="ltr">
              {offer.ownerContactInfo || '—'}
            </p>
          </div>
        </div>

        <div className="text-sm">
          <p className="text-xs font-semibold text-slate-500">
            {t('handoff.scheduleLabel')}
          </p>
          <p className="font-semibold text-slate-900 mt-0.5 whitespace-pre-line">
            {offer.hasFlexibleSchedule
              ? t('handoff.flexibleBadge')
              : offer.ownerViewingSchedule || t('handoff.noScheduleYet')}
          </p>
        </div>

        {offer.ownerHandoffNote && (
          <div className="text-sm">
            <p className="text-xs font-semibold text-slate-500">
              {t('handoff.notesTitle')}
            </p>
            <p className="text-slate-800 mt-0.5 whitespace-pre-line">
              {offer.ownerHandoffNote}
            </p>
          </div>
        )}
      </div>

      {/* Negotiation History */}
      {offer.history && offer.history.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-extrabold text-slate-900">
            {t('negotiation.historyTitle')}
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-2 text-start">
                  {t('negotiation.roundCol')}
                </th>
                <th className="border border-slate-300 px-3 py-2 text-start">
                  {t('negotiation.userCol')}
                </th>
                <th className="border border-slate-300 px-3 py-2 text-start">
                  {t('negotiation.actionCol')}
                </th>
                <th className="border border-slate-300 px-3 py-2 text-start">
                  {t('negotiation.priceCol')}
                </th>
                <th className="border border-slate-300 px-3 py-2 text-start">
                  {t('negotiation.timeCol')}
                </th>
              </tr>
            </thead>
            <tbody>
              {offer.history.map((item, idx) => (
                <tr key={`${item.roundNumber}-${item.actionType}-${idx}`}>
                  <td className="border border-slate-300 px-3 py-1.5">
                    {item.roundNumber}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5">
                    {item.actorFullName || '—'}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5">
                    {item.actionType}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                    {formatEgp(item.price, i18n.language)}
                  </td>
                  <td className="border border-slate-300 px-3 py-1.5">
                    {item.createdAt ? formatDate(item.createdAt, i18n.language) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-slate-300 pt-3 text-[11px] text-slate-500">
        {isRTL
          ? 'تم إنشاء هذا الملخص عبر منصة مكانك — اتفاق مباشر بين المالك والباحث بدون وسطاء.'
          : 'Generated via Makanak Platform — direct Owner-to-Seeker agreement with zero brokerage fees.'}
      </div>
    </section>
  );
};
