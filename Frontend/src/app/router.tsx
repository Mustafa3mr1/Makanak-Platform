import React from 'react';
import { createBrowserRouter, Link } from 'react-router-dom';
import { PublicLayout, DashboardLayout } from '@/shared/ui/Layout/AppShell';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { GuestRoute } from '@/features/auth/components/GuestRoute';
import { UiKitDemoPage } from '@/features/dev/UiKitDemoPage';
import { ErrorDemoPage } from '@/features/dev/ErrorDemoPage';
import { HomePage } from '@/features/properties/pages/HomePage';
import { PropertiesListPage } from '@/features/properties/pages/PropertiesListPage';
import { PropertyDetailsPage } from '@/features/properties/pages/PropertyDetailsPage';
import { FavoritesPage } from '@/features/properties/pages/FavoritesPage';
import { ComparePropertiesPage } from '@/features/properties/pages/ComparePropertiesPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ProfilePage } from '@/features/auth/pages/ProfilePage';
import { SeekerDashboardPage } from '@/features/offers/pages/SeekerDashboardPage';
import { OfferHistoryPage } from '@/features/offers/pages/OfferHistoryPage';
import { OfferDetailsPage } from '@/features/offers/pages/OfferDetailsPage';
import { OwnerDashboardPage } from '@/features/offers/pages/OwnerDashboardPage';
import { OwnerOffersPage } from '@/features/offers/pages/OwnerOffersPage';
import { OwnerPropertiesPage } from '@/features/properties/pages/OwnerPropertiesPage';
import { PropertyFormPage } from '@/features/properties/pages/PropertyFormPage';
import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminPropertiesPage } from '@/features/admin/pages/AdminPropertiesPage';
import { AdminLogsPage } from '@/features/admin/pages/AdminLogsPage';

const withRole = (allowedRoles: ('Owner' | 'Seeker' | 'Admin')[], element: React.ReactNode) => (
  <ProtectedRoute allowedRoles={allowedRoles}>{element}</ProtectedRoute>
);

// Vite's BASE_URL already ends with a slash ("/" in dev, "/Makanak-Platform/" in
// the GitHub Pages build). React Router expects a basename without trailing slash.
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'properties', element: <PropertiesListPage /> },
      { path: 'properties/:publicId', element: <PropertyDetailsPage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      { path: 'compare', element: <ComparePropertiesPage /> },
      ...(import.meta.env.DEV
        ? [
            { path: '_kit', element: <UiKitDemoPage /> },
            { path: '_kit/error-demo', element: <ErrorDemoPage /> },
          ]
        : []),
      { path: 'login', element: <GuestRoute><LoginPage /></GuestRoute> },
      { path: 'register', element: <GuestRoute><RegisterPage /></GuestRoute> },
    ],
  },
  {
    path: '/',
    element: <DashboardLayout />,
    children: [
      { path: 'dashboard/seeker', element: withRole(['Seeker'], <SeekerDashboardPage />) },
      { path: 'seeker', element: withRole(['Seeker'], <SeekerDashboardPage />) },
      { path: 'seeker/offers', element: withRole(['Seeker'], <OfferHistoryPage />) },
      { path: 'seeker/offers/:publicId', element: withRole(['Seeker'], <OfferDetailsPage />) },
      { path: 'dashboard/seeker/offers/:publicId', element: withRole(['Seeker'], <OfferDetailsPage />) },
      { path: 'owner', element: withRole(['Owner'], <OwnerDashboardPage />) },
      { path: 'dashboard/owner', element: withRole(['Owner'], <OwnerDashboardPage />) },
      { path: 'owner/properties', element: withRole(['Owner'], <OwnerPropertiesPage />) },
      { path: 'owner/properties/new', element: withRole(['Owner'], <PropertyFormPage />) },
      { path: 'owner/properties/:publicId/edit', element: withRole(['Owner'], <PropertyFormPage />) },
      { path: 'owner/offers', element: withRole(['Owner'], <OwnerOffersPage />) },
      { path: 'owner/offers/:publicId', element: withRole(['Owner'], <OfferDetailsPage />) },
      { path: 'properties/new', element: withRole(['Owner'], <PropertyFormPage />) },
      { path: 'admin', element: withRole(['Admin'], <AdminDashboardPage />) },
      { path: 'admin/users', element: withRole(['Admin'], <AdminUsersPage />) },
      { path: 'admin/properties', element: withRole(['Admin'], <AdminPropertiesPage />) },
      { path: 'admin/logs', element: withRole(['Admin'], <AdminLogsPage />) },
      { path: 'admin/offers', element: withRole(['Admin'], <AdminLogsPage />) },
      { path: 'profile', element: withRole(['Owner', 'Seeker', 'Admin'], <ProfilePage />) },
    ],
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-6xl font-black text-slate-300 mb-2">404</h1>
        <p className="text-lg font-bold text-slate-800 mb-4">Page Not Found</p>
        <Link to="/" className="text-sm font-semibold text-primary hover:underline">
          Return to Home
        </Link>
      </div>
    ),
  },
], { basename: routerBasename });
