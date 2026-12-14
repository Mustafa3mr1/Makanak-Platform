import React from 'react';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { CompareBar } from '@/features/properties/components/CompareBar';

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
  return (
    <div className="min-h-screen flex bg-background font-sans text-slate-800">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
        <AppFooter />
      </div>
      <CompareBar />
    </div>
  );
};
