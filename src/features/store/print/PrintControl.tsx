'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { DocumentPrintSheets, PRINT_SIZES, type PrintCompany, type PrintDoc, type PrintSize } from './DocumentPrintSheets';
import { listTemplatesAction } from '@/features/printtemplates/actions';
import { getFieldValuesAction, listFieldDefsAction } from '@/features/customfields/actions';
import { normalizeConfig, taxOfficialConfig } from '@/features/printtemplates/presets';
import type { DocType, PrintTemplate } from '@/features/printtemplates/types';

const KEY = 'rekar.store.print-size';
const TAX_OFFICIAL_ID = '__rekar_tax_official__';
const STANDARD_ID = '__rekar_standard_invoice__';

/**
 * کنترل چاپ صفحه‌ی مشاهده: انتخاب اندازه + «چاپ» (F1). نسخه‌ی کاغذی جدا ساخته و مستقیم چاپ می‌شود.
 * ?print=1 در آدرس ← چاپ خودکار پس از باز شدن (پیوند چاپ از فهرست‌ها).
 */
export function PrintControl<T>({ company, doc: baseDoc, tenantId, docType, docId }: { company: PrintCompany | null; doc: PrintDoc<T>; tenantId?: string; docType?: DocType; docId?: string }) {
  const sourceKey = `${tenantId ?? ''}:${docType ?? ''}:${docId ?? ''}`;
  const [loaded, setLoaded] = useState<{ key: string; templates: PrintTemplate[]; custom: { k: string; v: string }[] } | null>(null);
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const choiceKey = `rekar.print-template.${tenantId}.${docType}`;
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    setLoaded(null);
    setJob(null);
    setChosen({});
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(choiceKey) || '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) setChosen(Object.fromEntries(Object.entries(saved).filter(([k, v]) => PRINT_SIZES.some((s) => s.key === k) && typeof v === 'string')));
    } catch { /* Storage may be unavailable. */ }
    const load = async () => {
      if (!tenantId || !docType) { setLoaded({ key: sourceKey, templates: [], custom: [] }); return; }
      try {
        const [t, d, v] = await Promise.all([
          listTemplatesAction(tenantId, docType),
          docId ? listFieldDefsAction(tenantId, docType) : null,
          docId ? getFieldValuesAction(tenantId, docType, docId) : null,
        ]);
        if (cancelled) return;
        if (t.status === 'error') throw new Error(t.message);
        if (d?.status === 'error') throw new Error(d.message);
        if (v?.status === 'error') throw new Error(v.message);
        const custom = d?.status === 'success' && v?.status === 'success'
          ? d.data.filter((f) => f.is_active && v.data[f.id]).map((f) => ({ k: f.label, v: f.field_type === 'date' ? new Date(v.data[f.id]).toLocaleDateString('fa-IR') : v.data[f.id] })) : [];
        setLoaded({ key: sourceKey, templates: t.data, custom });
      } catch (e) {
        if (!cancelled) setLoadError({ key: sourceKey, message: e instanceof Error ? e.message : 'دریافت تنظیمات چاپ انجام نشد' });
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [tenantId, docType, docId, sourceKey, choiceKey, retry]);
  const ready = loaded?.key === sourceKey;
  const templates = ready ? loaded.templates : [];
  const doc = useMemo(() => ready && loaded.custom.length ? { ...baseDoc, custom: loaded.custom } : baseDoc, [baseDoc, ready, loaded]);
  const params = useSearchParams();
  const [size, setSize] = useState<PrintSize>('a4');
  const [sizeReady, setSizeReady] = useState(false);
  const [job, setJob] = useState<{ id: number; sourceKey: string; size: PrintSize } | null>(null);
  const jobId = useRef(0);
  const autoPrinted = useRef<string | null>(null);
  useEffect(() => {
    try { const s = localStorage.getItem(KEY); if (PRINT_SIZES.some((x) => x.key === s)) setSize(s as PrintSize); } catch { /* */ }
    setSizeReady(true);
  }, []);
  const print = useCallback((s: PrintSize) => {
    if (ready && sizeReady) setJob({ id: ++jobId.current, sourceKey, size: s });
  }, [ready, sizeReady, sourceKey]);
  const auto = params.get('print') === '1';
  useEffect(() => {
    if (!auto) { autoPrinted.current = null; return; }
    if (!ready || !sizeReady || autoPrinted.current === sourceKey) return;
    autoPrinted.current = sourceKey;
    print(size);
  }, [auto, ready, sizeReady, sourceKey, print, size]);
  const choose = (s: PrintSize) => { setSize(s); try { localStorage.setItem(KEY, s); } catch { /* */ } };
  const forSize = useMemo(() => templates.filter((t) => t.paper === size), [templates, size]);
  const showTaxOfficial = size === 'a4' && docType === 'sale';
  const hasStoredTaxOfficial = useMemo(() => forSize.some((t) => normalizeConfig(t.config).theme.variant === 'tax-official'), [forSize]);
  const current = forSize.find((t) => t.id === chosen[size]) ?? forSize.find((t) => t.is_default) ?? forSize[0];
  const templateFor = (s: PrintSize) => {
    if (s === 'a4' && docType === 'sale' && chosen[s] === TAX_OFFICIAL_ID) return taxOfficialConfig();
    const list = templates.filter((t) => t.paper === s);
    const t = list.find((x) => x.id === chosen[s]) ?? list.find((x) => x.is_default) ?? list[0];
    return t ? normalizeConfig(t.config) : null;
  };
  const pick = (id: string) => {
    const next = { ...chosen, [size]: id };
    setChosen(next);
    // قالب رسمی یک انتخاب موردی است؛ پیش‌فرض ذخیره‌شده‌ی چاپ فاکتور را تغییر نمی‌دهد.
    if (id === TAX_OFFICIAL_ID) return;
    try { localStorage.setItem(choiceKey, JSON.stringify(next)); } catch { /* */ }
  };
  return (
    <>
      <div role="radiogroup" aria-label="اندازه‌ی چاپ" className="inline-flex gap-0.5 rounded-lg bg-[var(--bg-secondary)] p-0.5">
        {PRINT_SIZES.map((s) => (
          <label key={s.key} className={`flex h-7 cursor-pointer items-center rounded-md px-2 text-xs ${size === s.key ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
            <input type="radio" className="sr-only" name="print-size" checked={size === s.key} onChange={() => choose(s.key)} />{s.label}
          </label>
        ))}
      </div>
      {(forSize.length > 1 || showTaxOfficial) && (
        <select aria-label="قالب چاپ" value={chosen[size] === TAX_OFFICIAL_ID && showTaxOfficial ? TAX_OFFICIAL_ID : (current?.id ?? STANDARD_ID)} onChange={(e) => pick(e.target.value)}
          className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs">
          {forSize.length === 0 && <option value={STANDARD_ID}>فاکتور (پیش‌فرض)</option>}
          {forSize.map((t) => <option key={t.id} value={t.id}>{t.name}{t.is_default ? ' (پیش‌فرض)' : ''}</option>)}
          {showTaxOfficial && !hasStoredTaxOfficial && <option value={TAX_OFFICIAL_ID}>فاکتور رسمی دارایی</option>}
        </select>
      )}
      <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} onClick={() => print(size)} disabled={!ready || !sizeReady || !!job} title={!ready ? 'در حال دریافت قالب و اطلاعات چاپ' : 'چاپ'}>چاپ</Button>
      {loadError?.key === sourceKey && <Alert variant="danger">دریافت اطلاعات چاپ: {loadError.message} <Button size="sm" variant="ghost" onClick={() => setRetry((n) => n + 1)}>تلاش مجدد</Button></Alert>}
      {job?.sourceKey === sourceKey && <DocumentPrintSheets key={job.id} size={job.size} company={company} doc={doc} template={templateFor(job.size)} onDone={() => setJob(null)} />}
    </>
  );
}
