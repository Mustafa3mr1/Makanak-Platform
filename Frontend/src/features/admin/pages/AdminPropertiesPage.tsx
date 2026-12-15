import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Eye, EyeOff, AlertTriangle, Search } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Pagination } from '@/shared/ui/Pagination';
import { Input } from '@/shared/ui/Input';
import { useToast } from '@/shared/ui/ToastContext';
import { formatEgp, formatArea } from '@/shared/lib/formatters';
import { getPropertyStatusBadge, getListingTypeBadge, getPropertyTypeLabel } from '@/features/properties/utils';
import { adminApi } from '../api/adminApi';
import type { PropertyStatus } from '@/shared/api/types';

export const AdminPropertiesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = (searchParams.get('status') as PropertyStatus | null) ?? undefined;
  const search = searchParams.get('search') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const pageSize = 10;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'properties', statusFilter ?? 'all', search, page, pageSize],
    queryFn: () => adminApi.getProperties({ status: statusFilter, search: search || undefined, page, pageSize }),
  });
  const properties = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  const updateSearch = (value: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value.trim()) nextParams.set('search', value);
    else nextParams.delete('search');
    nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const updatePage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage > 1) nextParams.set('page', String(nextPage));
    else nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const toggleMutation = useMutation({
    mutationFn: (id: string) => adminApi.togglePropertyVisibility(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'properties'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      success(t('common.success'), t('admin.propertyVisibilityUpdated'));
    },
    onError: (err: unknown) => {
      const apiErr = err as { detail?: string; message?: string };
      error(t('common.errorOccurred'), apiErr.detail || apiErr.message);
    },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary">{t('admin.properties')}</h1>
          <p className="text-xs text-text-secondary mt-1">{t('admin.propertiesSubtitle')}</p>
        </div>

        {statusFilter && (
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-800">
            <span>{isRTL ? `الحالة: ${statusFilter}` : `Status: ${statusFilter}`}</span>
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="rounded-lg bg-white px-2.5 py-1 font-bold text-blue-700 hover:bg-blue-100 transition-colors"
            >
              {isRTL ? 'عرض الكل' : 'Clear'}
            </button>
          </div>
        )}
      </div>

      <div className="max-w-xl">
        <Input
          value={search}
          onChange={(event) => updateSearch(event.target.value)}
          placeholder={t('property.searchPlaceholder')}
          leftIcon={<Search className="h-4 w-4 text-slate-400" />}
          aria-label={t('property.searchPlaceholder')}
        />
      </div>

      {isError && (
        <div role="alert" className="p-6 text-center bg-surface border border-error/20 rounded-card space-y-3">
          <AlertTriangle className="w-8 h-8 text-error mx-auto" />
          <p className="text-sm font-bold text-text-primary">{t('common.errorOccurred')}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()}>{t('common.retry')}</Button>
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="w-full h-20 rounded-xl" />)}
        </div>
      )}

      {!isLoading && !isError && properties.length === 0 && (
        <EmptyState icon={Building2} title={t('property.noPropertiesFound')} description={t('property.noPropertiesFoundDesc')} />
      )}

      {!isLoading && !isError && properties.length > 0 && (
        <div className="space-y-3">
          {properties.map((prop) => {
            const statusBadge = getPropertyStatusBadge(prop.status, prop.listingType, t);
            const listingBadge = getListingTypeBadge(prop.listingType, t);

            return (
              <Card key={prop.publicId} className="p-4 border border-line flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={listingBadge.variant} size="sm">{listingBadge.label}</Badge>
                    <Badge variant={statusBadge.variant} size="sm">{statusBadge.label}</Badge>
                    {prop.isHidden && <Badge variant="error" size="sm">{t('admin.hidden')}</Badge>}
                  </div>
                  <h2 className="text-base font-bold text-text-primary truncate">{prop.title}</h2>
                  <p className="text-xs text-text-secondary">
                    {getPropertyTypeLabel(prop.propertyType, t)} • {prop.city} • {prop.ownerName} • {formatArea(prop.areaSqm)}
                  </p>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                  <span className="text-base font-extrabold text-primary">{formatEgp(prop.price, i18n.language)}</span>
                  <Button
                    variant={prop.isHidden ? 'primary' : 'secondary'}
                    size="sm"
                    leftIcon={prop.isHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    isLoading={toggleMutation.isPending}
                    onClick={() => toggleMutation.mutate(prop.publicId)}
                  >
                    {prop.isHidden ? t('admin.approve') : t('admin.hide')}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && !isError && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={updatePage} />
      )}
    </div>
  );
};
