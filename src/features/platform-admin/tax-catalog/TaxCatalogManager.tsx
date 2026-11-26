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
  const [mode, setMode] = useState<'supplement' | 'import'>('supplement');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const upload = () => start(async () => {
    if (!file) return;
    setMessage(null);
    const form = new FormData();
    form.set('file', file);
    try {
      const response = await fetch(`/api/platform-admin/tax-catalog/${mode}`, { method: 'POST', body: form });
      const payload: Envelope<CatalogImport> | null = await response.json().catch(() => null);
      if (!payload) throw new Error(`پاسخ سرویس ورود کاتالوگ قابل خواندن نیست (HTTP ${response.status}).`);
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
          <p className="text-xs text-[var(--text-tertiary)]">این داده سراسری و مشترک بین همه شرکت‌هاست. فایل ZIP رسمی را بارگذاری کنید.</p>
        </div>
      </div>
      <div className="grid gap-2 rounded-lg bg-[var(--bg-secondary)] p-3 text-xs sm:grid-cols-3">
        <div>ردیف‌های فعال: <b>{status.current_rows.toLocaleString('fa-IR')}</b></div>
        <div>شناسه‌های یکتا: <b>{status.codes.toLocaleString('fa-IR')}</b></div>
        <div>آخرین فایل: <b>{status.last_import?.source_file || 'هنوز وارد نشده'}</b></div>
      </div>
      {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
      <label className="block text-sm">نوع ورود کاتالوگ
        <select value={mode} disabled={pending} onChange={(event) => setMode(event.target.value === 'import' ? 'import' : 'supplement')} className="ms-2 rounded border p-1">
          <option value="supplement">افزودن یا به‌روزرسانی شناسه‌های داخل فایل</option>
          <option value="import">جایگزینی نسخه کامل کاتالوگ</option>
        </select>
      </label>
      {mode === 'import' && <Alert variant="warning">در نسخه کامل، ردیف‌های غایب در فایل از جست‌وجوی همه شرکت‌ها خارج می‌شوند.</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" disabled={pending} accept=".zip,application/zip" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="max-w-full text-sm" />
        <Button size="sm" variant="secondary" iconStart={<Upload size={14} />} loading={pending} disabled={!file} onClick={upload}>
          ورود کاتالوگ
        </Button>
      </div>
      {pending && <p className="text-xs text-[var(--text-secondary)]">پردازش فایل بزرگ ممکن است چند دقیقه طول بکشد؛ تا نمایش نتیجه این صفحه را نبندید.</p>}
    </section>
  );
}
