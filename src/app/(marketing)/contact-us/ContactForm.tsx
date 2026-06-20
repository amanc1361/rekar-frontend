'use client';

import { useState, useTransition } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui';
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
        setName(''); setCompany(''); setPhone(''); setEmail(''); setMessage('');
      }
    });
  }

  const inputCls =
    'w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm outline-none transition-colors focus:border-[var(--color-brand-500)]';

  if (result?.type === 'success') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-success)]/10">
          <CheckCircle2 size={28} className="text-[var(--brand-success)]" />
        </div>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">پیام ارسال شد!</h3>
        <p className="text-sm text-[var(--text-secondary)] max-w-sm">{result.text}</p>
        <Button variant="outline" onClick={() => setResult(null)}>
          ارسال پیام جدید
        </Button>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium text-[var(--text-primary)]">
          <span>{CONTACT_PAGE_COPY.fields.name} *</span>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="space-y-2 text-sm font-medium text-[var(--text-primary)]">
          <span>{CONTACT_PAGE_COPY.fields.company}</span>
          <input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium text-[var(--text-primary)]">
          <span>{CONTACT_PAGE_COPY.fields.phone}</span>
          <input
            className={inputCls}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            inputMode="tel"
          />
        </label>
        <label className="space-y-2 text-sm font-medium text-[var(--text-primary)]">
          <span>ایمیل</span>
          <input
            className={inputCls}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            dir="ltr"
            type="email"
          />
        </label>
      </div>
      <label className="space-y-2 text-sm font-medium text-[var(--text-primary)] block">
        <span>{CONTACT_PAGE_COPY.fields.message} *</span>
        <textarea
          rows={5}
          className={`${inputCls} resize-none`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
      </label>

      <p className="text-xs text-[var(--text-tertiary)]">
        لطفاً حداقل یکی از موارد ایمیل یا شماره تماس را وارد کنید.
      </p>

      {result?.type === 'error' && (
        <div className="rounded-md border border-[var(--brand-danger)]/30 bg-[var(--brand-danger)]/10 px-3 py-2 text-sm text-[var(--brand-danger)]">
          {result.text}
        </div>
      )}

      <Button type="submit" loading={pending} iconStart={<Send size={15} />} className="w-full">
        {CONTACT_PAGE_COPY.submit}
      </Button>
    </form>
  );
}
