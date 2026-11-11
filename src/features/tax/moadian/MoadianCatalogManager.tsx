'use client';

import { useState, useTransition } from 'react';
import { Database, Upload } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { catalogStatusAction, importOfficialCatalogAction } from './actions';
import type { CatalogStatus } from './types';

export function MoadianCatalogManager({ tenantId, initial }: { tenantId: string; initial: CatalogStatus }) {
  const [status, setStatus] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const upload = () => start(async () => {
    if (!file) return;
    setMessage(null);
    const form = new FormData();
    form.set('file', file);
    const result = await importOfficialCatalogAction(tenantId, form);
    if (result.status === 'error') {
      setMessage({ ok: false, text: result.message });
      return;
    }
    const fresh = await catalogStatusAction(tenantId);
    if (fresh.status === 'success') setStatus(fresh.data);
    setFile(null);
    setMessage({ ok: true, text: `${result.data.row_count.toLocaleString('fa-IR')} ردیف از کاتالوگ رسمی پردازش شد.` });
  });

  return (
    <section className="max-w-3xl space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
      <div className="flex items-center gap-2">
        <Database size={18} />
        <div>
          <h2 className="text-sm font-semibold">کاتالوگ رسمی شناسه کالا و خدمت</h2>
          <p className="text-xs text-[var(--text-tertiary)]">فایل ZIP کامل سامانه شناسه کالا به‌صورت نسخه‌دار وارد می‌شود؛ سوابق نرخ و اعتبار حذف نمی‌شوند.</p>
        </div>
      </div>
      <div className="grid gap-2 text-xs sm:grid-cols-3">
        <div>شناسه‌های موجود: <b>{status.codes.toLocaleString('fa-IR')}</b></div>
        <div>ردیف‌های تاریخی: <b>{status.current_rows.toLocaleString('fa-IR')}</b></div>
        <div>آخرین نسخه: <b>{status.last_import?.source_timestamp ? new Date(status.last_import.source_timestamp).toLocaleString('fa-IR') : 'وارد نشده'}</b></div>
      </div>
      {status.last_import && <div className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs">
        فایل: <span dir="ltr">{status.last_import.source_file}</span> — وضعیت: {status.last_import.status}
      </div>}
      {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label="فایل ZIP کاتالوگ رسمی" type="file" accept=".zip,application/zip" disabled={pending}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="max-w-full text-xs" />
        <Button type="button" size="sm" variant="secondary" iconStart={<Upload size={14} />} loading={pending} disabled={!file} onClick={upload}>
          ورود نسخه جدید
        </Button>
      </div>
      {pending && <p className="text-xs text-[var(--text-secondary)]">فایل بزرگ است؛ پردازش جریانی و ساخت فهرست جست‌وجو ممکن است چند دقیقه طول بکشد.</p>}
    </section>
  );
}
