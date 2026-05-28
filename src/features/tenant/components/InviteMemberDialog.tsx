'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, X, Phone, Mail } from 'lucide-react';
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
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setSuccess(null);

    const input = method === 'phone' ? { phone } : { email };
    if (method === 'phone' && !phone.trim()) { setError('شماره موبایل الزامی است'); return; }
    if (method === 'email' && !email.trim()) { setError('ایمیل الزامی است'); return; }

    startTransition(async () => {
      const result = await inviteMemberAction(tenantId, input);
      if (result.status === 'success') {
        setSuccess('دعوت با موفقیت ارسال شد');
        setTimeout(() => {
          router.refresh();
          onClose();
        }, 1200);
      } else {
        setError(result.message ?? 'خطا در ارسال دعوت');
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-md shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <CardContent className="p-0">
          {/* Header */}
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
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] transition-colors"
              aria-label="بستن"
            >
              <X size={16} />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}
            {success && <Alert variant="success">{success}</Alert>}

            {/* Method toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod('phone')}
                className={cn(
                  'flex items-center justify-center gap-2 h-10 rounded-md border-2 transition-all text-sm',
                  method === 'phone'
                    ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)] font-medium'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}
              >
                <Phone size={14} />
                با موبایل
              </button>
              <button
                type="button"
                onClick={() => setMethod('email')}
                className={cn(
                  'flex items-center justify-center gap-2 h-10 rounded-md border-2 transition-all text-sm',
                  method === 'email'
                    ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)] font-medium'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}
              >
                <Mail size={14} />
                با ایمیل
              </button>
            </div>

            {method === 'phone' ? (
              <FormField label="شماره موبایل" required htmlFor="i_phone">
                <Input
                  id="i_phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  autoFocus
                />
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  کاربر باید قبلاً با این شماره در سامانه ثبت‌نام کرده باشد.
                </p>
              </FormField>
            ) : (
              <FormField label="ایمیل" required htmlFor="i_email">
                <Input
                  id="i_email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  autoFocus
                />
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  کاربر باید قبلاً با این ایمیل در سامانه ثبت‌نام کرده باشد.
                </p>
              </FormField>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
                انصراف
              </Button>
              <Button type="submit" variant="primary" iconStart={<UserPlus size={14} />} loading={pending}>
                ارسال دعوت
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
