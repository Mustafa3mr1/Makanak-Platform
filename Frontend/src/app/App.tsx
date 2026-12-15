import React, { useEffect, useRef } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { useAuthStore } from '@/features/auth/store/authStore';
import { SavedPropertyVisibilitySync } from '@/features/properties/components/SavedPropertyVisibilitySync';
import { router } from './router';
import { queryClient } from '@/shared/api/queryClient';

const AuthQueryCacheSync: React.FC = () => {
  const qc = useQueryClient();
  const sessionKey = useAuthStore((s) => `${s.user?.publicId ?? ''}:${s.token ?? ''}`);
  const prevSessionRef = useRef(sessionKey);

  useEffect(() => {
    if (prevSessionRef.current !== sessionKey) {
      prevSessionRef.current = sessionKey;
      qc.clear();
    }
  }, [qc, sessionKey]);

  return null;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthQueryCacheSync />
      <SavedPropertyVisibilitySync />
      <ToastProvider>
        <ErrorBoundary>
          <RouterProvider router={router} />
        </ErrorBoundary>
      </ToastProvider>
    </QueryClientProvider>
  );
};
