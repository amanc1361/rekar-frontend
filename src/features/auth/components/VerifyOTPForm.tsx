'use client';

import { useActionState, useEffect, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { Button, OTPInput, Alert } from '@/components/ui';
import { useCountdown, formatSeconds } from '../hooks/useCountdown';
import { verifyOTPAction, resendOTPAction, initialFormState } from '../actions';
import { formatPhone, toFa } from '@/lib/utils';

type Props = {
  phone: string;
  /** اعتبار اولیه OTP (ثانیه) — backend در پاسخ register برمی‌گرداند */
  initialExpiresIn?: number;
  /** کجا برگردیم در صورتی که شماره اشتباه است (default: /register) */
  changeNumberHref?: string;
};

const RESEND_COOLDOWN_DEFAULT = 60;
const OTP_TTL_DEFAULT = 120;

export function VerifyOTPForm({
  phone,
  initialExpiresIn = OTP_TTL_DEFAULT,
  changeNumberHref = '/register',
}: Props) {
  const [code, setCode] = useState('');
  const [state, formAction, pending] = useActionState(verifyOTPAction, initialFormState);
  const router = useRouter();

  // شمارش معکوس انقضای کد
  const { secondsLeft: codeSecondsLeft, reset: resetCodeTimer } = useCountdown(initialExpiresIn);

  // شمارش معکوس resend cooldown
  const [resendKey, setResendKey] = useState(0);
  const { secondsLeft: resendSecondsLeft, reset: resetResendTimer } = useCountdown(
    RESEND_COOLDOWN_DEFAULT,
    { resetKey: resendKey }
  );

  const [resending, startResending] = useTransition();
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);

  const codeExpired = codeSecondsLeft <= 0;
  const canResend = resendSecondsLeft <= 0 && !resending;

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
      resetCodeTimer(result.data.expiresIn);
      setResendKey((k) => k + 1);
      resetResendTimer();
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
      <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
        <Phone size={16} className="text-[var(--text-tertiary)]" />
        <span className="text-sm text-[var(--text-secondary)]">کد به شماره</span>
        <span dir="ltr" className="text-sm font-medium text-[var(--text-primary)] ltr-content tabular-nums">
          {formatPhone(phone)}
        </span>
        <span className="text-sm text-[var(--text-secondary)]">ارسال شد</span>
      </div>

      <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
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
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-tertiary)] tabular-nums">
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
              {resending
                ? 'در حال ارسال...'
                : canResend
                ? 'ارسال مجدد کد'
                : `ارسال مجدد (${toFa(resendSecondsLeft)})`}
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
