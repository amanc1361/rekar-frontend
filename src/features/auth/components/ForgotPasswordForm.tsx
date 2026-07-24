'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, FormField, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { forgotPasswordAction, initialFormState } from '../actions';

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialFormState);
  const router = useRouter();

  useEffect(() => {
    if (state.ok && state.data?.phone) {
      const phone = String(state.data.phone);
      router.push(`/reset-password?phone=${encodeURIComponent(phone)}`);
    }
  }, [state, router]);

  return (
    <form action={action} className="space-y-5" noValidate aria-busy={pending}>
      <p className="rounded-lg bg-[var(--bg-secondary)] px-3.5 py-3 text-sm leading-7 text-[var(--text-secondary)]">
        شماره موبایل ثبت‌شده‌ی خود را وارد کنید تا کد بازیابی برایتان ارسال شود.
      </p>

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

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        {pending ? 'در حال ارسال...' : 'ارسال کد بازیابی'}
      </Button>

      <p className="border-t border-[var(--border-primary)] pt-4 text-center text-sm">
        <Link
          href="/login"
          className="route-back-link"
        >
          ← بازگشت به ورود
        </Link>
      </p>
    </form>
  );
}
