'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, X, Phone, Mail, CheckCircle2, Send } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { inviteMemberAction } from '@/features/tenant/actions';

type Props = {
  tenantId: string;
  open: boolean;
  onClose: () => void;
};

type Method = 'phone' | 'email';

export function InviteMemberDialog({ tenantId, open, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [method, setMethod] = useState<Method>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ kind: 'added' | 'invited'; message: string } | null>(null);

  if (!open) return null;

  const reset = () => {
    setPhone(''); setEmail(''); setFullName('');
    setError(null); setResult(null);
  };
  const handleClose = () => { reset(); onClose(); };
  const handleDone = () => { reset(); router.refresh(); onClose(); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setResult(null);

    const input: { phone?: string; email?: string; full_name?: string; channel?: 'sms' | 'email' } = {
      full_name: fullName.trim() || undefined,
      channel: method === 'phone' ? 'sms' : 'email',
    };
    if (method === 'phone') {
      if (!phone.trim()) { setError('شماره موبایل الزامی است'); return; }
      input.phone = phone.trim();
    } else {
      if (!email.trim()) { setError('ایمیل الزامی است'); return; }
      input.email = email.trim();
    }

    startTransition(async () => {
      const res = await inviteMemberAction(tenantId, input);
      if (res.status === 'error') {
        setError(res.message ?? 'خطا در ارسال دعوت');
        return;
      }
      const kind = (res.data as { kind?: string })?.kind === 'invited' ? 'invited' : 'added';
      const message = (res.data as { message?: string })?.message ?? (kind === 'added'
        ? 'کاربر با موفقیت به شرکت اضافه شد'
        : 'دعوت‌نامه ارسال شد');
      setResult({ kind, message });
    });
  };

  if (result) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in" onClick={handleDone}>
        <Card className="w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
          <CardContent className="p-6 text-center">
            <div className={cn(
              'w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4',
              result.kind === 'added'
                ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                : 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
            )}>
              {result.kind === 'added' ? <CheckCircle2 size={32} /> : <Send size={28} />}
            </div>
            <h3 className="text-lg font-bold mb-2">
              {result.kind === 'added' ? 'عضو اضافه شد' : 'دعوت‌نامه ارسال شد'}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mb-1">{result.message}</p>
            {result.kind === 'invited' && (
              <p className="text-xs text-[var(--text-tertiary)] mb-5">
                لینک دعوت برای ۷ روز معتبر است. کاربر پس از کلیک روی لینک،
                حساب خود را تکمیل می‌کند و خودکار عضو شرکت می‌شود.
              </p>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={reset} className="flex-1">دعوت دیگر</Button>
              <Button variant="primary" onClick={handleDone} className="flex-1">بستن</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in" onClick={handleClose}>
      <Card className="w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-5 border-b border-[var(--border-primary)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center text-white">
                <UserPlus size={16} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">دعوت عضو جدید</h2>
                <p className="text-xs text-[var(--text-tertiary)]">با شماره موبایل یا ایمیل</p>
              </div>
            </div>
            <button type="button" onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] transition-colors" aria-label="بستن">
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMethod('phone')}
                className={cn(
                  'relative flex items-center justify-center gap-2 h-10 rounded-md border-2 px-3 transition-all text-sm',
                  method === 'phone'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}>
                {method === 'phone' && <CheckCircle2 size={14} className="absolute end-2.5 text-[var(--color-brand-500)]" aria-hidden="true" />}
                <Phone size={14} />با موبایل
              </button>
              <button type="button" onClick={() => setMethod('email')}
                className={cn(
                  'relative flex items-center justify-center gap-2 h-10 rounded-md border-2 px-3 transition-all text-sm',
                  method === 'email'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}>
                {method === 'email' && <CheckCircle2 size={14} className="absolute end-2.5 text-[var(--color-brand-500)]" aria-hidden="true" />}
                <Mail size={14} />با ایمیل
              </button>
            </div>

            <FormField label="نام و نام خانوادگی (اختیاری)" htmlFor="i_name">
              <Input id="i_name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثلاً: علی رضایی" maxLength={150} />
              <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                اگر کاربر در سامانه نیست، این نام در فرم ثبت‌نام پیش‌نمایش می‌شود.
              </p>
            </FormField>

            {method === 'phone' ? (
              <FormField label="شماره موبایل" required htmlFor="i_phone">
                <Input id="i_phone" type="tel" inputMode="numeric" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" autoFocus />
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  اگر کاربر در سامانه موجود باشد، فوراً اضافه می‌شود.
                  در غیر این صورت، لینک دعوت برای او پیامک می‌شود.
                </p>
              </FormField>
            ) : (
              <FormField label="ایمیل" required htmlFor="i_email">
                <Input id="i_email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" autoFocus />
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  اگر کاربر در سامانه موجود باشد، فوراً اضافه می‌شود.
                  در غیر این صورت، لینک دعوت به این ایمیل ارسال می‌شود.
                </p>
              </FormField>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={handleClose} disabled={pending}>انصراف</Button>
              <Button type="submit" variant="primary" iconStart={<UserPlus size={14} />} loading={pending}>ارسال دعوت</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
