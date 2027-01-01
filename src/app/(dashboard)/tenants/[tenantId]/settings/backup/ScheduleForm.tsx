'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Button, Alert, Badge } from '@/components/ui';
import { saveScheduleAction } from '@/features/backup/actions';
import type { BackupSchedule } from '@/types/api';

type Props = { tenantId: string; initial: BackupSchedule | null };

export function ScheduleForm({ tenantId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [isActive, setIsActive]           = useState(initial?.is_active ?? false);
  const [frequency, setFrequency]         = useState(initial?.frequency ?? 'weekly');
  const [format, setFormat]               = useState(initial?.format ?? 'json');
  const [retentionCount, setRetentionCount] = useState(initial?.retention_count ?? 5);
  const [emailTo, setEmailTo]             = useState(initial?.email_to ?? '');
  const [runHour, setRunHour]             = useState(initial?.run_hour ?? 3);

  function onSave() {
    setError(null); setSuccess(false);
    startTransition(async () => {
      const r = await saveScheduleAction(tenantId, {
        is_active: isActive, frequency, format,
        retention_count: retentionCount, email_to: emailTo, run_hour: runHour,
      });
      if (r.status === 'error') { setError(r.message); return; }
      setSuccess(true);
      router.refresh();
    });
  }

  const freqLabel: Record<string, string> = { daily: 'روزانه', weekly: 'هفتگی', monthly: 'ماهانه' };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 p-4 bg-[var(--bg-secondary)] rounded-lg">
        <input type="checkbox" id="active-sch" checked={isActive}
          onChange={e => setIsActive(e.target.checked)} className="w-4 h-4 rounded" />
        <label htmlFor="active-sch" className="font-medium cursor-pointer">
          فعال‌سازی پشتیبان‌گیری خودکار
        </label>
        {isActive && (
          <Badge variant="warning" size="sm">تنظیم {freqLabel[frequency]} ذخیره می‌شود، ولی فعلاً اجرا نمی‌شود</Badge>
        )}
      </div>

      {isActive && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">تناوب</label>
            <select value={frequency} onChange={e => setFrequency(e.target.value as 'daily'|'weekly'|'monthly')}
              className="w-full px-3 py-2 rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <option value="daily">روزانه</option>
              <option value="weekly">هفتگی</option>
              <option value="monthly">ماهانه</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">فرمت</label>
            <select value={format} onChange={e => setFormat(e.target.value as 'json'|'sql')}
              className="w-full px-3 py-2 rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <option value="json">JSON (پیشنهادی)</option>
              <option value="sql">SQL</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">
              تعداد نسخه نگهداری (retention)
            </label>
            <input type="number" min={1} max={30} value={retentionCount}
              onChange={e => setRetentionCount(+e.target.value)}
              className="w-full px-3 py-2 rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)]" />
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {retentionCount} پشتیبان آخر نگه داشته می‌شود، بقیه حذف می‌شوند
            </p>
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1">
              ساعت اجرا (UTC، ۰ تا ۲۳)
            </label>
            <input type="number" min={0} max={23} value={runHour}
              onChange={e => setRunHour(+e.target.value)}
              className="w-full px-3 py-2 rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)]" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-[var(--text-muted)] block mb-1">
              ارسال خودکار به ایمیل (اختیاری)
            </label>
            <input type="email" value={emailTo}
              onChange={e => setEmailTo(e.target.value)}
              placeholder="email@example.com" dir="ltr"
              className="w-full px-3 py-2 rounded border border-[var(--border-primary)] bg-[var(--bg-secondary)] focus:outline-none" />
          </div>
        </div>
      )}

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">تنظیمات ذخیره شد.</Alert>}

      {initial?.next_run_at && isActive && (
        <p className="text-xs text-[var(--text-muted)]">
          اجرای بعدی: {new Date(initial.next_run_at).toLocaleString('fa-IR')}
        </p>
      )}

      <div className="flex justify-end">
        <Button onClick={onSave} loading={pending} iconStart={<Save size={14} />}>
          ذخیره تنظیمات
        </Button>
      </div>
    </div>
  );
}
