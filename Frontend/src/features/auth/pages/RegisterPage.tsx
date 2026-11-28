import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Mail, Lock, Phone, AlertCircle, Building2 } from 'lucide-react';
import { Input } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { useToast } from '@/shared/ui/ToastContext';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/authApi';
import { RolePicker } from '../components/RolePicker';
import { AuthFooter } from '../components/AuthFooter';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phoneNumber: z.string().optional(),
  userType: z.enum(['Owner', 'Seeker']),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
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
    control,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
      userType: 'Seeker',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true);
      setApiError(null);
      const res = await authApi.register({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
        phoneNumber: data.phoneNumber || null,
        userType: data.userType,
      });

      setAuth(res);
      showSuccess(t('common.success'), 'Account created successfully!');

      if (returnUrl) {
        navigate(decodeURIComponent(returnUrl), { replace: true });
      } else if (data.userType === 'Owner') {
        navigate('/dashboard/owner', { replace: true });
      } else {
        navigate('/seeker', { replace: true });
      }
    } catch (err: unknown) {
      const error = err as { detail?: string; message?: string };
      setApiError(error.detail || error.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-lg space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-soft text-primary shadow-xs">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
            {t('auth.registerTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary max-w-xs mx-auto">
            {t('auth.registerSubtitle')}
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
            {/* Role Picker (Owner vs Seeker) */}
            <Controller
              name="userType"
              control={control}
              render={({ field }) => (
                <RolePicker value={field.value} onChange={field.onChange} />
              )}
            />

            <Input
              label={t('auth.fullName')}
              placeholder={t('auth.fullNamePlaceholder')}
              autoComplete="name"
              leftIcon={<User className="w-4 h-4 text-text-muted" />}
              error={errors.fullName?.message}
              {...register('fullName')}
            />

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
              autoComplete="new-password"
              leftIcon={<Lock className="w-4 h-4 text-text-muted" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label={t('auth.phone')}
              type="tel"
              placeholder={t('auth.phonePlaceholder')}
              autoComplete="tel"
              leftIcon={<Phone className="w-4 h-4 text-text-muted" />}
              error={errors.phoneNumber?.message}
              {...register('phoneNumber')}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              isLoading={isLoading}
              className="mt-2 shadow-sm"
            >
              {t('auth.signUp')}
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-text-secondary">
            <span>{t('auth.alreadyHaveAccount')} </span>
            <Link
              to={returnUrl ? `/login?returnUrl=${encodeURIComponent(returnUrl)}` : '/login'}
              className="font-bold text-primary hover:text-primary-dark transition-colors"
            >
              {t('auth.signIn')}
            </Link>
          </div>
        </Card>

        {/* Language & Info Footer */}
        <AuthFooter />
      </div>
    </div>
  );
};
