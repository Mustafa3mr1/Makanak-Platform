import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, AlertCircle, Building2 } from 'lucide-react';
import { Input } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { useToast } from '@/shared/ui/ToastContext';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/authApi';
import { AuthFooter } from '../components/AuthFooter';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const { success: showSuccess } = useToast();

  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const returnUrl = searchParams.get('returnUrl');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setApiError(null);
      const res = await authApi.login({
        email: data.email.trim(),
        password: data.password,
      });

      // Replaces the whole session (token, role and profile) — never merges
      // with a previously signed-in account.
      setAuth(res);
      showSuccess(t('common.success'), 'Welcome back to Makanak!');

      // Post-login redirect logic
      if (returnUrl) {
        navigate(decodeURIComponent(returnUrl), { replace: true });
      } else if (res.user?.userType === 'Admin') {
        navigate('/admin', { replace: true });
      } else if (res.user?.userType === 'Owner') {
        navigate('/dashboard/owner', { replace: true });
      } else {
        navigate('/seeker', { replace: true });
      }
    } catch (err: unknown) {
      const error = err as { detail?: string; message?: string };
      setApiError(error.detail || error.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-soft text-primary shadow-xs">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
            {t('auth.loginTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-xs mx-auto">
            {t('auth.loginSubtitle')}
          </p>
        </div>

        {/* Card Form */}
        <Card className="p-6 sm:p-8 bg-surface border border-line shadow-soft">
          {apiError && (
            <div className="mb-5 p-3.5 rounded-xl bg-error-soft/70 border border-error/20 flex items-start gap-2.5 text-xs text-error-text">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t('auth.email')}
              type="email"
              placeholder={t('auth.emailPlaceholder')}
              autoComplete="email"
              leftIcon={<Mail className="w-4 h-4 text-text-muted" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label={t('auth.password')}
              type="password"
              placeholder={t('auth.passwordPlaceholder')}
              autoComplete="current-password"
              leftIcon={<Lock className="w-4 h-4 text-text-muted" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              isLoading={isLoading}
              className="mt-2 shadow-sm"
            >
              {t('auth.signIn')}
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-text-secondary">
            <span>{t('auth.dontHaveAccount')} </span>
            <Link
              to={returnUrl ? `/register?returnUrl=${encodeURIComponent(returnUrl)}` : '/register'}
              className="font-bold text-primary hover:text-primary-dark transition-colors"
            >
              {t('auth.signUp')}
            </Link>
          </div>
        </Card>

        {/* Language & Info Footer */}
        <AuthFooter />
      </div>
    </div>
  );
};
