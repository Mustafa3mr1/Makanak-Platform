import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck } from 'lucide-react';
import type { OfferListItemDto } from '@/shared/api/types';
import { useAuthStore } from '@/features/auth/store/authStore';
import { offersApi } from '../api/offersApi';
import { OfferStatusBadge } from './OfferStatusBadge';
import { formatEgp } from '@/shared/lib/formatters';

const getNotificationKey = (item: OfferListItemDto): string =>
  `${item.publicId ?? ''}:${item.status ?? ''}:${item.updatedAt ?? ''}`;

function loadReadKeys(storageKey: string | null): Set<string> {
  if (!storageKey) return new Set();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((k) => typeof k === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadKeys(storageKey: string | null, keys: Set<string>): void {
  if (!storageKey) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    // Keep only the most recent 100 keys to prevent unbounded storage growth
    const trimmed = Array.from(keys).slice(-100);
    window.localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export const NotificationBell: React.FC = () => {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const { isAuthenticated, user } = useAuthStore();

  const isOwner = user?.userType === 'Owner';
  const isSeeker = user?.userType === 'Seeker';
  const enabled = isAuthenticated && (isOwner || isSeeker);
  const storageKey = user?.publicId ? `makanak_read_notifications_${user.publicId}` : null;

  const [isOpen, setIsOpen] = useState(false);
  const [readKeys, setReadKeys] = useState<Set<string>>(() => loadReadKeys(storageKey));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReadKeys(loadReadKeys(storageKey));
  }, [storageKey]);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.publicId, user?.userType],
    enabled,
    refetchInterval: 20_000,
    queryFn: async () => {
      if (isOwner) {
        const res = await offersApi.getIncomingOffers(1, 10, 'Pending');
        return res.items ?? [];
      }
      if (isSeeker) {
        const res = await offersApi.getMyOffers(1, 10);
        return (res.items ?? []).filter(
          (o) => o.status === 'Countered' || o.status === 'Accepted'
        );
      }
      return [];
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  if (!enabled) return null;

  const baseOfferPath = isOwner ? '/owner/offers' : '/seeker/offers';
  const unreadCount = notifications.filter((item) => !readKeys.has(getNotificationKey(item))).length;

  const markAsRead = (item: OfferListItemDto) => {
    const key = getNotificationKey(item);
    if (readKeys.has(key)) return;
    const next = new Set(readKeys);
    next.add(key);
    setReadKeys(next);
    saveReadKeys(storageKey, next);
  };

  const markAllAsRead = () => {
    if (notifications.length === 0) return;
    const next = new Set(readKeys);
    notifications.forEach((item) => next.add(getNotificationKey(item)));
    setReadKeys(next);
    saveReadKeys(storageKey, next);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isRTL ? 'الإشعارات' : 'Notifications'}
        aria-expanded={isOpen}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          dir={isRTL ? 'rtl' : 'ltr'}
          className="absolute end-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div>
              <span className="text-sm font-bold text-[#142D4E] block">
                {isRTL ? 'التنبيهات' : 'Notifications'}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {isOwner
                  ? isRTL
                    ? 'عروض تنتظر ردك'
                    : 'Awaiting your reply'
                  : isRTL
                    ? 'تحديثات عروضك'
                    : 'Offer updates'}
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-50 transition-colors"
              >
                <CheckCheck size={13} />
                <span>{isRTL ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">
              {isRTL ? 'لا توجد تنبيهات جديدة حالياً.' : 'No new notifications right now.'}
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {notifications.map((item) => {
                const isUnread = !readKeys.has(getNotificationKey(item));
                return (
                  <Link
                    key={item.publicId}
                    to={`${baseOfferPath}/${item.publicId}`}
                    onClick={() => {
                      markAsRead(item);
                      setIsOpen(false);
                    }}
                    className={`block px-4 py-3 transition-colors hover:bg-slate-50 ${
                      isUnread ? 'bg-blue-50/50' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="flex items-center gap-2 min-w-0">
                        {isUnread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        )}
                        <span className="text-xs font-bold text-[#142D4E] truncate">
                          {item.property?.title || (isRTL ? 'عقار' : 'Property')}
                        </span>
                      </span>
                      <OfferStatusBadge status={item.status} />
                    </div>
                    <p className="text-xs font-semibold text-blue-600">
                      {formatEgp(item.latestPrice ?? item.myOfferPrice, i18n.language)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

          <Link
            to={baseOfferPath}
            onClick={() => setIsOpen(false)}
            className="block border-t border-slate-100 bg-slate-50 py-2.5 text-center text-xs font-bold text-blue-600 hover:bg-blue-50"
          >
            {isRTL ? 'عرض كل العروض' : 'View All Offers'}
          </Link>
        </div>
      )}
    </div>
  );
};
