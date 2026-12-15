import React, { useMemo } from 'react';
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

  // Ensure chronological order (oldest -> newest) regardless of server/mock array ordering
  const sortedHistory = useMemo(() => {
    if (!history || history.length === 0) return [];
    return [...history].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeA - timeB;
      return (a.roundNumber ?? 1) - (b.roundNumber ?? 1);
    });
  }, [history]);

  if (sortedHistory.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-text-muted bg-slate-50 rounded-xl border border-line">
        {t('negotiation.noHistory')}
      </div>
    );
  }

  const isSeekerWithdraw = (actionType?: string, actorRole?: string | null) =>
    actionType === 'Rejected' && actorRole?.toLowerCase() === 'seeker';

  const getActionBadgeVariant = (actionType?: string, actorRole?: string | null): BadgeVariant => {
    switch (actionType) {
      case 'Submitted':
        return 'sale';
      case 'Countered':
        return 'pending';
      case 'Accepted':
        return 'success';
      case 'Rejected':
        return isSeekerWithdraw(actionType, actorRole) ? 'neutral' : 'error';
      default:
        return 'neutral';
    }
  };

  const getActionLabel = (actionType?: string, actorRole?: string | null): string => {
    switch (actionType) {
      case 'Submitted':
        return t('negotiation.actionSubmitted');
      case 'Countered':
        return t('negotiation.actionCountered');
      case 'Accepted':
        return t('negotiation.actionAccepted');
      case 'Rejected':
        return isSeekerWithdraw(actionType, actorRole)
          ? t('negotiation.statusWithdrawn')
          : t('negotiation.actionRejected');
      default:
        return actionType || '';
    }
  };

  const getRoleLabel = (actorRole?: string | null): string => {
    if (!actorRole) return '';
    if (actorRole.toLowerCase() === 'owner') return t('negotiation.roleOwner');
    if (actorRole.toLowerCase() === 'seeker') return t('negotiation.roleSeeker');
    return actorRole;
  };

  return (
    <div className={`overflow-hidden border border-line rounded-xl bg-surface ${className}`}>
      <div className="px-5 py-3.5 bg-slate-50 border-b border-line flex items-center justify-between">
        <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <span>{t('negotiation.historyTitle')}</span>
        </h4>
        <span className="text-xs text-text-secondary font-medium">
          {sortedHistory.length === 1
            ? t('negotiation.singleEvent')
            : t('negotiation.eventsCount', { count: sortedHistory.length })}
        </span>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="bg-slate-50/50 text-text-secondary uppercase tracking-wider text-[11px] border-b border-line">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.userCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.actionCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.roundCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.priceCol')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t('negotiation.timeCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sortedHistory.map((item, idx) => (
              <tr
                key={`${item.createdAt ?? idx}-${item.actionType ?? idx}-${idx}`}
                className="hover:bg-slate-50/60 transition-colors"
              >
                {/* Party */}
                <td className="py-3.5 px-4">
                  <div className="font-bold text-text-primary">
                    {item.actorFullName || getRoleLabel(item.actorRole) || t('negotiation.partyFallback')}
                  </div>
                  {item.actorRole && (
                    <span className="text-[10px] text-text-muted">{getRoleLabel(item.actorRole)}</span>
                  )}
                </td>

                {/* Action */}
                <td className="py-3.5 px-4">
                  <Badge variant={getActionBadgeVariant(item.actionType, item.actorRole)} size="sm">
                    {getActionLabel(item.actionType, item.actorRole)}
                  </Badge>
                </td>

                {/* Round */}
                <td className="py-3.5 px-4 font-medium text-text-secondary whitespace-nowrap">
                  {t('negotiation.roundBadge', { round: item.roundNumber ?? 1 })}
                </td>

                {/* Price in EGP */}
                <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">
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
