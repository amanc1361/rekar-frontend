'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Mail } from 'lucide-react';
import { Button, FormField, Input, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { PasswordInput } from './PasswordInput';
import { registerAction, initialFormState } from '../actions';

const REGISTER_DRAFT_KEY = 'rekar:register-draft';

type RegisterValues = {
  full_name: string;
  phone: string;
  email: string;
  password: string;
};

const EMPTY_VALUES: RegisterValues = {
  full_name: '',
  phone: '',
  email: '',
  password: '',
};

function getReturnedValues(data: Record<string, unknown> | undefined): RegisterValues | null {
  const values = data?.values;
  if (!values || typeof values !== 'object') return null;

  const record = values as Record<string, unknown>;
  return {
    full_name: String(record.full_name ?? ''),
    phone: String(record.phone ?? ''),
    email: String(record.email ?? ''),
    password: String(record.password ?? ''),
  };
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialFormState);
  const [values, setValues] = useState<RegisterValues>(EMPTY_VALUES);
  const redirectedRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('changePhone') !== '1') return;

    try {
      const rawDraft = sessionStorage.getItem(REGISTER_DRAFT_KEY);
      if (!rawDraft) return;

      const draft = JSON.parse(rawDraft) as Partial<RegisterValues>;
      setValues({
        full_name: String(draft.full_name ?? ''),
        phone: '',
        email: String(draft.email ?? ''),
        password: String(draft.password ?? ''),
      });
      sessionStorage.removeItem(REGISTER_DRAFT_KEY);
    } catch {
      sessionStorage.removeItem(REGISTER_DRAFT_KEY);
    }
  }, []);

  useEffect(() => {
    const returnedValues = getReturnedValues(state.data);
    if (returnedValues) setValues(returnedValues);
  }, [state.data]);

  // پس از موفقیت register، redirect به verify
  useEffect(() => {
    if (!redirectedRef.current && state.ok && state.data?.phone) {
      redirectedRef.current = true;
      const phone = String(state.data.phone);
      sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(values));
      router.push(`/verify-otp?phone=${encodeURIComponent(phone)}`);
    }
  }, [state, router, values]);

  return (
    <form action={action} className="space-y-5" noValidate aria-busy={pending}>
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
          value={values.full_name}
          onChange={(e) => setValues((current) => ({ ...current, full_name: e.target.value }))}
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
          value={values.phone}
          onChange={(e) => setValues((current) => ({ ...current, phone: e.target.value }))}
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
          value={values.email}
          onChange={(e) => setValues((current) => ({ ...current, email: e.target.value }))}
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
          value={values.password}
          onChange={(e) => setValues((current) => ({ ...current, password: e.target.value }))}
          required
        />
      </FormField>

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        {pending ? 'در حال ثبت‌نام...' : 'ادامه'}
      </Button>

      <p className="border-t border-[var(--border-primary)] pt-4 text-center text-sm text-[var(--text-secondary)]">
        <span>قبلاً ثبت‌نام کرده‌اید؟</span>
        <Link
          href="/login"
          className="ms-1 font-medium text-[var(--text-primary)] hover:underline"
        >
          ورود
        </Link>
      </p>
    </form>
  );
}
