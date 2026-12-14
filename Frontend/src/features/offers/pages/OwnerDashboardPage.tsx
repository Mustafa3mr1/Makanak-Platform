import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  PlusCircle,
  Clock,
  CheckCircle2,
  Inbox,
  ArrowRight,
  TrendingUp,
  Home,
  Key,
  XCircle,
} from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useAuthStore } from '@/features/auth/store/authStore';
import { dashboardApi } from '@/features/dashboard/api/dashboardApi';
import { useIncomingOffers } from '@/features/offers/hooks/useOffers';
import { OfferCard } from '@/features/offers/components/OfferCard';

export const OwnerDashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard', 'owner'],
    queryFn: () => dashboardApi.getOwnerDashboard(),
  });

  const {
    data: offersData,
    isLoading: offersLoading,
    isError: offersError,
    refetch: refetchOffers,
  } = useIncomingOffers(1, 5);
  const incomingOffers = offersData?.items || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-8">
      {/* Welcome & Quick Action Header */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-soft flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-blue-200">
            {t('dashboard.ownerWelcome')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {user?.fullName ? t('dashboard.welcomeUser', { name: user.fullName }) : t('dashboard.ownerWelcome')}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-md">
            {t('dashboard.ownerSubtitle')}
          </p>
        </div>
        <Link to="/owner/properties/new">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<PlusCircle className="w-4 h-4" />}
          >
            {t('nav.addProperty')}
          </Button>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { to: '/owner/properties', label: t('dashboard.totalProperties'), value: stats?.totalProperties, icon: Building2, iconClass: 'bg-blue-50 text-primary', valueClass: 'text-text-primary' },
          { to: '/owner/properties?status=Available', label: t('dashboard.availableProperties'), value: stats?.availableProperties, icon: CheckCircle2, iconClass: 'bg-success-soft text-success', valueClass: 'text-success-text' },
          { to: '/owner/offers?status=Pending', label: t('dashboard.pendingOffers'), value: stats?.pendingOffers, icon: Clock, iconClass: 'bg-warning-soft text-warning-text', valueClass: 'text-warning-text' },
          { to: '/owner/offers', label: t('dashboard.totalOffers'), value: stats?.totalOffers, icon: Inbox, iconClass: 'bg-purple-50 text-purple-600', valueClass: 'text-purple-600' },
          { to: '/owner/offers?status=Accepted', label: t('dashboard.acceptedOffers'), value: stats?.acceptedDeals, icon: TrendingUp, iconClass: 'bg-emerald-50 text-emerald-600', valueClass: 'text-emerald-600' },
          { to: '/owner/properties?status=Sold&listingType=Sale', label: t('dashboard.soldProperties'), value: stats?.soldProperties, icon: Home, iconClass: 'bg-indigo-50 text-indigo-600', valueClass: 'text-indigo-600' },
          { to: '/owner/properties?status=Sold&listingType=Rent', label: t('dashboard.rentedProperties'), value: stats?.rentedProperties, icon: Key, iconClass: 'bg-cyan-50 text-cyan-600', valueClass: 'text-cyan-600' },
          { to: '/owner/offers?status=Rejected', label: t('dashboard.rejectedOffers'), value: stats?.rejectedOffers, icon: XCircle, iconClass: 'bg-rose-50 text-rose-600', valueClass: 'text-rose-600' },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Link key={metric.label} to={metric.to} className="block group">
              <Card className="p-4 border border-line bg-surface flex items-center gap-3 transition-all hover:border-primary/40 hover:shadow-hover hover:-translate-y-0.5 cursor-pointer">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${metric.iconClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] text-text-secondary uppercase font-semibold block">
                    {metric.label}
                  </span>
                  <span className={`text-xl font-bold ${metric.valueClass}`}>
                    {statsLoading ? '—' : metric.value ?? 0}
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Incoming Offers */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">{t('nav.incomingOffers')}</h2>
          <Link
            to="/owner/offers"
            className="text-xs font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl-mirror" />
          </Link>
        </div>

        {offersLoading && (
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

        {!offersLoading && offersError && (
          <Card className="p-6 text-center space-y-3 border border-error/20 bg-surface">
            <p className="text-sm font-medium text-error-text">
              {t('common.errorOccurred')}
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetchOffers()}>
              {t('common.retry', 'Retry')}
            </Button>
          </Card>
        )}

        {!offersLoading && !offersError && incomingOffers.length === 0 && (
          <EmptyState
            icon={Inbox}
            title={t('dashboard.noIncomingOffersTitle')}
            description={t('dashboard.noIncomingOffersDesc')}
            actionLabel={t('nav.addProperty')}
            onAction={() => navigate('/owner/properties/new')}
          />
        )}

        {!offersLoading && !offersError && incomingOffers.length > 0 && (
          <div className="space-y-3">
            {incomingOffers.map((offer) => (
              <OfferCard
                key={offer.publicId}
                offer={offer}
                detailsBaseUrl="/owner/offers"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
