'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Mail } from 'lucide-react';
import { Button, FormField, Input, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { PasswordInput } from './PasswordInput';
import { registerAction, initialFormState } from '../actions';

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialFormState);
  const router = useRouter();

  // پس از موفقیت register، redirect به verify
  useEffect(() => {
    if (state.ok && state.data?.phone) {
      const phone = String(state.data.phone);
      router.push(`/verify-otp?phone=${encodeURIComponent(phone)}`);
    }
  }, [state, router]);

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormField
        label="نام و نام خانوادگی"
        required
        htmlFor="full_name"
        error={state.fieldErrors?.full_name}
      >
        <Input
          id="full_name"
          name="full_name"
          autoComplete="name"
          iconStart={<User size={16} />}
          error={!!state.fieldErrors?.full_name}
          required
        />
      </FormField>

      <FormField
        label="شماره موبایل"
        required
        htmlFor="phone"
        error={state.fieldErrors?.phone}
      >
        <PhoneInput
          id="phone"
          name="phone"
          error={!!state.fieldErrors?.phone}
          required
        />
      </FormField>

      <FormField
        label="ایمیل"
        htmlFor="email"
        error={state.fieldErrors?.email}
        hint="اختیاری — برای دریافت گزارش‌ها"
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          iconStart={<Mail size={16} />}
          error={!!state.fieldErrors?.email}
        />
      </FormField>

      <FormField
        label="رمز عبور"
        required
        htmlFor="password"
        error={state.fieldErrors?.password}
        hint={!state.fieldErrors?.password ? 'حداقل ۸ کاراکتر' : undefined}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          error={!!state.fieldErrors?.password}
          required
        />
      </FormField>

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        {pending ? 'در حال ثبت‌نام...' : 'ادامه'}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link
          href="/login"
          className="text-[var(--text-primary)] font-medium hover:underline"
        >
          ورود
        </Link>
      </p>
    </form>
  );
}
