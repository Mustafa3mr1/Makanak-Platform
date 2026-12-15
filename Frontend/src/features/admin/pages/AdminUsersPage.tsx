import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Search, AlertTriangle } from 'lucide-react';
import type { UserType } from '@/shared/api/types';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Pagination } from '@/shared/ui/Pagination';
import { useToast } from '@/shared/ui/ToastContext';
import { formatDate } from '@/shared/lib/formatters';
import { adminApi } from '../api/adminApi';

const roleBadgeVariant: Record<UserType, 'neutral' | 'success' | 'warning'> = {
  Admin: 'warning',
  Owner: 'neutral',
  Seeker: 'success',
};

export const AdminUsersPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserType | 'All'>('All');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', roleFilter, search, page, pageSize],
    queryFn: () =>
      adminApi.getUsers({
        role: roleFilter === 'All' ? undefined : roleFilter,
        search: search.trim() || undefined,
        page,
        pageSize,
      }),
  });
  const users = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  const toggleMutation = useMutation({
    mutationFn: (id: string) => adminApi.toggleUserStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      success(t('common.success'), t('admin.userStatusUpdated'));
    },
    onError: (err: unknown) => {
      const apiErr = err as { detail?: string; message?: string };
      error(t('common.errorOccurred'), apiErr.detail || apiErr.message);
    },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-text-primary">{t('admin.users')}</h1>
        <p className="text-xs text-text-secondary mt-1">{t('admin.usersSubtitle')}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="w-full sm:max-w-xs">
          <Input
            aria-label={t('admin.searchUsers')}
            placeholder={t('admin.searchUsers')}
            leftIcon={<Search className="w-4 h-4" />}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl overflow-x-auto">
          {(['All', 'Owner', 'Seeker', 'Admin'] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setRoleFilter(role);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                roleFilter === role ? 'bg-white text-primary shadow-xs' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {role === 'All' ? t('property.all') : role}
            </button>
          ))}
        </div>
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
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="w-full h-14 rounded-xl" />)}
        </div>
      )}

      {!isLoading && !isError && users.length === 0 && (
        <EmptyState icon={Users} title={t('admin.noUsersTitle')} description={t('admin.noUsersDesc')} />
      )}

      {!isLoading && !isError && users.length > 0 && (
        <Card className="p-0 overflow-hidden border border-line">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-slate-50 border-b border-line text-xs text-text-secondary uppercase">
                <tr>
                  <th className="py-3 px-4 text-start">{t('auth.fullName')}</th>
                  <th className="py-3 px-4 text-start">{t('auth.email')}</th>
                  <th className="py-3 px-4 text-start">{t('admin.roleCol')}</th>
                  <th className="py-3 px-4 text-start">{t('admin.statusCol')}</th>
                  <th className="py-3 px-4 text-start">{t('admin.joinedCol')}</th>
                  <th className="py-3 px-4 text-end">{t('negotiation.actionCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((user) => (
                  <tr key={user.publicId} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-text-primary">{user.fullName}</td>
                    <td className="py-3 px-4 text-text-secondary text-xs">{user.email}</td>
                    <td className="py-3 px-4">
                      <Badge variant={roleBadgeVariant[user.userType]} size="sm">{user.userType}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={user.isActive ? 'success' : 'error'} size="sm">
                        {user.isActive ? t('admin.active') : t('admin.suspended')}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-text-muted">{formatDate(user.createdAt, i18n.language)}</td>
                    <td className="py-3 px-4 text-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={toggleMutation.isPending}
                        onClick={() => toggleMutation.mutate(user.publicId)}
                      >
                        {user.isActive ? t('admin.suspend') : t('admin.activate')}
                      </Button>
                    </td>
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
