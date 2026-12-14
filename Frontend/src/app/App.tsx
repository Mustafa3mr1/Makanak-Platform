import React, { useEffect, useRef } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { useAuthStore } from '@/features/auth/store/authStore';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: (failureCount, error: any) => {
        // Do not retry 4xx errors
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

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
      <ToastProvider>
        <ErrorBoundary>
          <RouterProvider router={router} />
        </ErrorBoundary>
      </ToastProvider>
    </QueryClientProvider>
  );
};
