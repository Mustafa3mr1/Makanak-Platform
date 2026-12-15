import React, { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { CompareBar } from '@/features/properties/components/CompareBar';

function useScrollToTop(containerRef?: React.RefObject<HTMLElement>) {
  const { pathname } = useLocation();

  useEffect(() => {
    try {
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      }
    } catch {
      window.scrollTo(0, 0);
    }

    const el = containerRef?.current;
    if (el) {
      el.scrollTop = 0;
    }
  }, [pathname, containerRef]);
}

const AppFooter: React.FC = () => {
  const { t } = useTranslation();
  return (
    <footer className="bg-white border-t border-slate-100 py-5 text-center text-xs text-slate-400">
      <div className="max-w-7xl mx-auto px-4">
        <p>{t('common.copyright', { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
};

export const PublicLayout: React.FC = () => {
  useScrollToTop();

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans text-slate-800">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <AppFooter />
      <CompareBar />
    </div>
  );
};

export const DashboardLayout: React.FC = () => {
  const mainRef = useRef<HTMLElement>(null);
  useScrollToTop(mainRef);

  return (
    <div className="min-h-screen flex bg-background font-sans text-slate-800">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main ref={mainRef} className="flex-1 p-6 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
        <AppFooter />
      </div>
      <CompareBar />
    </div>
  );
};
