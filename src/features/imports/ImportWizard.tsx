'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, SearchCheck, Trash2, Upload } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deleteVoucherBatchAction, importKindsAction, inspectAction, runImportAction, templateAction, voucherBatchesAction } from './actions';
import type { ImportKind, ImportModule, ImportResult, InspectResult, VoucherBatch } from './types';

const fa = (n: number) => n.toLocaleString('fa-IR');
const selectCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

/**
 * ورود از اکسل (مشترک حسابداری، انبار و فروشگاه): نوع ← فایل ← برگه و نگاشت ستون‌ها ←
 * بررسی بدون ثبت (همه‌ی خطاها با ردیف) ← ورود نهایی. ورود نهایی فقط پس از یک
 * بررسی بی‌خطا با همان فایل، برگه، نگاشت و گزینه‌ها فعال است؛ سرور هم دوباره
 * همه چیز را اعتبارسنجی می‌کند و در صورت هر خطا هیچ چیز ثبت نمی‌شود.
 */
export function ImportWizard({ tenantId, module }: { tenantId: string; module: ImportModule }) {
  const [kinds, setKinds] = useState<ImportKind[]>([]);
  const [kindKey, setKindKey] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [inspect, setInspect] = useState<InspectResult | null>(null);
  const [sheet, setSheet] = useState('');
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [createCategories, setCreateCategories] = useState(true);
  const [createUnits, setCreateUnits] = useState(true);
  const [updateCategories, setUpdateCategories] = useState(false);
  const [status, setStatus] = useState<'draft' | 'temp'>('draft');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [checked, setChecked] = useState(false); // آخرین بررسی بی‌خطا بود و از آن پس چیزی عوض نشده
  const [error, setError] = useState<string | null>(null);
  const [batches, setBatches] = useState<VoucherBatch[]>([]);
  const [pending, start] = useTransition();
  const kind = kinds.find((k) => k.key === kindKey);
  const sh = inspect?.sheets.find((s) => s.name === sheet);

  const loadBatches = () => { if (module === 'accounting') voucherBatchesAction(tenantId).then((r) => r.status === 'success' && setBatches(r.data)); };
  useEffect(() => {
    importKindsAction(tenantId, module).then((r) => {
      if (r.status === 'error') return setError(r.message);
      setKinds(r.data);
      setKindKey(r.data[0]?.key ?? '');
    });
    loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId, module]);

  const reset = (keepFile = false) => {
    setResult(null); setChecked(false); setError(null);
    if (!keepFile) { setFile(null); setInspect(null); setSheet(''); setMapping({}); }
  };
  const form = (dryRun: boolean) => {
    const f = new FormData();
    f.set('file', file!);
    f.set('sheet', sheet);
    f.set('mapping', JSON.stringify(mapping));
    f.set('dry_run', String(dryRun));
    if (kindKey === 'products') { f.set('create_categories', String(createCategories)); f.set('create_units', String(createUnits)); f.set('update_categories', String(updateCategories)); }
    if (kindKey === 'vouchers') f.set('status', status);
    return f;
  };
  const doInspect = (f: File, sheetName = '') => start(async () => {
    reset(true);
    const fd = new FormData();
    fd.set('file', f);
    if (sheetName) fd.set('sheet', sheetName);
    const r = await inspectAction(tenantId, kindKey, fd);
    if (r.status === 'error') return setError(r.message);
    setInspect(r.data); setSheet(r.data.sheet); setMapping(r.data.mapping);
  });
  const doRun = (dryRun: boolean) => start(async () => {
    setError(null);
    if (!dryRun && !await confirmAction(`ورود نهایی «${kind?.title}» از ${fa(sh?.total_rows ?? 0)} ردیف انجام شود؟`)) return;
    const r = await runImportAction(tenantId, kindKey, form(dryRun));
    if (r.status === 'error') { setChecked(false); return setError(r.message); }
    const data = { ...r.data, errors: r.data.errors ?? [] };
    setResult(data);
    setChecked(dryRun && data.errors.length === 0);
    if (!dryRun && data.errors.length === 0) { setChecked(false); loadBatches(); }
  });
  const downloadTemplate = () => start(async () => {
    const r = await templateAction(tenantId, kindKey);
    if (r.status === 'error') return setError(r.message);
    const bytes = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `نمونه-${kind?.title ?? kindKey}.xlsx` });
    a.click();
    URL.revokeObjectURL(url);
  });
  const missing = useMemo(() => (kind?.fields ?? []).filter((f) => f.required && mapping[f.key] === undefined), [kind, mapping]);
  const fieldTitle = (key?: string) => kind?.fields.find((f) => f.key === key)?.title ?? key ?? '';

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap gap-1 rounded-md bg-[var(--bg-secondary)] p-1" role="tablist" aria-label="نوع ورود">
        {kinds.map((k) => (
          <button key={k.key} type="button" role="tab" aria-selected={k.key === kindKey} onClick={() => { setKindKey(k.key); reset(); }}
            className={`h-9 rounded px-4 text-sm ${k.key === kindKey ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>{k.title}</button>
        ))}
      </div>
      {kind && (
        <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
          <p className="text-sm text-[var(--text-secondary)]">{kind.description}</p>
          {kindKey === 'products' && (
            <fieldset className="space-y-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 text-sm">
              <legend className="px-2 font-semibold">تنظیمات ورود کالاها</legend>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={createCategories} disabled={pending} onChange={(e) => { setCreateCategories(e.target.checked); setChecked(false); setResult(null); }} />
                ساخت خودکار گروه و زیرگروه‌های ناموجود
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={createUnits} disabled={pending} onChange={(e) => { setCreateUnits(e.target.checked); setChecked(false); setResult(null); }} />
                ساخت خودکار واحدهای ناموجود
              </label>
              <p className="text-xs text-[var(--text-tertiary)]">ساخت گروه، زیرگروه و واحدهای اصلی و فرعی در ورود نهایی انجام می‌شود؛ بررسی بدون ثبت چیزی ذخیره نمی‌کند. اگر واحد اصلی خالی باشد «عدد» استفاده می‌شود.</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={updateCategories} disabled={pending} onChange={(e) => { setUpdateCategories(e.target.checked); setChecked(false); setResult(null); }} />
                به‌روزرسانی گروه‌بندی کالاهای موجود بر اساس کد کالا
              </label>
              <p className="text-xs text-[var(--text-tertiary)]">گروه‌بندی خالی، گروه قبلی را پاک نمی‌کند. برای اصلاح گروه‌بندی فقط کد کالا، گروه و زیرگروه کافی است؛ سایر مشخصات تغییر نمی‌کنند.</p>
            </fieldset>
          )}
          {kindKey === 'customers' && (
            <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 text-sm">
              <p className="font-semibold">پیش‌نیازهای خودکار ورود طرف حساب‌ها</p>
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">برای هر ردیف، تفصیلی متناسب با نوع طرف حساب ساخته و همان لحظه متصل می‌شود. کد خالی خودکار تولید می‌شود. کشور خالی ایران است؛ کشور، استان و شهر از ستون‌های جداگانه خوانده و ارتباط آن‌ها بررسی می‌شود. آدرس کامل و کد پستی نیز ذخیره می‌شوند. برای بدهکار یا بستانکار، سند مانده قبلی در ابتدای دوره مالی باز ثبت می‌شود.</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" iconStart={<Download size={14} />} disabled={pending} onClick={downloadTemplate}>دریافت فایل نمونه</Button>
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-primary)] px-4 text-sm hover:bg-[var(--bg-secondary)]">
              <Upload size={14} /> {file ? file.name : 'انتخاب فایل اکسل (xlsx)'}
              <input type="file" accept=".xlsx" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0] ?? null; e.target.value = '';
                if (f) { setFile(f); doInspect(f); }
              }} />
            </label>
          </div>
        </section>
      )}
      {error && <Alert variant="danger">{error}</Alert>}

      {inspect && sh && kind && (
        <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
          <div className="flex flex-wrap items-end gap-4">
            {inspect.sheets.length > 1 && (
              <label className="text-sm">برگه
                <select className={`${selectCls} mt-1 w-48`} value={sheet} onChange={(e) => { setSheet(e.target.value); doInspect(file!, e.target.value); }}>
                  {inspect.sheets.map((s) => <option key={s.name} value={s.name}>{s.name} ({fa(s.total_rows)} ردیف)</option>)}
                </select>
              </label>
            )}
            {kindKey === 'vouchers' && (
              <label className="text-sm">وضعیت اسناد
                <select className={`${selectCls} mt-1 w-56`} value={status} onChange={(e) => { setStatus(e.target.value as 'draft' | 'temp'); setChecked(false); }}>
                  <option value="draft">پیش‌نویس (ناتراز مجاز)</option>
                  <option value="temp">موقت (تراز الزامی)</option>
                </select>
              </label>
            )}
            <span className="flex items-center gap-1 text-sm text-[var(--text-secondary)]"><FileSpreadsheet size={14} /> {fa(sh.total_rows)} ردیف داده</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-xs text-[var(--text-secondary)]"><tr><th className="py-1 text-start font-medium">ستون مورد نیاز</th><th className="py-1 text-start font-medium">ستون فایل</th><th className="py-1 text-start font-medium">راهنما</th></tr></thead>
              <tbody>
                {kind.fields.map((f) => (
                  <tr key={f.key} className="border-t border-[var(--border-primary)]">
                    <td className="py-1.5 pe-3">{f.title}{f.required && <span className="text-[var(--danger)]"> *</span>}</td>
                    <td className="py-1.5 pe-3 w-56">
                      <select aria-label={`ستون ${f.title}`} className={selectCls} value={mapping[f.key] ?? ''}
                        onChange={(e) => { const v = e.target.value; setMapping((m) => { const n = { ...m }; if (v === '') delete n[f.key]; else n[f.key] = Number(v); return n; }); setChecked(false); setResult(null); }}>
                        <option value="">— نادیده —</option>
                        {sh.headers.map((h, i) => <option key={i} value={i}>{h || `ستون ${fa(i + 1)}`}</option>)}
                      </select>
                    </td>
                    <td className="py-1.5 text-xs text-[var(--text-tertiary)]">{f.help}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sh.preview.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-[var(--text-secondary)]">پیش‌نمایش {fa(sh.preview.length)} ردیف نخست</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr>{sh.headers.map((h, i) => <th key={i} className="border-b border-[var(--border-primary)] px-2 py-1 text-start">{h}</th>)}</tr></thead>
                  <tbody>{sh.preview.map((r, i) => <tr key={i}>{sh.headers.map((_, j) => <td key={j} className="px-2 py-1">{r[j] ?? ''}</td>)}</tr>)}</tbody>
                </table>
              </div>
            </details>
          )}
          {missing.length > 0 && <Alert variant="warning">ستون‌های الزامی نگاشت نشده‌اند: {missing.map((f) => f.title).join('، ')}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" iconStart={<SearchCheck size={15} />} loading={pending} disabled={missing.length > 0} onClick={() => doRun(true)}>بررسی بدون ثبت</Button>
            <Button type="button" variant="primary" iconStart={<CheckCircle2 size={15} />} loading={pending} disabled={!checked} onClick={() => doRun(false)}
              title={checked ? undefined : 'ابتدا بررسی بدون ثبت را بی‌خطا انجام دهید'}>ورود نهایی</Button>
          </div>
        </section>
      )}

      {result && (
        <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
          {result.errors.length === 0
            ? <Alert variant="success">{result.dry_run
              ? `بررسی بی‌خطا بود: ${fa(result.total_rows)} ردیف. برای ثبت، «ورود نهایی» را بزنید.`
              : `ورود انجام شد: ${fa(result.created)} مورد ساخته${result.updated ? `، ${fa(result.updated)} به‌روز` : ''}${result.skipped ? `، ${fa(result.skipped)} موجود (بدون تغییر)` : ''}.`}</Alert>
            : <Alert variant="danger">{fa(result.errors.length)} خطا پیدا شد؛ هیچ چیز ثبت نشد. فایل را اصلاح و دوباره بارگذاری کنید.</Alert>}
          {kindKey === 'products' && result.errors.length === 0 && (
            <div className="space-y-2 text-sm">
              {result.dry_run && <p>کالای قابل ساخت: {fa(Number(result.info?.valid_products ?? 0))}؛ گروه‌بندی قابل اصلاح: {fa(Number(result.info?.valid_updates ?? 0))}</p>}
              {Array.isArray(result.info?.units_created) && result.info.units_created.length > 0 && (
                <div>
                  <p>{result.dry_run ? 'واحدهای قابل ساخت:' : 'واحدهای ساخته‌شده:'}</p>
                  <ul className="list-disc list-inside">{result.info.units_created.map((name: string) => <li key={name}>{name}</li>)}</ul>
                </div>
              )}
              {Array.isArray(result.info?.categories_created) && result.info.categories_created.length > 0 && (
                <div>
                  <p>{result.dry_run ? 'گروه‌ها و زیرگروه‌های قابل ساخت:' : 'گروه‌ها و زیرگروه‌های ساخته‌شده:'}</p>
                  <ul className="list-disc list-inside">{result.info.categories_created.map((path: string) => <li key={path}>{path}</li>)}</ul>
                </div>
              )}
            </div>
          )}
          {kindKey === 'customers' && result.errors.length === 0 && (
            <p className="text-sm">{result.dry_run
              ? `${fa(Number(result.info?.valid_customers ?? 0))} مشتری و تفصیلی متصل قابل ساخت است.`
              : `${fa(Number(result.info?.accounting_details ?? result.created))} تفصیلی حسابداری ساخته و به مشتریان متصل شد.`}</p>
          )}
          {result.errors.length > 0 && (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-[var(--bg-secondary)] text-xs"><tr><th className="px-2 py-1 text-start">ردیف</th><th className="px-2 py-1 text-start">ستون</th><th className="px-2 py-1 text-start">خطا</th></tr></thead>
                <tbody>{result.errors.map((er, i) => (
                  <tr key={i} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1 tabular-nums">{er.row ? fa(er.row) : '—'}</td>
                    <td className="px-2 py-1">{fieldTitle(er.field) || '—'}</td>
                    <td className="px-2 py-1">{er.message}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {module === 'accounting' && batches.length > 0 && (
        <section className="space-y-2 rounded-xl border border-[var(--border-primary)] p-5">
          <h2 className="font-semibold">دسته‌های ورود اسناد</h2>
          <table className="w-full text-sm">
            <thead className="text-xs text-[var(--text-secondary)]"><tr>{['تاریخ', 'اسناد', 'شماره‌ها', 'پیش‌نویس/موقت/دائم', ''].map((h) => <th key={h} className="py-1 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>{batches.map((b) => (
              <tr key={b.batch_id} className="border-t border-[var(--border-primary)]">
                <td className="py-1.5">{new Date(b.created_at).toLocaleString('fa-IR')}</td>
                <td className="py-1.5">{fa(b.total)}</td>
                <td className="py-1.5">{fa(b.min_document_number)} تا {fa(b.max_document_number)}</td>
                <td className="py-1.5">{fa(b.draft)} / {fa(b.temp)} / {fa(b.final)}</td>
                <td className="py-1.5 text-end">
                  <Button type="button" variant="ghost" size="sm" iconStart={<Trash2 size={13} />} disabled={pending}
                    onClick={async () => {
                      if (!await confirmAction(`اسناد پیش‌نویس و موقت این دسته (${fa(b.total - b.final)} سند) حذف شوند؟ اسناد دائم دست نمی‌خورند.`, { danger: true })) return;
                      start(async () => { const r = await deleteVoucherBatchAction(tenantId, b.batch_id); if (r.status === 'error') setError(r.message); loadBatches(); });
                    }}>حذف دسته</Button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </div>
  );
}
