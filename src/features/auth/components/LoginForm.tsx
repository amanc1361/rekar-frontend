'use client';

import { useActionState, useEffect } from 'react';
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

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        {pending ? 'در حال ورود...' : 'ورود'}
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
