'use client';

import { useActionState, useState, useTransition, useEffect } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button, FormField, OTPInput, Alert } from '@/components/ui';
import { PasswordInput } from './PasswordInput';
import {
  verifyResetOTPAction, resetPasswordAction, resendOTPAction, initialFormState,
} from '../actions';
import { useCountdown, formatSeconds } from '../hooks/useCountdown';
import { cn, formatPhone, toFa } from '@/lib/utils';

type Props = {
  phone: string;
};

const RESEND_COOLDOWN = 60;
const OTP_TTL = 120;

function ResetProgress({ stage }: { stage: 'otp' | 'newPassword' }) {
  const otpComplete = stage === 'newPassword';

  return (
    <ol
      className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-2"
      aria-label="مراحل بازیابی رمز عبور"
    >
      <li
        className={cn(
          'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
          stage === 'otp'
            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
            : 'text-[var(--success)]'
        )}
        aria-current={stage === 'otp' ? 'step' : undefined}
      >
        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold',
            otpComplete
              ? 'bg-[var(--success-bg)] text-[var(--success)]'
              : 'bg-[var(--color-brand-600)] text-white'
          )}
        >
          {otpComplete ? <Check size={13} /> : '۱'}
        </span>
        تایید کد
      </li>
      <li
        className={cn(
          'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
          stage === 'newPassword'
            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
            : 'text-[var(--text-tertiary)]'
        )}
        aria-current={stage === 'newPassword' ? 'step' : undefined}
      >
        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold',
            stage === 'newPassword'
              ? 'bg-[var(--color-brand-600)] text-white'
              : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
          )}
        >
          ۲
        </span>
        رمز جدید
      </li>
    </ol>
  );
}

export function ResetPasswordForm({ phone }: Props) {
  const [stage, setStage] = useState<'otp' | 'newPassword'>('otp');
  const [resetToken, setResetToken] = useState<string>('');

  const [verifyState, verifyAction, verifyPending] = useActionState(
    verifyResetOTPAction,
    initialFormState
  );

  const [resetState, resetAction, resetPending] = useActionState(
    resetPasswordAction,
    initialFormState
  );

  // OTP code & timers
  const [code, setCode] = useState('');
  const { secondsLeft: codeSecondsLeft, reset: resetCodeTimer } = useCountdown(OTP_TTL);
  const [resendKey, setResendKey] = useState(0);
  const { secondsLeft: resendSecondsLeft, reset: resetResendTimer } = useCountdown(
    RESEND_COOLDOWN,
    { resetKey: resendKey }
  );
  const [resending, startResending] = useTransition();
  const [resendError, setResendError] = useState<string | null>(null);

  // وقتی verify موفق شد، resetToken بگیریم و به stage بعد برویم
  useEffect(() => {
    if (verifyState.ok && verifyState.data?.resetToken) {
      setResetToken(String(verifyState.data.resetToken));
      setStage('newPassword');
    }
  }, [verifyState]);

  const handleResend = () => {
    setResendError(null);
    startResending(async () => {
      const result = await resendOTPAction(phone);
      if (result.status === 'error') {
        setResendError(result.message);
        return;
      }
      resetCodeTimer(result.data.expiresIn);
      setResendKey((k) => k + 1);
      resetResendTimer();
      setCode('');
    });
  };

  if (stage === 'otp') {
    const codeExpired = codeSecondsLeft <= 0;
    const canResend = resendSecondsLeft <= 0 && !resending;

    return (
      <form
        action={verifyAction}
        className="space-y-5"
        noValidate
        aria-busy={verifyPending || resending}
      >
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="code" value={code} />

        <ResetProgress stage={stage} />

        <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-3 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            کد ۶ رقمی ارسال‌شده به شماره
          </p>
          <p dir="ltr" className="text-sm font-medium text-[var(--text-primary)] mt-1 ltr-content tabular-nums">
            {formatPhone(phone)}
          </p>
        </div>

        <OTPInput
          value={code}
          onChange={setCode}
          error={!!verifyState.message && !verifyState.ok}
          disabled={verifyPending || codeExpired}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-secondary)] px-3 py-2 text-sm">
          <span className="text-[var(--text-tertiary)] tabular-nums" aria-live="polite">
            {codeExpired ? (
              <span className="text-[var(--danger)]">کد منقضی شده</span>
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

        {verifyState.message && !verifyState.ok && (
          <Alert variant="danger">{verifyState.message}</Alert>
        )}
        {resendError && <Alert variant="danger">{resendError}</Alert>}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={verifyPending}
          disabled={code.length !== 6 || codeExpired}
        >
          تایید کد
        </Button>

        <p className="text-center text-sm">
          <Link
            href="/forgot-password"
            className="route-back-link"
          >
            ← تغییر شماره
          </Link>
        </p>
      </form>
    );
  }

  // stage === 'newPassword'
  return (
    <form action={resetAction} className="space-y-5" noValidate aria-busy={resetPending}>
      <input type="hidden" name="reset_token" value={resetToken} />

      <ResetProgress stage={stage} />

      <p className="rounded-lg bg-[var(--bg-secondary)] px-3.5 py-3 text-sm text-[var(--text-secondary)]">
        رمز عبور جدید را تنظیم کنید
      </p>

      <FormField
        label="رمز عبور جدید"
        required
        htmlFor="new_password"
        error={resetState.fieldErrors?.new_password}
        hint={!resetState.fieldErrors?.new_password ? 'حداقل ۸ کاراکتر' : undefined}
      >
        <PasswordInput
          id="new_password"
          name="new_password"
          autoComplete="new-password"
          autoFocus
          error={!!resetState.fieldErrors?.new_password}
          required
        />
      </FormField>

      <FormField
        label="تکرار رمز عبور"
        required
        htmlFor="confirm_password"
        error={resetState.fieldErrors?.confirm_password}
      >
        <PasswordInput
          id="confirm_password"
          name="confirm_password"
          autoComplete="new-password"
          error={!!resetState.fieldErrors?.confirm_password}
          required
        />
      </FormField>

      {resetState.message && !resetState.ok && (
        <Alert variant="danger">{resetState.message}</Alert>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={resetPending}>
        تنظیم رمز جدید
      </Button>
    </form>
  );
}
