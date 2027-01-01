'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  UserPlus, KeyRound, AlertCircle, CheckCircle2, Loader2, ArrowLeft, Phone, Mail,
} from 'lucide-react';
import { acceptInvitationAction, type InvitationInfo } from '@/features/invitations/actions';

type Props = {
  token: string;
  initialInfo: InvitationInfo;
};

export function AcceptInvitationClient({ token, initialInfo }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [fullName, setFullName] = useState(initialInfo.kind === 'valid' ? initialInfo.fullName ?? '' : '');

  // اگر invitation معتبر نیست، صفحه‌ی خطا
  if (initialInfo.kind !== 'valid') {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4 bg-[var(--bg-secondary)]">
        <div className="max-w-md w-full bg-[var(--bg-primary)] rounded-2xl border border-[var(--border-primary)] shadow-lg p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--danger-bg,#fef2f2)] flex items-center justify-center mb-4">
            <AlertCircle size={32} className="text-[var(--danger,#b91c1c)]" />
          </div>
          <h1 className="text-xl font-bold mb-2">دعوت‌نامه نامعتبر</h1>
          <p className="text-sm text-[var(--text-tertiary)] mb-6">
            {initialInfo.kind === 'expired' && 'این دعوت‌نامه منقضی شده است.'}
            {initialInfo.kind === 'used' && 'این دعوت‌نامه قبلاً استفاده شده است. می‌توانید مستقیماً وارد شوید.'}
            {initialInfo.kind === 'revoked' && 'این دعوت‌نامه توسط مدیر لغو شده است.'}
            {initialInfo.kind === 'error' && (initialInfo.message ?? 'دعوت‌نامه یافت نشد.')}
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
          >
            ورود به حساب
            <ArrowLeft size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const { phoneMasked, emailMasked, hasPhone, hasEmail } = initialInfo;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد');
      return;
    }
    if (password !== passwordConfirm) {
      setError('تکرار رمز عبور یکسان نیست');
      return;
    }
    if (!fullName.trim() && !initialInfo.fullName) {
      setError('لطفاً نام کامل خود را وارد کنید');
      return;
    }

    startTransition(async () => {
      const result = await acceptInvitationAction({
        token,
        password,
        full_name: fullName.trim(),
      });
      if (result.status === 'error') {
        setError(result.message);
        return;
      }
      setSuccess(true);
      // 2 ثانیه نمایش پیغام موفقیت سپس redirect
      setTimeout(() => {
        router.replace('/tenants');
      }, 2000);
    });
  };

  if (success) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4 bg-[var(--bg-secondary)]">
        <div className="max-w-md w-full bg-[var(--bg-primary)] rounded-2xl border border-[var(--border-primary)] shadow-lg p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--success-bg,#dcfce7)] flex items-center justify-center mb-4">
            <CheckCircle2 size={32} className="text-[var(--success,#15803d)]" />
          </div>
          <h1 className="text-xl font-bold mb-2">دعوت پذیرفته شد</h1>
          <p className="text-sm text-[var(--text-tertiary)] mb-2">
            در حال انتقال به پیشخوان...
          </p>
          <Loader2 size={20} className="mx-auto animate-spin text-[var(--primary)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-[var(--bg-secondary)]" dir="rtl">
      <div className="max-w-md w-full bg-[var(--bg-primary)] rounded-2xl border border-[var(--border-primary)] shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--primary)]/10 flex items-center justify-center mb-3">
            <UserPlus size={32} className="text-[var(--primary)]" />
          </div>
          <h1 className="text-xl font-bold mb-1">دعوت به ریکار</h1>
          <p className="text-sm text-[var(--text-tertiary)]">
            {initialInfo.existingAccount ? 'برای این شماره یا ایمیل حسابی وجود دارد؛ با رمز همان حساب دعوت را بپذیرید' : 'برای پذیرش دعوت، مشخصات خود را تکمیل کنید'}
          </p>
        </div>

        {/* نمایش اطلاعات از قبل */}
        <div className="bg-[var(--bg-secondary)] rounded-lg p-4 mb-5 space-y-2 text-sm">
          {hasPhone && (
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Phone size={14} className="text-[var(--text-tertiary)]" />
              <span className="text-xs">شماره موبایل:</span>
              <span className="font-mono tabular-nums" dir="ltr">{phoneMasked}</span>
            </div>
          )}
          {hasEmail && (
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Mail size={14} className="text-[var(--text-tertiary)]" />
              <span className="text-xs">ایمیل:</span>
              <span className="font-mono" dir="ltr">{emailMasked}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* نام کامل */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              نام کامل <span className="text-[var(--danger,#b91c1c)]">*</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              maxLength={150}
              className="w-full h-11 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              placeholder="مثلاً: علی رضایی"
            />
          </div>

          {/* رمز عبور */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              {initialInfo.existingAccount ? 'رمز عبور حساب فعلی شما' : 'رمز عبور'} <span className="text-[var(--danger,#b91c1c)]">*</span>
            </label>
            <p className="mb-1.5 text-xs leading-6 text-[var(--text-tertiary)]">
              {initialInfo.existingAccount
                ? 'رمز فعلی همان حساب را وارد کنید؛ رمز تازه‌ای ساخته نمی‌شود.'
                : 'اگر قبلاً با این شماره یا ایمیل حساب ساخته‌اید، رمز فعلی همان حساب را وارد کنید؛ در غیر این صورت رمز تازه‌ای برای حساب جدید انتخاب کنید.'}
            </p>
            <div className="relative">
              <KeyRound
                size={16}
                className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full h-11 ps-10 pe-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                placeholder="حداقل ۸ کاراکتر"
              />
            </div>
          </div>

          {/* تکرار رمز عبور */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              تکرار رمز عبور <span className="text-[var(--danger,#b91c1c)]">*</span>
            </label>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              minLength={8}
              className="w-full h-11 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              placeholder="رمز عبور را دوباره وارد کنید"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--danger-bg,#fef2f2)] text-[var(--danger,#b91c1c)] text-sm">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 transition"
          >
            {pending && <Loader2 size={16} className="animate-spin" />}
            {pending ? 'در حال ثبت...' : 'پذیرش دعوت'}
          </button>
        </form>

        <p className="text-xs text-[var(--text-tertiary)] text-center mt-5">
          با تأیید این فرم، عضو این شرکت می‌شوید. اگر حسابی با این شماره یا ایمیل وجود داشته باشد، فقط با رمز درست همان حساب وارد می‌شوید.
        </p>
      </div>
    </div>
  );
}
