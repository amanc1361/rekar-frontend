'use client';

import { useActionState, useEffect, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { Button, OTPInput, Alert } from '@/components/ui';
import { useCountdown, formatSeconds } from '../hooks/useCountdown';
import { verifyOTPAction, resendOTPAction, initialFormState } from '../actions';
import { formatPhone } from '@/lib/utils';

type Props = {
  phone: string;
  /** اعتبار اولیه OTP (ثانیه) — backend در پاسخ register برمی‌گرداند */
  initialExpiresIn?: number;
  /** کجا برگردیم در صورتی که شماره اشتباه است (default: /register) */
  changeNumberHref?: string;
};

const OTP_TTL_DEFAULT = 120;

export function VerifyOTPForm({
  phone,
  initialExpiresIn = OTP_TTL_DEFAULT,
  changeNumberHref = '/register',
}: Props) {
  const [code, setCode] = useState('');
  const [state, formAction, pending] = useActionState(verifyOTPAction, initialFormState);

  // شمارش معکوس انقضای کد
  const { secondsLeft: codeSecondsLeft, reset: resetCodeTimer } = useCountdown(initialExpiresIn);

  const [resending, startResending] = useTransition();
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);

  const codeExpired = codeSecondsLeft <= 0;
  const canResend = codeExpired && !resending;

  const handleResend = () => {
    setResendError(null);
    setResendSuccess(false);
    startResending(async () => {
      const result = await resendOTPAction(phone);
      if (result.status === 'error') {
        setResendError(result.message);
        return;
      }
      // موفق — تایمر کد را reset کن
      resetCodeTimer(result.data.expiresIn || OTP_TTL_DEFAULT);
      setResendSuccess(true);
      setCode('');
    });
  };

  // وقتی کد ۶ رقمی پر شد، فرم را خودکار submit کن
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (code.length !== 6) {
      e.preventDefault();
    }
  };

  // پس از error در action، resend success را ریست کنیم
  useEffect(() => {
    if (state.message) setResendSuccess(false);
  }, [state.message]);

  return (
    <div className="space-y-6">
      {/* نمایش شماره */}
      <div
        className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-3"
        aria-label={`کد تایید به شماره ${formatPhone(phone)} ارسال شد`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
          <Phone size={15} />
        </span>
        <span className="text-sm text-[var(--text-secondary)]">کد به شماره</span>
        <span dir="ltr" className="text-sm font-medium text-[var(--text-primary)] ltr-content tabular-nums">
          {formatPhone(phone)}
        </span>
        <span className="text-sm text-[var(--text-secondary)]">ارسال شد</span>
      </div>

      <p className="text-center text-sm leading-7 text-[var(--text-secondary)]">
        با واردکردن کد، مالکیت شماره تأیید و ثبت‌نام با رمز عبوری که در فرم ثبت‌نام انتخاب کرده‌اید کامل می‌شود. اگر این ثبت‌نام را شما شروع نکرده‌اید، کد را وارد نکنید و آن را با کسی به اشتراک نگذارید.
      </p>

      <form
        action={formAction}
        onSubmit={handleSubmit}
        className="space-y-5"
        aria-busy={pending || resending}
      >
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="code" value={code} />

        <div className="space-y-3">
          <OTPInput
            value={code}
            onChange={setCode}
            onComplete={() => {
              // وقتی ۶ رقم تکمیل شد، با useTransition یا event natural فرم submit می‌شود
              // برای trigger خودکار، می‌توانیم به ref فرم رفرنس بدهیم — اما فعلاً
              // کاربر دکمه «تایید» را می‌زند
            }}
            error={!!state.message && !state.ok}
            disabled={pending || codeExpired}
          />

          {/* timer + resend */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-secondary)] px-3 py-2 text-sm">
            <span className="text-[var(--text-tertiary)] tabular-nums" aria-live="polite">
              {codeExpired ? (
                <span className="text-[var(--danger)]">کد منقضی شده — مجدداً درخواست کنید</span>
              ) : (
                <>اعتبار کد: {formatSeconds(codeSecondsLeft)}</>
              )}
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={!canResend}
              className="text-[var(--text-primary)] font-medium hover:underline disabled:text-[var(--text-tertiary)] disabled:no-underline disabled:cursor-not-allowed"
            >
              {resending ? 'در حال ارسال...' : 'ارسال مجدد کد'}
            </button>
          </div>
        </div>

        {state.message && !state.ok && (
          <Alert variant="danger">{state.message}</Alert>
        )}
        {resendError && <Alert variant="danger">{resendError}</Alert>}
        {resendSuccess && <Alert variant="success">کد جدید ارسال شد</Alert>}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={pending}
          disabled={code.length !== 6 || codeExpired}
        >
          {pending ? 'در حال تایید...' : 'تایید'}
        </Button>

        <p className="text-center text-sm">
          <Link
            href={changeNumberHref}
            className="route-back-link"
          >
            ← تغییر شماره
          </Link>
        </p>
      </form>
    </div>
  );
}
