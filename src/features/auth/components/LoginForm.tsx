'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, FormField, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { PasswordInput } from './PasswordInput';
import { loginAction, initialFormState } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialFormState);
  const router = useRouter();

  useEffect(() => {
    if (state.data?.redirectTo) {
      router.push(String(state.data.redirectTo));
    }
  }, [state, router]);

  return (
    <form action={action} className="space-y-5" noValidate aria-busy={pending}>
      <FormField
        label="شماره موبایل"
        required
        htmlFor="phone"
        error={state.fieldErrors?.phone}
      >
        <PhoneInput
          id="phone"
          name="phone"
          autoFocus
          error={!!state.fieldErrors?.phone}
          required
        />
      </FormField>

      <FormField
        label="رمز عبور"
        required
        htmlFor="password"
        error={state.fieldErrors?.password}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          error={!!state.fieldErrors?.password}
          required
        />
      </FormField>

      <div className="-mt-1 flex items-center justify-end">
        <Link
          href="/forgot-password"
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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

      <p className="border-t border-[var(--border-primary)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        <span>حساب ندارید؟</span>
        <Link
          href="/register"
          className="ms-1 font-medium text-[var(--text-primary)] hover:underline"
        >
          ثبت‌نام کنید
        </Link>
      </p>
    </form>
  );
}
