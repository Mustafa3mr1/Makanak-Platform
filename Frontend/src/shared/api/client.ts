import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/features/auth/store/authStore';
import { apiBaseUrl } from './env';
import { queryClient } from './queryClient';
import type { ProblemDetails } from './types';

export class ApiError extends Error {
  public status: number;
  public code: string;
  public detail: string;
  public errors?: Record<string, string[]>;
  public isConcurrencyConflict: boolean;

  constructor(status: number, code: string, detail: string, errors?: Record<string, string[]>) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.errors = errors;
    this.isConcurrencyConflict = status === 409 || code === 'concurrency_conflict';
  }
}

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
});

// Request Interceptor: Inject JWT Bearer Token.
// Auth endpoints are excluded so a stale token from a previous session can never
// be attached to a login/register call while switching accounts.
const AUTH_ENDPOINT_PATTERN = /^\/api\/auth\/(login|register)\b/i;

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().token;
    const isAuthEndpoint = AUTH_ENDPOINT_PATTERN.test(config.url ?? '');
    if (token && !isAuthEndpoint && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Parse RFC 7807 ProblemDetails and handle global errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ProblemDetails>) => {
    if (!error.response) {
      // Network or connection dropped
      return Promise.reject(
        new ApiError(0, 'network_error', 'Unable to reach Makanak server. Please check your internet connection.')
      );
    }

    const { status, data } = error.response;

    let code = data?.code || 'error';
    let detail = data?.detail || error.message || 'An unexpected error occurred.';
    const errors = data?.errors;

    // Concurrency conflict mapping
    if (status === 409 || code === 'concurrency_conflict') {
      code = 'concurrency_conflict';
      detail = 'This item was just updated by another user. Please refresh.';
    }

    // Inactive accounts fail JWT validation as 401 on each request. A 403 only
    // clears the session when the API explicitly identifies account suspension.
    const isInvalidSession = status === 401 || (status === 403 && code === 'account_suspended');
    if (isInvalidSession) {
      queryClient.clear();
      useAuthStore.getState().logout();

      if (typeof window !== 'undefined') {
        const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
        const pathname = window.location.pathname;
        const relativePathname =
          basePath && pathname.startsWith(basePath)
            ? pathname.slice(basePath.length) || '/'
            : pathname;
        const appPath = relativePathname + window.location.search;

        if (!appPath.startsWith('/login') && !appPath.startsWith('/register')) {
          window.location.href = `${basePath}/login?sessionExpired=1&returnUrl=${encodeURIComponent(appPath)}`;
        }
      }
    }

    return Promise.reject(new ApiError(status, code, detail, errors));
  }
);

export function formatApiError(err: unknown, fallback: string): string {
  const apiErr = err as {
    detail?: string;
    message?: string;
    errors?: Record<string, string[]>;
  } | null;

  if (apiErr?.errors) {
    const fieldMessages = Object.values(apiErr.errors)
      .flat()
      .map((msg) => msg?.trim())
      .filter((msg): msg is string => Boolean(msg));
    if (fieldMessages.length > 0) {
      return fieldMessages.join(' ');
    }
  }

  return apiErr?.detail || apiErr?.message || fallback;
}
