
import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Inbox,
  PlusCircle,
  Home,
  LogOut,
  Layers,
  Users,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Menu,
  X,
  User,
} from 'lucide-react';

import { useAuthStore } from '@/features/auth/store/authStore';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const isRTL = i18n.dir() === 'rtl';

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = () => {
    setIsMobileOpen(false);
    logout();
    navigate('/login');
  };

  const closeMobileSidebar = () => {
    setIsMobileOpen(false);
  };

  // Close mobile sidebar when navigating
  useEffect(() => {
    setIsMobileOpen(false);
  }, [navigate]);

  // Prevent background scrolling while mobile sidebar is open
  useEffect(() => {
    if (!isMobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMobileOpen]);

  const isOwner = user?.userType === 'Owner';
  const isSeeker = user?.userType === 'Seeker';
  const isAdmin = user?.userType === 'Admin';

  const navItems: NavItem[] = [
    ...(isOwner
      ? [
          {
            to: '/dashboard/owner',
            label: t('nav.dashboard', 'Dashboard'),
            icon: <Home size={19} />,
          },
          {
            to: '/owner/properties',
            label: t('nav.myProperties', 'My Properties'),
            icon: <Building2 size={19} />,
          },
          {
            to: '/owner/properties/new',
            label: t('nav.addProperty', 'Add Property'),
            icon: <PlusCircle size={19} />,
          },
          {
            to: '/owner/offers',
            label: t('nav.incomingOffers', 'Incoming Offers'),
            icon: <Inbox size={19} />,
          },
        ]
      : []),

    ...(isSeeker
      ? [
          {
            to: '/dashboard/seeker',
            label: t('nav.dashboard', 'Dashboard'),
            icon: <Home size={19} />,
          },
          {
            to: '/seeker/offers',
            label: t('nav.offerHistory', 'Offer History'),
            icon: <Inbox size={19} />,
          },
          {
            to: '/properties',
            label: t('nav.properties', 'Explore Properties'),
            icon: <Building2 size={19} />,
          },
        ]
      : []),

    ...(isAdmin
      ? [
          {
            to: '/admin',
            label: t('admin.dashboard', 'Admin Dashboard'),
            icon: <Home size={19} />,
          },
          {
            to: '/admin/users',
            label: t('admin.users', 'Users'),
            icon: <Users size={19} />,
          },
          {
            to: '/admin/properties',
            label: t('admin.properties', 'Properties'),
            icon: <Building2 size={19} />,
          },
          {
            to: '/admin/logs',
            label: t('admin.logs', 'Audit Logs'),
            icon: <Layers size={19} />,
          },
        ]
      : []),
    ...(user
      ? [
          {
            to: '/profile',
            label: t('nav.profile', isRTL ? 'الملف الشخصي' : 'Profile'),
            icon: <User size={19} />,
          },
        ]
      : []),
  ];

  const userInitial =
    user?.fullName?.charAt(0) ||
    user?.email?.charAt(0) ||
    'U';

  const sidebarContent = (
    <>
      {/* Decorative Background */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

      {/* Brand */}
      <div
        className={`relative flex shrink-0 border-b border-white/10 ${
          isCollapsed
            ? 'flex-col items-center gap-3 px-3 py-5'
            : 'flex-row items-center justify-between gap-2 px-5 py-6'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-900/40">
            <Building2 size={24} strokeWidth={2.2} />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <span className="block text-xl font-black leading-tight tracking-tight text-white">
                Makanak
              </span>
              <span className="mt-1 block text-[11px] font-bold tracking-widest text-blue-300">
                مكانك
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse / Expand Toggle */}
        <button
          type="button"
          onClick={() => setIsCollapsed((previous) => !previous)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden shrink-0 items-center justify-center border border-white/10 bg-[#1C3454] text-slate-300 shadow-lg transition hover:bg-blue-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:flex ${
            isCollapsed ? 'h-9 w-9 rounded-xl' : 'h-8 w-8 rounded-lg'
          }`}
        >
          {isCollapsed ? (
            isRTL ? <ChevronLeft size={17} /> : <ChevronRight size={17} />
          ) : (
            isRTL ? <ChevronRight size={17} /> : <ChevronLeft size={17} />
          )}
        </button>
      </div>

      {/* User Role */}
      <div
        className={`relative mx-3 mt-5 shrink-0 rounded-xl border border-white/10 bg-white/[0.04] py-3 ${
          isCollapsed ? 'px-2' : 'px-3'
        }`}
        title={isCollapsed ? user?.userType ?? 'Portal' : undefined}
      >
        <div className={`flex items-center gap-2.5 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300">
            {isAdmin ? <ShieldCheck size={17} /> : <Building2 size={17} />}
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {isRTL ? 'نوع الحساب' : 'ACCOUNT TYPE'}
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-white">
                {user?.userType ?? 'Portal'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav
        className={`relative min-h-0 flex-1 space-y-2 overflow-y-auto py-7 ${
          isCollapsed ? 'px-3' : 'px-4'
        }`}
      >
        {!isCollapsed && (
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            {isRTL ? 'القائمة الرئيسية' : 'MAIN MENU'}
          </p>
        )}

        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            onClick={closeMobileSidebar}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center overflow-hidden rounded-xl py-3 text-sm font-semibold transition-all duration-200 ${
                isCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                  : 'text-slate-400 hover:bg-white/[0.07] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex shrink-0 items-center justify-center transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-500 group-hover:text-blue-300'
                  }`}
                >
                  {item.icon}
                </span>

                {!isCollapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>

                    {isActive && (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <ChevronLeft
                          size={15}
                          className={isRTL ? 'rotate-180' : ''}
                        />
                      </span>
                    )}
                  </>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Profile & Logout */}
      <div
        className={`relative mt-auto shrink-0 border-t border-white/10 ${
          isCollapsed ? 'p-3' : 'p-4'
        }`}
      >
        <div
          className={`mb-4 flex items-center rounded-xl border border-white/10 bg-white/[0.05] p-3 ${
            isCollapsed ? 'justify-center' : 'gap-3'
          }`}
          title={isCollapsed ? user?.fullName || user?.email || 'User' : undefined}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-700 text-sm font-extrabold text-white shadow-md">
            {userInitial.toUpperCase()}
          </div>

          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {user?.fullName || 'User'}
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-400">
                {user?.email}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? t('nav.logout', 'Sign Out') : undefined}
          className={`flex w-full items-center justify-center rounded-xl border border-red-400/10 bg-red-500/[0.07] py-3 text-xs font-bold text-red-300 transition-all duration-200 hover:border-red-400/30 hover:bg-red-500/15 hover:text-red-200 ${
            isCollapsed ? 'px-2' : 'gap-2 px-3'
          }`}
        >
          <LogOut size={17} />
          {!isCollapsed && <span>{t('nav.logout', 'Sign Out')}</span>}
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        type="button"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={isMobileOpen}
        className="fixed start-4 top-[84px] z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-lg transition-colors hover:bg-slate-50 md:hidden print:hidden"
      >
        <Menu size={22} />
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-[55] bg-slate-950/60 backdrop-blur-[2px] md:hidden print:hidden"
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        dir={isRTL ? 'rtl' : 'ltr'}
        className={`fixed inset-y-0 start-0 z-[60] flex h-[100dvh] w-72 max-w-[85vw] flex-col overflow-hidden bg-[#101F36] text-white shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          isMobileOpen
            ? 'translate-x-0'
            : isRTL
              ? 'translate-x-full'
              : '-translate-x-full'
        }`}
      >
        <button
          type="button"
          onClick={closeMobileSidebar}
          aria-label="Close sidebar"
          className="absolute end-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
        >
          <X size={19} />
        </button>

        {sidebarContent}
      </aside>

      {/* Desktop & Tablet Sidebar */}
      <aside
        dir={isRTL ? 'rtl' : 'ltr'}
        className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-e border-slate-200/10 bg-[#101F36] text-white shadow-xl transition-[width] duration-300 md:flex ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};
