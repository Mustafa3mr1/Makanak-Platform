import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Users, Building2, Inbox, CheckCircle2, ArrowRight, AlertTriangle } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { formatEgp, formatDate } from '@/shared/lib/formatters';
import { adminApi } from '../api/adminApi';

export const AdminDashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();

  const { data: stats, isLoading: statsLoading, isError: statsError, refetch: refetchStats } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminApi.getDashboardStats(),
  });

  const { data: logsPage, isLoading: logsLoading } = useQuery({
    queryKey: ['admin', 'logs', 'recent'],
    queryFn: () => adminApi.getAuditLogs({ page: 1, pageSize: 4 }),
  });
  const logs = logsPage?.items ?? [];

  const kpis = [
    { to: '/admin/users', label: t('admin.totalUsers'), value: stats?.totalUsers ?? 0, icon: Users, color: 'bg-blue-50 text-primary' },
    { to: '/admin/properties?status=Available', label: t('admin.activeListings'), value: stats?.activeListings ?? 0, icon: Building2, color: 'bg-success-soft text-success' },
    { to: '/admin/logs', label: t('admin.totalOffers'), value: stats?.totalOffers ?? 0, icon: Inbox, color: 'bg-warning-soft text-warning-text' },
    { to: '/admin/logs?status=Accepted', label: t('admin.completedDeals'), value: stats?.completedDeals ?? 0, icon: CheckCircle2, color: 'bg-purple-50 text-purple-600' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary">{t('admin.dashboardTitle')}</h1>
          <p className="text-xs text-text-secondary mt-1">{t('admin.dashboardSubtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/users"><Button variant="secondary" size="sm">{t('admin.users')}</Button></Link>
          <Link to="/admin/properties"><Button variant="primary" size="sm">{t('admin.properties')}</Button></Link>
        </div>
      </div>

      {statsError && (
        <div role="alert" className="p-6 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <AlertTriangle className="w-8 h-8 text-error mx-auto" />
          <p className="text-sm font-bold text-text-primary">{t('common.errorOccurred')}</p>
          <Button variant="primary" size="sm" onClick={() => refetchStats()}>{t('common.retry')}</Button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="block group">
              <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] text-text-secondary uppercase font-semibold block">{kpi.label}</span>
                  <span className="text-xl font-bold text-text-primary">{statsLoading ? '—' : kpi.value}</span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">{t('admin.recentActivity')}</h2>
          <Link to="/admin/logs" className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1">
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl-mirror" />
          </Link>
        </div>

        {logsLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="w-full h-16 rounded-xl" />
            ))}
          </div>
        )}

        {!logsLoading && (!logs || logs.length === 0) && (
          <EmptyState icon={Inbox} title={t('admin.noLogsTitle')} description={t('admin.noLogsDesc')} />
        )}

        {!logsLoading && logs && logs.length > 0 && (
          <div className="space-y-2.5">
            {logs.slice(0, 4).map((log) => (
              <Card key={log.publicId} className="p-4 border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-text-primary">{log.actorName}</span>
                  <span className="text-xs text-text-secondary mx-1.5">• {log.action} •</span>
                  <span className="text-xs font-medium text-primary">{log.targetTitle}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  {log.price != null && <strong className="text-text-primary">{formatEgp(log.price, i18n.language)}</strong>}
                  <span>{formatDate(log.createdAt, i18n.language)}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
