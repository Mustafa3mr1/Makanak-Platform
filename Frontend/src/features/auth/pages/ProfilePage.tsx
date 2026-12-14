import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { useToast } from '@/shared/ui/ToastContext';
import { formatApiError } from '@/shared/api/client';
import { useAuthStore } from '../store/authStore';
import { usersApi } from '../api/usersApi';

export const ProfilePage: React.FC = () => {
  const { i18n } = useTranslation();
  const isRTL = i18n.dir() === 'rtl' || i18n.language?.startsWith('ar');
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const { success: showSuccess, error: showError } = useToast();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => usersApi.getMe(),
    initialData: user ?? undefined,
  });

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const isValidEgyptianMobile = (value: string): boolean => {
    const normalized = value.trim().replace(/[\s-]+/g, '');
    return /^(?:(?:\+|00)?20|0)1[0125]\d{8}$/.test(normalized);
  };

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName ?? '');
    setPhoneNumber(profile.phoneNumber ?? '');
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: () =>
      usersApi.updateMe({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim() || null,
      }),
    onSuccess: (updated) => {
      updateUser(updated);
      queryClient.setQueryData(['users', 'me'], updated);
      showSuccess(
        isRTL ? 'تم الحفظ' : 'Profile Updated',
        isRTL ? 'تم تحديث بيانات حسابك بنجاح.' : 'Your profile details have been updated.'
      );
    },
    onError: (err) => {
      showError(
        isRTL ? 'فشل التحديث' : 'Update Failed',
        formatApiError(err, isRTL ? 'تعذر تحديث الملف الشخصي.' : 'Failed to update profile.')
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let hasError = false;

    if (fullName.trim().length < 2) {
      setNameError(isRTL ? 'الاسم الكامل مطلوب (حرفان على الأقل).' : 'Full name must be at least 2 characters.');
      hasError = true;
    } else {
      setNameError(null);
    }

    if (!isValidEgyptianMobile(phoneNumber)) {
      setPhoneError(
        isRTL
          ? 'يرجى إدخال رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015، مثل 01012345678 أو +201012345678).'
          : 'Please enter a valid Egyptian mobile number (e.g., 01012345678 or +201012345678).'
      );
      hasError = true;
    } else {
      setPhoneError(null);
    }

    if (hasError) return;
    updateMutation.mutate();
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">
          {isRTL ? 'الملف الشخصي' : 'My Profile'}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          {isRTL
            ? 'قم بتحديث اسمك ورقم هاتفك المستخدم في التواصل عند إتمام الصفقات.'
            : 'Manage your display name and contact phone number used during deal handoffs.'}
        </p>
      </div>

      <Card className="p-6 border border-line bg-surface space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary font-bold text-lg">
              {(profile?.fullName || profile?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-text-primary">{profile?.fullName || '—'}</p>
              <p className="text-xs text-text-secondary flex items-center gap-1.5">
                <Mail size={13} />
                {profile?.email || '—'}
              </p>
            </div>
          </div>

          {profile?.userType && (
            <Badge variant="sale" className="inline-flex items-center gap-1">
              <ShieldCheck size={13} />
              {profile.userType}
            </Badge>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-text-primary mb-1.5">
              {isRTL ? 'الاسم الكامل' : 'Full Name'}
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User size={16} />}
              placeholder={isRTL ? 'أدخل الاسم الكامل' : 'Enter your full name'}
              error={nameError ?? undefined}
              disabled={isLoading || updateMutation.isPending}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text-primary mb-1.5">
              {isRTL ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp Number'}
            </label>
            <Input
              dir="ltr"
              value={phoneNumber}
              onChange={(e) => {
                setPhoneNumber(e.target.value);
                if (phoneError) setPhoneError(null);
              }}
              leftIcon={<Phone size={16} />}
              placeholder="01012345678 / +201012345678"
              error={phoneError ?? undefined}
              disabled={isLoading || updateMutation.isPending}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" isLoading={updateMutation.isPending}>
              {isRTL ? 'حفظ التغييرات' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
