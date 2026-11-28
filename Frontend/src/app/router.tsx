import React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout, DashboardLayout } from '@/shared/ui/Layout/AppShell';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { GuestRoute } from '@/features/auth/components/GuestRoute';
import { UiKitDemoPage } from '@/features/dev/UiKitDemoPage';
import { ErrorDemoPage } from '@/features/dev/ErrorDemoPage';
import { HomePage } from '@/features/properties/pages/HomePage';
import { PropertiesListPage } from '@/features/properties/pages/PropertiesListPage';
import { PropertyDetailsPage } from '@/features/properties/pages/PropertyDetailsPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { SeekerDashboardPage } from '@/features/offers/pages/SeekerDashboardPage';
import { OfferHistoryPage } from '@/features/offers/pages/OfferHistoryPage';
import { OfferDetailsPage } from '@/features/offers/pages/OfferDetailsPage';

// Placeholder screen component for subsequent phases
const PlaceholderScreen: React.FC<{ title: string; phase: string }> = ({ title, phase }) => (
  <div className="max-w-4xl mx-auto py-16 px-4 text-center">
    <div className="inline-block p-4 bg-blue-50 text-brand-primary rounded-2xl mb-4 font-bold text-sm">
      Phase {phase} Scope
    </div>
    <h2 className="text-2xl font-extrabold text-slate-900 mb-2">{title}</h2>
    <p className="text-sm text-slate-500 max-w-md mx-auto">
      This page will be implemented in its designated phase per the approved roadmap.
    </p>
  </div>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'properties',
        element: <PropertiesListPage />,
      },
      {
        path: 'properties/:publicId',
        element: <PropertyDetailsPage />,
      },
      {
        path: '_kit',
        element: <UiKitDemoPage />,
      },
      {
        path: '_kit/error-demo',
        element: <ErrorDemoPage />,
      },
      {
        path: 'login',
        element: (
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        ),
      },
      {
        path: 'register',
        element: (
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        ),
      },
    ],
  },
  {
    path: '/',
    element: <DashboardLayout />,
    children: [
      {
        path: 'dashboard/seeker',
        element: (
          <ProtectedRoute allowedRoles={['Seeker']}>
            <SeekerDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'seeker',
        element: (
          <ProtectedRoute allowedRoles={['Seeker']}>
            <SeekerDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'seeker/offers',
        element: (
          <ProtectedRoute allowedRoles={['Seeker']}>
            <OfferHistoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'seeker/offers/:publicId',
        element: (
          <ProtectedRoute allowedRoles={['Seeker']}>
            <OfferDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard/seeker/offers/:publicId',
        element: (
          <ProtectedRoute allowedRoles={['Seeker']}>
            <OfferDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard/owner',
        element: (
          <ProtectedRoute allowedRoles={['Owner']}>
            <PlaceholderScreen title="Owner Dashboard: My Properties & Active Counters" phase="4" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'properties/new',
        element: (
          <ProtectedRoute allowedRoles={['Owner']}>
            <PlaceholderScreen title="Create Property Form" phase="4" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/offers',
        element: (
          <ProtectedRoute allowedRoles={['Admin']}>
            <PlaceholderScreen title="Admin Audit: All Offers" phase="4" />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-6xl font-black text-slate-300 mb-2">404</h1>
        <p className="text-lg font-bold text-slate-800 mb-4">Page Not Found</p>
        <a href="/" className="text-sm font-semibold text-brand-primary hover:underline">
          Return to Home
        </a>
      </div>
    ),
  },
]);
