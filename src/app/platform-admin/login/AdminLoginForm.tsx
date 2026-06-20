'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, ShieldCheck } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { adminLoginAction } from '@/features/platform-admin/actions';

export function AdminLoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const r = await adminLoginAction(username.trim(), password);
      if (r.status === 'error') {
        setError(r.message);
      } else {
        router.replace('/platform-admin/dashboard');
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center justify-center mb-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-primary)]/10">
          <ShieldCheck size={24} className="text-[var(--brand-primary)]" />
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <FormField label="نام کاربری" required>
        <Input value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" autoFocus required />
      </FormField>

      <FormField label="رمز عبور" required>
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" required />
      </FormField>

      <Button type="submit" loading={pending} iconStart={<LogIn size={15} />} className="w-full">
        ورود
      </Button>
    </form>
  );
}
