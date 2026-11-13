'use client';

import { useState, useTransition } from 'react';
import { Database, Upload } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import type { CatalogImport, CatalogStatus } from '@/features/tax/moadian/types';
import { getTaxCatalogStatusAction } from './actions';

type Envelope<T> = { success: boolean; data: T; error?: { message?: string } };

export function TaxCatalogManager({ initial }: { initial: CatalogStatus }) {
  const [status, setStatus] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const upload = () => start(async () => {
    if (!file) return;
    setMessage(null);
    const form = new FormData();
    form.set('file', file);
    try {
      const response = await fetch('/api/platform-admin/tax-catalog/import', { method: 'POST', body: form });
      const payload = await response.json() as Envelope<CatalogImport>;
      if (!response.ok || !payload.success) throw new Error(payload.error?.message || 'ورود کاتالوگ ناموفق بود');
      const fresh = await getTaxCatalogStatusAction();
      if (fresh.status === 'success') setStatus(fresh.data);
      setFile(null);
      setMessage({ ok: true, text: `${payload.data.row_count.toLocaleString('fa-IR')} ردیف از کاتالوگ رسمی پردازش شد.` });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'ورود کاتالوگ ناموفق بود' });
    }
  });

  return (
    <section className="max-w-3xl space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center gap-2">
        <Database size={18} />
        <div>
          <h2 className="text-sm font-semibold">کاتالوگ رسمی شناسه کالا و خدمت</h2>
          <p className="text-xs text-[var(--text-tertiary)]">این داده سراسری و مشترک بین همه شرکت‌هاست. فقط فایل ZIP رسمی و کامل را بارگذاری کنید؛ سوابق نرخ و اعتبار حذف نمی‌شوند.</p>
        </div>
      </div>
      <div className="grid gap-2 rounded-lg bg-[var(--bg-secondary)] p-3 text-xs sm:grid-cols-3">
        <div>ردیف‌های فعال: <b>{status.current_rows.toLocaleString('fa-IR')}</b></div>
        <div>شناسه‌های یکتا: <b>{status.codes.toLocaleString('fa-IR')}</b></div>
        <div>آخرین فایل: <b>{status.last_import?.source_file || 'هنوز وارد نشده'}</b></div>
      </div>
      {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".zip,application/zip" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="max-w-full text-sm" />
        <Button size="sm" variant="secondary" iconStart={<Upload size={14} />} loading={pending} disabled={!file} onClick={upload}>
          ورود نسخه جدید
        </Button>
      </div>
      {pending && <p className="text-xs text-[var(--text-secondary)]">پردازش فایل بزرگ ممکن است چند دقیقه طول بکشد؛ تا نمایش نتیجه این صفحه را نبندید.</p>}
    </section>
  );
}
