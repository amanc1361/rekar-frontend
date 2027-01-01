'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { adminChangePasswordAction } from '@/features/platform-admin/actions';

export function AdminSettingsClient() {
  const router = useRouter();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (newPw.length < 8) {
      setMsg({ type: 'error', text: 'رمز جدید باید حداقل ۸ کاراکتر باشد' });
      return;
    }
    if (newPw !== confirmPw) {
      setMsg({ type: 'error', text: 'رمز جدید و تکرار آن یکسان نیستند' });
      return;
    }
    startTransition(async () => {
      const r = await adminChangePasswordAction(oldPw, newPw);
      if (r.status === 'error') {
        setMsg({ type: 'error', text: r.message });
      } else {
        // نشست پس از تغییر رمز باطل شده است؛ بازگشت به صفحه‌ی ورود
        router.replace('/platform-admin/login?password_changed=1');
        router.refresh();
        setOldPw(''); setNewPw(''); setConfirmPw('');
      }
    });
  }

  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Lock size={16} className="text-[var(--text-muted)]" />
        <h2 className="font-semibold">تغییر رمز عبور</h2>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField label="رمز عبور فعلی" required>
          <Input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} dir="ltr" required />
        </FormField>
        <FormField label="رمز جدید" required hint="حداقل ۸ کاراکتر">
          <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} dir="ltr" required />
        </FormField>
        <FormField label="تکرار رمز جدید" required>
          <Input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} dir="ltr" required />
        </FormField>
        {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
        <div className="flex justify-end">
          <Button type="submit" loading={pending} iconStart={<Lock size={14} />}>
            تغییر رمز
          </Button>
        </div>
      </form>
    </div>
  );
}
