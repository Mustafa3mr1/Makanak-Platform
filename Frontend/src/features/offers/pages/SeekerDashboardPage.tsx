import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Clock, CheckCircle2, MessageSquare, AlertCircle, ArrowRight } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useAuthStore } from '@/features/auth/store/authStore';
import { dashboardApi } from '@/features/dashboard/api/dashboardApi';
import { useMyOffers } from '../hooks/useOffers';
import { OfferCard } from '../components/OfferCard';

export const SeekerDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: stats } = useQuery({
    queryKey: ['dashboard', 'seeker'],
    queryFn: () => dashboardApi.getSeekerDashboard(),
  });

  const { data, isLoading, isError, refetch } = useMyOffers(1, 5);

  const items = data?.items || [];
  const totalCount = stats?.totalOffers ?? data?.totalCount ?? items.length;
  const pendingCount = stats?.pending ?? items.filter((o) => o.status === 'Pending').length;
  const counteredCount = stats?.countered ?? items.filter((o) => o.status === 'Countered').length;
  const acceptedCount = stats?.accepted ?? items.filter((o) => o.status === 'Accepted').length;

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-soft flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-blue-200">
            {t('dashboard.seekerWelcome')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {user?.fullName
              ? t('dashboard.welcomeUser', { name: user.fullName })
              : t('dashboard.seekerWelcome')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-md">
            {t('dashboard.seekerSubtitle')}
          </p>
        </div>
        <Link to="/properties">
          <Button variant="secondary" size="md">
            {t('home.ctaBrowse')}
          </Button>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to="/seeker/offers" className="block group">
          <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-text-secondary uppercase font-semibold block">
                {t('dashboard.totalOffers')}
              </span>
              <span className="text-xl font-bold text-text-primary">
                {totalCount}
              </span>
            </div>
          </Card>
        </Link>

        <Link to="/seeker/offers?status=Pending" className="block group">
          <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning-text flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-text-secondary uppercase font-semibold block">
                {t('dashboard.pendingOffers')}
              </span>
              <span className="text-xl font-bold text-warning-text">{pendingCount}</span>
            </div>
          </Card>
        </Link>

        <Link to="/seeker/offers?status=Countered" className="block group">
          <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-text-secondary uppercase font-semibold block">
                {t('dashboard.counteredOffers')}
              </span>
              <span className="text-xl font-bold text-purple-600">{counteredCount}</span>
            </div>
          </Card>
        </Link>

        <Link to="/seeker/offers?status=Accepted" className="block group">
          <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-success-soft text-success flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-text-secondary uppercase font-semibold block">
                {t('dashboard.acceptedOffers')}
              </span>
              <span className="text-xl font-bold text-success-text">{acceptedCount}</span>
            </div>
          </Card>
        </Link>
      </div>

      {/* Active & Recent Offers */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">{t('nav.offerHistory')}</h2>
          <Link
            to="/seeker/offers"
            className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl-mirror" />
          </Link>
        </div>

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-5 bg-surface border border-line rounded-card flex gap-4">
                <Skeleton className="w-20 h-20 rounded-xl" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="w-1/4 h-5 rounded" />
                  <Skeleton className="w-1/2 h-4 rounded" />
                  <Skeleton className="w-1/3 h-3 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="p-6 text-center bg-surface border border-error/20 rounded-card space-y-3">
            <p className="text-sm text-text-secondary">{t('common.errorOccurred')}</p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              {t('common.retry')}
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title={t('dashboard.noActiveOffersTitle')}
            description={t('negotiation.noOffersAllDesc')}
            actionLabel={t('home.ctaBrowse')}
            onAction={() => navigate('/properties')}
          />
        )}

        {/* List of Offers */}
        {!isLoading && !isError && items.length > 0 && (
          <div className="space-y-3">
            {items.map((offer) => (
              <OfferCard key={offer.publicId} offer={offer} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
