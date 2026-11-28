import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';
import type { NegotiationHistoryItemDto } from '@/shared/api/types';
import { formatEgp, formatDateTime } from '@/shared/lib/formatters';
import { Badge, type BadgeVariant } from '@/shared/ui/Badge';

export interface NegotiationTimelineProps {
  history?: NegotiationHistoryItemDto[] | null;
  className?: string;
}

export const NegotiationTimeline: React.FC<NegotiationTimelineProps> = ({
  history = [],
  className = '',
}) => {
  const { t, i18n } = useTranslation();

  if (!history || history.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-text-muted bg-slate-50 rounded-xl border border-line">
        No negotiation activity recorded yet.
      </div>
    );
  }

  const getActionBadgeVariant = (actionType?: string): BadgeVariant => {
    switch (actionType) {
      case 'Submitted':
        return 'sale';
      case 'Countered':
        return 'pending';
      case 'Accepted':
        return 'success';
      case 'Rejected':
        return 'error';
      default:
        return 'neutral';
    }
  };

  return (
    <div className={`overflow-hidden border border-line rounded-xl bg-surface ${className}`}>
      <div className="px-5 py-3.5 bg-slate-50 border-b border-line flex items-center justify-between">
        <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <span>{t('negotiation.historyTitle')}</span>
        </h4>
        <span className="text-xs text-text-secondary font-medium">
          {history.length} {history.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="bg-slate-50/50 text-text-secondary uppercase tracking-wider text-[11px] border-b border-line">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.userCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.actionCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">Round</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.priceCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.timeCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {history.map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                {/* Party */}
                <td className="py-3.5 px-4">
                  <div className="font-bold text-text-primary">
                    {item.actorFullName || item.actorRole || 'Party'}
                  </div>
                  {item.actorRole && (
                    <span className="text-[10px] text-text-muted">{item.actorRole}</span>
                  )}
                </td>

                {/* Action */}
                <td className="py-3.5 px-4">
                  <Badge variant={getActionBadgeVariant(item.actionType)} size="sm">
                    {item.actionType}
                  </Badge>
                </td>

                {/* Round */}
                <td className="py-3.5 px-4 font-medium text-text-secondary">
                  Round {item.roundNumber ?? 1}
                </td>

                {/* Price in EGP */}
                <td className="py-3.5 px-4 font-bold text-primary">
                  {formatEgp(item.price, i18n.language)}
                </td>

                {/* Timestamp */}
                <td className="py-3.5 px-4 text-text-muted whitespace-nowrap">
                  {formatDateTime(item.createdAt, i18n.language)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
