'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Alert, Button, FormField, Input, Textarea } from '@/components/ui';
import { submitContactAction } from '@/features/contact/actions';
import { CONTACT_PAGE_COPY } from '@/constants/app';

export function ContactForm() {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const r = await submitContactAction({
        name,
        email,
        phone,
        subject: company ? `شرکت: ${company}` : undefined,
        message,
      });
      if (r.status === 'error') {
        setResult({ type: 'error', text: r.message });
      } else {
        setResult({ type: 'success', text: r.message });
        setName('');
        setCompany('');
        setPhone('');
        setEmail('');
        setMessage('');
      }
    });
  }

  if (result?.type === 'success') {
    return (
      <div
        className="flex min-h-[28rem] flex-col items-center justify-center gap-4 rounded-2xl bg-[var(--success-bg)]/45 px-5 py-10 text-center"
        role="status"
        aria-live="polite"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--success-bg)] shadow-sm">
          <CheckCircle2 size={28} className="text-[var(--success)]" />
        </div>
        <h3 className="mt-2 text-xl font-bold text-[var(--text-primary)]">
          پیام ارسال شد
        </h3>
        <p className="max-w-sm text-sm leading-7 text-[var(--text-secondary)]">{result.text}</p>
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => setResult(null)}
        >
          ارسال پیام جدید
        </Button>
      </div>
    );
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit} aria-busy={pending}>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          label={CONTACT_PAGE_COPY.fields.name}
          htmlFor="contact_name"
          required
        >
          <Input
            id="contact_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        </FormField>
        <FormField label={CONTACT_PAGE_COPY.fields.company} htmlFor="contact_company">
          <Input
            id="contact_company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            autoComplete="organization"
          />
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={CONTACT_PAGE_COPY.fields.phone} htmlFor="contact_phone">
          <Input
            id="contact_phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
          />
        </FormField>
        <FormField label="ایمیل" htmlFor="contact_email">
          <Input
            id="contact_email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            dir="ltr"
            type="email"
            autoComplete="email"
          />
        </FormField>
      </div>

      <Textarea
        id="contact_message"
        label={CONTACT_PAGE_COPY.fields.message}
        rows={7}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
        className="resize-none"
      />

      <p className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-3 text-xs leading-6 text-[var(--text-tertiary)]">
        لطفاً حداقل یکی از موارد ایمیل یا شماره تماس را وارد کنید.
      </p>

      {result?.type === 'error' && (
        <div aria-live="assertive">
          <Alert variant="danger">{result.text}</Alert>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={pending}
        iconStart={<Send size={15} />}
      >
        {CONTACT_PAGE_COPY.submit}
      </Button>
    </form>
  );
}
