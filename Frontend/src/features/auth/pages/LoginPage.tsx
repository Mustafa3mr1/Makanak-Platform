
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Lock,
  Mail,
  AlertCircle,
  Building2,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  Home,
} from 'lucide-react';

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
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const { success: showSuccess } = useToast();

  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isRTL =
    i18n.dir() === 'rtl' ||
    i18n.language?.startsWith('ar');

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

      setAuth(res);
      showSuccess(t('common.success'), 'Welcome back to Makanak!');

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
      setApiError(
        error.detail ||
        error.message ||
        'Invalid email or password.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main
      dir={isRTL ? 'rtl' : 'ltr'}
      className="relative min-h-[calc(100vh-80px)] overflow-hidden bg-[#F5F8FC] px-4 py-10 sm:px-6 lg:py-16"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">

        {/* Welcome Section */}
        <section className="hidden lg:block">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#142D4E] shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85"
              alt="Modern luxury home"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D35] via-[#142D4E]/50 to-[#142D4E]/20" />

            <div className="relative flex min-h-[620px] flex-col justify-between p-10 xl:p-12">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md">
                  <Building2 size={25} />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-wide">
                    Makanak
                  </h2>
                  <p className="text-xs text-white/70">
                    Find your place. Feel at home.
                  </p>
                </div>
              </div>

              <div className="max-w-md text-white">
                <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold backdrop-blur-md">
                  <Home size={14} />
                  {isRTL ? 'بيتك الجديد يبدأ من هنا' : 'Your next chapter starts here'}
                </span>

                <h2 className="mb-5 text-4xl font-extrabold leading-[1.6] xl:text-5xl">
                  {isRTL ? (
                    <>
                      اعثر على المكان
                      <br />
                      الذي تحلم به
                      <br />
                      واجعله بيتك.
                    </>
                  ) : (
                    <>
                      Find a place
                      <br />
                      you'll love
                      <br />
                      to call home.
                    </>
                  )}
                </h2>

                <p className="max-w-sm text-sm leading-7 text-white/75">
                  {isRTL
                    ? 'اكتشف العقارات، وتواصل مع الملاك، واعثر على المساحة المثالية لتبدأ فصلًا جديدًا من حياتك مع مكانك.'
                    : 'Discover properties, connect with owners, and find the perfect space for your next chapter with Makanak.'}
                </p>

                <p className="max-w-sm text-sm leading-7 text-white/75">
                  Discover properties, connect with owners, and find the
                  perfect space for your next chapter with Makanak.
                </p>

                <div className="mt-9 flex items-center gap-4 border-t border-white/20 pt-6">
                  <div className="flex -space-x-2 rtl:space-x-reverse">
                    <img
                      src="https://i.pravatar.cc/100?img=12"
                      alt=""
                      className="h-9 w-9 rounded-full border-2 border-[#142D4E]"
                    />
                    <img
                      src="https://i.pravatar.cc/100?img=32"
                      alt=""
                      className="h-9 w-9 rounded-full border-2 border-[#142D4E]"
                    />
                    <img
                      src="https://i.pravatar.cc/100?img=47"
                      alt=""
                      className="h-9 w-9 rounded-full border-2 border-[#142D4E]"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Welcome to Makanak</p>
                    <p className="text-xs text-white/60">
                      Your trusted property platform
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-white/60">
                <ShieldCheck size={15} />
                A better way to find your place.
              </div>
            </div>
          </div>
        </section>

        {/* Login Section */}
        <section className="mx-auto w-full max-w-md">
          {/* Mobile Brand */}
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#142D4E] text-white shadow-lg shadow-blue-950/20">
              <Building2 size={30} />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#142D4E]">
              Makanak
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Find your place. Feel at home.
            </p>
          </div>

          <div className="mb-7">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <KeyRound size={21} />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#142D4E]">
              {t('auth.loginTitle')}
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {t('auth.loginSubtitle')}
            </p>
          </div>

          <Card className="rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_20px_60px_-20px_rgba(20,45,78,0.18)] sm:p-8">
            {apiError && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <Input
                  label={t('auth.email')}
                  type="email"
                  placeholder={t('auth.emailPlaceholder')}
                  autoComplete="email"
                  leftIcon={<Mail className="h-4 w-4 text-slate-400" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>

              <div>
                <Input
                  label={t('auth.password')}
                  isPassword
                  showPasswordLabel={t('auth.showPassword')}
                  hidePasswordLabel={t('auth.hidePassword')}
                  autoComplete="current-password"
                  leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                  error={errors.password?.message}
                  {...register('password')}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                block
                isLoading={isLoading}
                className="mt-3 !h-12 !rounded-xl !bg-[#2563EB] font-bold shadow-lg shadow-blue-600/20 transition-all hover:!bg-[#1D4ED8] hover:shadow-xl hover:shadow-blue-600/25"
              >
                <span className="flex items-center justify-center gap-2">
                  {t('auth.signIn')}
                  <ArrowRight
                    size={18}
                    className={isRTL ? 'rotate-180' : ''}
                  />
                </span>
              </Button>
            </form>

            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-100" />
              <span className="text-xs text-slate-400">
                Makanak
              </span>
              <div className="h-px flex-1 bg-slate-100" />
            </div>

            <p className="text-center text-sm text-slate-500">
              {t('auth.dontHaveAccount')}{' '}
              <Link
                to={
                  returnUrl
                    ? `/register?returnUrl=${encodeURIComponent(returnUrl)}`
                    : '/register'
                }
                className="font-bold text-blue-600 transition-colors hover:text-blue-800"
              >
                {t('auth.signUp')}
              </Link>
            </p>
          </Card>

          <div className="mt-6">
            <AuthFooter />
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Makanak. All rights reserved.
          </p>
        </section>
      </div>
    </main>
  );
};
