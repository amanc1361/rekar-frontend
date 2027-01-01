'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, FormField, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { PasswordInput } from './PasswordInput';
import { loginAction, initialFormState } from '../actions';
import styles from '@/components/marketing/PublicExperience.module.css';

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialFormState);
  const router = useRouter();
  // قفل موقت ورود: تا پایان مدت انتظار، ارسال دوباره ممکن نیست
  const lockDeadline = useMemo(() => {
    const retry = Number(state.data?.retryAfterSeconds ?? 0);
    const lockedUntil =
      typeof state.data?.lockedUntil === 'string' ? Date.parse(state.data.lockedUntil) : NaN;
    return Math.max(
      retry > 0 ? Date.now() + retry * 1000 : 0,
      Number.isNaN(lockedUntil) ? 0 : lockedUntil,
    );
  }, [state.data]);
  const [now, setNow] = useState(() => Date.now());
  const lockSeconds = Math.max(0, Math.ceil((lockDeadline - now) / 1000));

  useEffect(() => {
    if (lockDeadline <= Date.now()) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [lockDeadline]);

  useEffect(() => {
    if (state.data?.redirectTo) {
      router.push(String(state.data.redirectTo));
    }
  }, [state, router]);

  return (
    <form action={action} className={styles.loginForm} noValidate aria-busy={pending}>
      <FormField
        label="شماره موبایل"
        required
        htmlFor="phone"
      >
        <PhoneInput
          id="phone"
          name="phone"
          autoFocus
          error={!!state.fieldErrors?.phone}
          aria-describedby={state.fieldErrors?.phone ? 'login-phone-error' : undefined}
          required
        />
        {state.fieldErrors?.phone && <p id="login-phone-error" role="alert" className="text-xs text-[var(--danger)]">{state.fieldErrors.phone}</p>}
      </FormField>

      <FormField
        label="رمز عبور"
        required
        htmlFor="password"
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          error={!!state.fieldErrors?.password}
          toggleTabIndex={0}
          aria-describedby={state.fieldErrors?.password ? 'login-password-error' : undefined}
          required
        />
        {state.fieldErrors?.password && <p id="login-password-error" role="alert" className="text-xs text-[var(--danger)]">{state.fieldErrors.password}</p>}
      </FormField>

      <div className="-mt-1 flex items-center justify-end">
        <Link
          href="/forgot-password"
          className={styles.forgotLink}
        >
          فراموشی رمز عبور
        </Link>
      </div>

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      {lockSeconds > 0 && (
        <p role="status" className="text-center text-sm text-[var(--text-secondary)]">
          ورود موقتاً قفل است؛ {Math.ceil(lockSeconds / 60).toLocaleString('fa-IR')} دقیقه دیگر دوباره تلاش کنید
        </p>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} disabled={pending || lockSeconds > 0}>
        {pending ? 'در حال ورود...' : lockSeconds > 0 ? 'ورود موقتاً قفل است' : 'ورود'}
      </Button>

      <p className={styles.registerPrompt}>
        <span>حساب ندارید؟</span>
        <Link
          href="/register"
          className="hover:underline"
        >
          ثبت‌نام کنید
        </Link>
      </p>
    </form>
  );
}
