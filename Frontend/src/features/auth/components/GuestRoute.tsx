import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface GuestRouteProps {
  children: React.ReactNode;
}

export const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
  const { isAuthenticated, user } = useAuthStore();
  const [searchParams] = useSearchParams();

  if (isAuthenticated && user) {
    const returnUrl = searchParams.get('returnUrl');
    const defaultRoute =
      user.userType === 'Admin' ? '/admin' : user.userType === 'Owner' ? '/owner' : '/seeker';
    if (returnUrl && returnUrl.startsWith('/')) {
      return <Navigate to={returnUrl} replace />;
    }
    return <Navigate to={defaultRoute} replace />;
  }

  return <>{children}</>;
};
