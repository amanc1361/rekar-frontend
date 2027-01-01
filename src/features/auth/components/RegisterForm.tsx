'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Mail } from 'lucide-react';
import { Button, FormField, Input, Alert } from '@/components/ui';
import { PhoneInput } from './PhoneInput';
import { PasswordInput } from './PasswordInput';
import { registerAction, initialFormState } from '../actions';

import { TERMS_SECTIONS, TERMS_VERSION } from '@/constants/terms';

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
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const redirectedRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    try {
      const rawDraft = sessionStorage.getItem(REGISTER_DRAFT_KEY);
      if (!rawDraft) return;
      if (searchParams.get('changePhone') !== '1') {
        // پیش‌نویس قدیمی ممکن است رمز عبور داشته باشد؛ همان لحظه پاکش کن
        const draft = JSON.parse(rawDraft) as Partial<RegisterValues>;
        if (draft.password) {
          sessionStorage.setItem(
            REGISTER_DRAFT_KEY,
            JSON.stringify({ full_name: draft.full_name ?? '', email: draft.email ?? '' }),
          );
        }
        return;
      }

      const draft = JSON.parse(rawDraft) as Partial<RegisterValues>;
      setValues({
        full_name: String(draft.full_name ?? ''),
        phone: '',
        email: String(draft.email ?? ''),
        // رمز عبور هرگز از ذخیره‌ی مرورگر برگردانده نمی‌شود
        password: '',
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
      sessionStorage.setItem(
        REGISTER_DRAFT_KEY,
        // فقط برای «تغییر شماره»؛ رمز عبور در مرورگر ذخیره نمی‌شود
        JSON.stringify({ full_name: values.full_name, email: values.email }),
      );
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

      <section aria-labelledby="terms-heading" className="space-y-3 rounded-xl border border-[var(--border-primary)] p-4">
        <h2 id="terms-heading" className="font-semibold">قرارداد و شرایط استفاده از ریکار</h2>
        <p className="text-sm">لطفاً پیش از ادامه، شرایط را مطالعه کنید. نسخه {TERMS_VERSION}</p>
        <div tabIndex={0} role="region" aria-label="متن قرارداد" className="max-h-64 space-y-4 overflow-y-auto text-sm leading-7">
          {TERMS_SECTIONS.map(([title, body]) => <section key={title}><h3 className="font-semibold">{title}</h3><p>{body}</p></section>)}
        </div>
        <Link href="/terms" target="_blank" className="text-sm underline">مشاهده متن کامل در صفحه جداگانه</Link>
        <label className="flex items-start gap-2 text-sm leading-7">
          <input type="checkbox" name="accepted_terms" value={TERMS_VERSION} checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} required className="mt-2" />
          <span>شرایط استفاده و حریم خصوصی ریکار را مطالعه کردم و می‌پذیرم.</span>
        </label>
        {state.fieldErrors?.accepted_terms && <p role="alert" className="text-sm text-red-600">{state.fieldErrors.accepted_terms}</p>}
      </section>

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <p className="text-sm leading-7 text-[var(--text-secondary)]">
        ثبت‌نام فقط پس از واردکردن کد تأییدی که به همین شماره پیامک می‌شود کامل می‌شود و رمز عبورِ همین فرم برای حساب شما ثبت خواهد شد. اگر برای این شماره قبلاً حساب ساخته‌اید، از صفحه‌ی ورود وارد شوید.
      </p>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} disabled={!acceptedTerms || pending}>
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
