
import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Globe,
  LogOut,
  Home,
  Building2,
  Menu,
  X,
  Heart,
} from 'lucide-react';

import { useAuthStore } from '@/features/auth/store/authStore';
import { usePropertyToolsStore } from '@/features/properties/store/propertyToolsStore';
import { NotificationBell } from '@/features/offers/components/NotificationBell';
import { useRtl } from '@/shared/hooks/useRtl';
import { Button } from '../Button';

export const Navbar: React.FC = () => {
  const { t } = useTranslation();

  const { user, isAuthenticated, logout } = useAuthStore();
  const { toggleLanguage, currentLanguage } = useRtl();
  const favoritesCount = usePropertyToolsStore((s) => s.favorites.length);

  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isAdminArea =
    pathname === '/admin' || pathname.startsWith('/admin/');

  const isPropertiesActive =
    pathname === '/properties' || pathname.startsWith('/properties/');

  React.useEffect(() => {
    if (!isMobileMenuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.userType === 'Owner') return '/dashboard/owner';
    if (user.userType === 'Seeker') return '/dashboard/seeker';
    return '/admin';
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 shadow-[0_4px_24px_rgba(15,23,42,0.04)] backdrop-blur-xl">

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[76px] items-center justify-between">

          {/* Brand */}
          <Link
            to="/"
            className={`group flex shrink-0 items-center gap-3 ${
              isAdminArea ? 'lg:invisible' : ''
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#142D4E] text-white shadow-lg shadow-blue-900/20 transition-transform duration-300 group-hover:scale-105">
              <Building2 size={24} strokeWidth={2.2} />
            </div>

            <div className="flex flex-col">
              <span className="text-[22px] font-black leading-none tracking-tight text-[#142D4E]">
                Makanak
              </span>

              <span className="mt-1 text-[11px] font-bold tracking-[0.22em] text-blue-600">
                مكانك
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              to="/properties"
              className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
                isPropertiesActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#142D4E]'
              }`}
            >
              <Building2 size={17} />

              <span>{t('nav.properties', 'Properties')}</span>

              {isPropertiesActive && (
                <span className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-blue-600" />
              )}
            </Link>

            
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 md:flex">

            {/* Language Switch */}
            <button
              type="button"
              onClick={toggleLanguage}
              title="Toggle Language"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <Globe size={16} />
              <span>
                {currentLanguage.startsWith('ar') ? 'English' : 'العربية'}
              </span>
            </button>

            {/* Favorites Link */}
            <Link
              to="/favorites"
              title={currentLanguage.startsWith('ar') ? 'المفضلة' : 'Favorites'}
              aria-label={currentLanguage.startsWith('ar') ? 'المفضلة' : 'Favorites'}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Heart size={17} className={favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : ''} />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white shadow">
                  {favoritesCount > 9 ? '9+' : favoritesCount}
                </span>
              )}
            </Link>

            <div className="h-8 w-px bg-slate-200" />

            {isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <NotificationBell />

                <Link to={getDashboardPath()}>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Home size={16} />}
                  >
                    {t('nav.dashboard', 'Dashboard')}
                  </Button>
                </Link>

                <div className="flex items-center gap-2 border-s border-slate-200 ps-3">
                  <div className="hidden max-w-[150px] flex-col lg:flex">
                    <span className="truncate text-xs font-bold text-[#142D4E]">
                      {user.fullName || user.email}
                    </span>

                    <span className="text-[10px] text-slate-400">
                      {user.userType}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    title={t('nav.logout', 'Logout')}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-all hover:bg-red-50 hover:text-red-600"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="text" size="sm">
                    {t('nav.login', 'Sign In')}
                  </Button>
                </Link>

                <Link to="/register">
                  <Button variant="primary" size="sm">
                    {t('nav.register', 'Sign Up')}
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 md:hidden">

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle Language"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
            >
              <Globe size={19} />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-[#142D4E] transition-colors hover:bg-blue-50"
            >
              {isMobileMenuOpen ? (
                <X size={22} />
              ) : (
                <Menu size={22} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pb-6 pt-4 shadow-xl md:hidden">

          <nav className="flex flex-col gap-2">

            <Link
              to="/properties"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-bold transition-colors ${
                isPropertiesActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Building2 size={19} />
              {t('nav.properties', 'Properties')}
            </Link>

            

          </nav>

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4">

            {isAuthenticated && user ? (
              <>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-bold text-[#142D4E]">
                    {user.fullName || user.email}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {user.userType}
                  </p>
                </div>

                <Link
                  to={getDashboardPath()}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Button
                    variant="primary"
                    size="md"
                    block
                    leftIcon={<Home size={17} />}
                  >
                    {t('nav.dashboard', 'Dashboard')}
                  </Button>
                </Link>

                <Button
                  variant="danger"
                  size="md"
                  block
                  onClick={handleLogout}
                  leftIcon={<LogOut size={17} />}
                >
                  {t('nav.logout', 'Logout')}
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Button variant="secondary" size="md" block>
                    {t('nav.login', 'Sign In')}
                  </Button>
                </Link>

                <Link
                  to="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Button variant="primary" size="md" block>
                    {t('nav.register', 'Sign Up')}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
