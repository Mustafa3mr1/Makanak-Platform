import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Layers, AlertTriangle, Info } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Pagination } from '@/shared/ui/Pagination';
import { OfferStatusBadge } from '@/features/offers/components/OfferStatusBadge';
import { formatEgp, formatDate } from '@/shared/lib/formatters';
import { adminApi } from '../api/adminApi';

export const AdminLogsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = (searchParams.get('status') as 'Pending' | 'Countered' | 'Accepted' | 'Rejected' | null) ?? undefined;

  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'logs', statusFilter ?? 'all', page, pageSize],
    queryFn: () => adminApi.getAuditLogs({ status: statusFilter, page, pageSize }),
  });
  const logs = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-start text-sm text-blue-900">
        <Info className="ms-0.5 mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <p className="leading-relaxed">{t('admin.offersLogNotice')}</p>
      </div>
      <div>
        <h1 className="text-2xl font-extrabold text-text-primary">{t('admin.logs')}</h1>
        <p className="text-xs text-text-secondary mt-1">{t('admin.logsSubtitle')}</p>
      </div>

      {statusFilter && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-blue-800">
          <span>{isRTL ? `تصفية الحالة: ${statusFilter}` : `Status filter: ${statusFilter}`}</span>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="rounded-lg bg-white px-3 py-1 font-bold text-blue-700 hover:bg-blue-100 transition-colors"
          >
            {isRTL ? 'عرض الكل' : 'Clear filter'}
          </button>
        </div>
      )}

      {isError && (
        <div role="alert" className="p-6 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <AlertTriangle className="w-8 h-8 text-error mx-auto" />
          <p className="text-sm font-bold text-text-primary">{t('common.errorOccurred')}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()}>{t('common.retry')}</Button>
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="w-full h-14 rounded-xl" />)}
        </div>
      )}

      {!isLoading && !isError && logs.length === 0 && (
        <EmptyState icon={Layers} title={t('admin.noLogsTitle')} description={t('admin.noLogsDesc')} />
      )}

      {!isLoading && !isError && logs.length > 0 && (
        <Card className="p-0 overflow-hidden border border-line">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-slate-50 border-b border-line text-xs text-text-secondary uppercase">
                <tr>
                  <th className="py-3 px-4 text-start">{t('negotiation.userCol')}</th>
                  <th className="py-3 px-4 text-start">{t('negotiation.actionCol')}</th>
                  <th className="py-3 px-4 text-start">{t('nav.properties')}</th>
                  <th className="py-3 px-4 text-start">{t('negotiation.priceCol')}</th>
                  <th className="py-3 px-4 text-start">{t('negotiation.status')}</th>
                  <th className="py-3 px-4 text-end">{t('negotiation.timeCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.publicId} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-text-primary">
                      {log.actorName}{' '}
                      <Badge variant="neutral" size="sm" className="ms-1">{log.actorRole}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-text-secondary">{log.action}</td>
                    <td className="py-3 px-4 text-xs font-medium text-text-primary">{log.targetTitle}</td>
                    <td className="py-3 px-4 font-bold text-primary">
                      {log.price != null ? formatEgp(log.price, i18n.language) : '—'}
                    </td>
                    <td className="py-3 px-4"><OfferStatusBadge status={log.status} /></td>
                    <td className="py-3 px-4 text-end text-xs text-text-muted">{formatDate(log.createdAt, i18n.language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {!isLoading && !isError && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
};
