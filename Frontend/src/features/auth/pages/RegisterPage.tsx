
import React, { useMemo, useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
  Mail,
  Lock,
  Phone,
  AlertCircle,
  Building2,
  ArrowRight,
  ShieldCheck,
  Home,
  UserPlus,
  CheckCircle2,
  Circle,
} from 'lucide-react';

import { Input } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { useToast } from '@/shared/ui/ToastContext';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/authApi';
import { formatApiError } from '@/shared/api/client';
import { RolePicker } from '../components/RolePicker';

// Mirrors the server rules in
// Backend/Makanak.Infrastructure/DependencyInjection.cs:28-37:
//   RequiredLength = 6, RequireDigit = true, RequireLowercase = true,
//   RequireUppercase = false, RequireNonAlphanumeric = false.
// Keeping the checklist in sync here prevents the UI from rejecting a
// password the API would accept (or vice versa).
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_HAS_LOWERCASE = /[a-z]/;
const PASSWORD_HAS_DIGIT = /\d/;

type RegisterFormData = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber?: string;
  userType: 'Owner' | 'Seeker';
};

export const RegisterPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const { success: showSuccess } = useToast();

  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswordRules, setShowPasswordRules] = useState(false);

  const registerSchema = useMemo(
    () =>
      z
        .object({
          fullName: z.string().min(2, 'Full name must be at least 2 characters'),
          email: z.string().email('Please enter a valid email address'),
          password: z
            .string()
            .min(PASSWORD_MIN_LENGTH, t('auth.passwordRuleLength'))
            .regex(PASSWORD_HAS_LOWERCASE, t('auth.passwordRuleLowercase'))
            .regex(PASSWORD_HAS_DIGIT, t('auth.passwordRuleDigit')),
          confirmPassword: z
            .string()
            .min(1, t('auth.confirmPasswordRequired')),
          phoneNumber: z
            .string()
            .optional()
            .refine(
              (val) => {
                if (!val || !val.trim()) return true;
                const normalized = val.trim().replace(/[\s-]+/g, '');
                return /^(?:(?:\+|00)?20|0)1[0125]\d{8}$/.test(normalized);
              },
              {
                message:
                  i18n.language?.startsWith('ar')
                    ? 'يرجى إدخال رقم موبايل مصري صحيح (مثل 01012345678 أو +201012345678).'
                    : 'Please enter a valid Egyptian mobile number (e.g., 01012345678 or +201012345678).',
              }
            ),
          userType: z.enum(['Owner', 'Seeker']),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: t('auth.passwordMismatch'),
          path: ['confirmPassword'],
        }),
    [t]
  );

  const isRTL =
    i18n.dir() === 'rtl' ||
    i18n.language?.startsWith('ar');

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
      confirmPassword: '',
      phoneNumber: '',
      userType: 'Seeker',
    },
  });

  const passwordValue = useWatch({ control, name: 'password' }) ?? '';

  const passwordRules = [
    {
      key: 'length',
      label: t('auth.passwordRuleLength'),
      met: passwordValue.length >= PASSWORD_MIN_LENGTH,
    },
    {
      key: 'lowercase',
      label: t('auth.passwordRuleLowercase'),
      met: PASSWORD_HAS_LOWERCASE.test(passwordValue),
    },
    {
      key: 'digit',
      label: t('auth.passwordRuleDigit'),
      met: PASSWORD_HAS_DIGIT.test(passwordValue),
    },
  ];

  const shouldShowPasswordRules = showPasswordRules || passwordValue.length > 0;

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

      if (returnUrl && returnUrl.startsWith('/')) {
        navigate(returnUrl, { replace: true });
      } else if (data.userType === 'Owner') {
        navigate('/dashboard/owner', { replace: true });
      } else {
        navigate('/seeker', { replace: true });
      }
    } catch (err: unknown) {
      setApiError(formatApiError(err, 'Registration failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main
      dir={isRTL ? 'rtl' : 'ltr'}
      className="relative min-h-[calc(100vh-80px)] overflow-hidden bg-[#F5F8FC] px-4 py-10 sm:px-6 lg:py-14"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">

        {/* Welcome Section */}
        <section className="hidden lg:block">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#142D4E] shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"
              alt="Beautiful modern home"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D35] via-[#142D4E]/50 to-[#142D4E]/20" />

            <div className="relative flex min-h-[680px] flex-col justify-between p-10 xl:p-12">

              {/* Brand */}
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

              {/* Welcome Content */}
              <div className="max-w-md text-white">

                <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold backdrop-blur-md">
                  <Home size={14} />
                  {isRTL
                    ? 'رحلتك نحو بيتك الجديد تبدأ هنا'
                    : 'Your journey starts here'}
                </span>

                <h2 className="mb-6 text-4xl font-extrabold leading-[1.6] xl:text-5xl">
                  {isRTL ? (
                    <>
                      مكانك الجديد
                      <br />
                      يبدأ بخطوة
                      <br />
                      واحدة.
                    </>
                  ) : (
                    <>
                      Your new home
                      <br />
                      starts with
                      <br />
                      one step.
                    </>
                  )}
                </h2>

                <p className="max-w-sm text-sm leading-8 text-white/75">
                  {isRTL
                    ? 'أنشئ حسابك على مكانك، واكتشف عالمًا من العقارات والفرص، وابحث عن المساحة التي تناسب طموحاتك.'
                    : 'Create your Makanak account, explore a world of properties and opportunities, and discover a space that matches your lifestyle.'}
                </p>

                {/* Benefits */}
                <div className="mt-9 space-y-4 border-t border-white/20 pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                      <ShieldCheck size={18} />
                    </div>
                    <span className="text-sm text-white/90">
                      {isRTL
                        ? 'تجربة سهلة وآمنة لإنشاء حسابك'
                        : 'Simple and secure account creation'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                      <Building2 size={18} />
                    </div>
                    <span className="text-sm text-white/90">
                      {isRTL
                        ? 'فرص عقارية تناسب احتياجاتك'
                        : 'Property opportunities that fit your needs'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-white/60">
                <ShieldCheck size={15} />
                {isRTL
                  ? 'مكانك.. المكان اللي تستحقه'
                  : 'Makanak. The place you deserve.'}
              </div>
            </div>
          </div>
        </section>

        {/* Registration Section */}
        <section className="mx-auto w-full max-w-lg">

          {/* Mobile Brand */}
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#142D4E] text-white shadow-lg shadow-blue-950/20">
              <Building2 size={30} />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#142D4E]">
              Makanak
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {isRTL
                ? 'مكانك الجديد يبدأ من هنا'
                : 'Your new home starts here'}
            </p>
          </div>

          {/* Heading */}
          <div className="mb-7">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <UserPlus size={21} />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#142D4E]">
              {t('auth.registerTitle')}
            </h1>

            <p className="mt-2 text-sm leading-7 text-slate-500">
              {t('auth.registerSubtitle')}
            </p>
          </div>

          {/* Form Card */}
          <Card className="rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_20px_60px_-20px_rgba(20,45,78,0.18)] sm:p-8">

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

              {/* Account Type */}
              <div className="space-y-2">
                <Controller
                  name="userType"
                  control={control}
                  render={({ field }) => (
                    <RolePicker
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>

              {/* Full Name */}
              <Input
                label={t('auth.fullName')}
                placeholder={t('auth.fullNamePlaceholder')}
                autoComplete="name"
                leftIcon={<User className="h-4 w-4 text-slate-400" />}
                error={errors.fullName?.message}
                {...register('fullName')}
              />

              {/* Email */}
              <Input
                label={t('auth.email')}
                type="email"
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="email"
                leftIcon={<Mail className="h-4 w-4 text-slate-400" />}
                error={errors.email?.message}
                {...register('email')}
              />

              {/* Password */}
              <div>
                <Input
                  label={t('auth.password')}
                  placeholder={t('auth.passwordPlaceholder')}
                  isPassword
                  showPasswordLabel={t('auth.showPassword')}
                  hidePasswordLabel={t('auth.hidePassword')}
                  autoComplete="new-password"
                  leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                  error={errors.password?.message}
                  onFocus={() => setShowPasswordRules(true)}
                  {...register('password')}
                />

                {shouldShowPasswordRules && (
                  <ul className="mt-2 space-y-1" aria-live="polite">
                    {passwordRules.map((rule) => (
                      <li
                        key={rule.key}
                        data-rule={rule.key}
                        data-met={String(rule.met)}
                        className="flex items-center gap-1.5 text-xs"
                      >
                        {rule.met ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-3.5 w-3.5 shrink-0 text-slate-300"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={
                            rule.met
                              ? 'font-medium text-emerald-700'
                              : 'text-slate-500'
                          }
                        >
                          {rule.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Confirm Password */}
              <Input
                label={t('auth.confirmPassword')}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                isPassword
                showPasswordLabel={t('auth.showConfirmPassword')}
                hidePasswordLabel={t('auth.hideConfirmPassword')}
                autoComplete="new-password"
                leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />

              {/* Phone */}
              <Input
                label={t('auth.phone')}
                type="tel"
                placeholder={t('auth.phonePlaceholder')}
                autoComplete="tel"
                leftIcon={<Phone className="h-4 w-4 text-slate-400" />}
                error={errors.phoneNumber?.message}
                {...register('phoneNumber')}
              />

              {/* Submit */}
              {apiError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{apiError}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                block
                isLoading={isLoading}
                className="mt-3 !h-12 !rounded-xl !bg-[#2563EB] font-bold shadow-lg shadow-blue-600/20 transition-all hover:!bg-[#1D4ED8] hover:shadow-xl hover:shadow-blue-600/25"
              >
                <span className="flex items-center justify-center gap-2">
                  {t('auth.signUp')}
                  <ArrowRight
                    size={18}
                    className={isRTL ? 'rotate-180' : ''}
                  />
                </span>
              </Button>
            </form>

            {/* Login Link */}
            <div className="mt-7 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                {t('auth.alreadyHaveAccount')}{' '}
                <Link
                  to={
                    returnUrl
                      ? `/login?returnUrl=${encodeURIComponent(returnUrl)}`
                      : '/login'
                  }
                  className="font-bold text-blue-600 transition-colors hover:text-blue-800"
                >
                  {t('auth.signIn')}
                </Link>
              </p>
            </div>
          </Card>
        </section>
      </div>
    </main>
  );
};
