'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, ChevronDown } from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { createBackupAction } from '@/features/backup/actions';
import type { BackupFormat } from '@/types/api';

type Props = { tenantId: string };

export function CreateBackupButton({ tenantId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [format, setFormat] = useState<BackupFormat>('json');
  const [emailTo, setEmailTo] = useState('');
  const [showOpts, setShowOpts] = useState(false);

  function onCreate() {
    setError(null);
    startTransition(async () => {
      const r = await createBackupAction(tenantId, format, emailTo);
      if (r.status === 'error') { setError(r.message); return; }
      setShowOpts(false);
      router.refresh();
    });
  }

  return (
    <div className="relative">
      <div className="flex gap-0.5">
        <Button onClick={onCreate} loading={pending} iconStart={<Download size={14} />}>
          تهیه پشتیبان
        </Button>
        <Button variant="outline" onClick={() => setShowOpts(v => !v)} disabled={pending}>
          <ChevronDown size={14} />
        </Button>
      </div>

      {showOpts && (
        <div className="absolute left-0 top-10 z-20 w-72 bg-[var(--bg-primary)] border border-[var(--border-primary)] rounded-lg shadow-lg p-4 space-y-3">
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">فرمت</label>
            <select
              value={format}
              onChange={e => setFormat(e.target.value as BackupFormat)}
              className="w-full px-3 py-1.5 text-sm rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)]"
            >
              <option value="json">JSON (پیشنهادی — قابل بازیابی)</option>
              <option value="sql">SQL (دستورات INSERT)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">ارسال به ایمیل (اختیاری)</label>
            <input
              type="email"
              value={emailTo}
              onChange={e => setEmailTo(e.target.value)}
              placeholder="email@example.com"
              dir="ltr"
              className="w-full px-3 py-1.5 text-sm rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)] focus:outline-none"
            />
          </div>
          {error && <Alert variant="danger" className="text-xs">{error}</Alert>}
          <Button onClick={onCreate} loading={pending} className="w-full">شروع پشتیبان‌گیری</Button>
        </div>
      )}
    </div>
  );
}
