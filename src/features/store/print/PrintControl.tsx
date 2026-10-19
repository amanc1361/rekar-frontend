'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { DocumentPrintSheets, PRINT_SIZES, type PrintCompany, type PrintDoc, type PrintSize } from './DocumentPrintSheets';
import { listTemplatesAction } from '@/features/printtemplates/actions';
import { getFieldValuesAction, listFieldDefsAction } from '@/features/customfields/actions';
import { normalizeConfig } from '@/features/printtemplates/presets';
import type { DocType, PrintTemplate } from '@/features/printtemplates/types';

const KEY = 'rekar.store.print-size';

/**
 * کنترل چاپ صفحه‌ی مشاهده: انتخاب اندازه + «چاپ» (F1). نسخه‌ی کاغذی جدا ساخته و مستقیم چاپ می‌شود.
 * ?print=1 در آدرس ← چاپ خودکار پس از باز شدن (پیوند چاپ از فهرست‌ها).
 */
export function PrintControl<T>({ company, doc: baseDoc, tenantId, docType, docId }: { company: PrintCompany | null; doc: PrintDoc<T>; tenantId?: string; docType?: DocType; docId?: string }) {
  // فیلدهای اختصاصی همین سند (عنوان‌ها از تعریف فیلدها، به ترتیب)
  const [custom, setCustom] = useState<{ k: string; v: string }[]>([]);
  useEffect(() => {
    if (!tenantId || !docType || !docId) return;
    Promise.all([listFieldDefsAction(tenantId, docType), getFieldValuesAction(tenantId, docType, docId)]).then(([d, v]) => {
      if (d.status !== 'success' || v.status !== 'success') return;
      setCustom(d.data.filter((f) => f.is_active && v.data[f.id]).map((f) => ({ k: f.label, v: f.field_type === 'date' ? new Date(v.data[f.id]).toLocaleDateString('fa-IR') : v.data[f.id] })));
    });
  }, [tenantId, docType, docId]);
  const doc = useMemo(() => (custom.length ? { ...baseDoc, custom } : baseDoc), [baseDoc, custom]);
  // قالب‌های چاپ شرکت برای این نوع سند: پیش‌فرض هر اندازه‌ی کاغذ؛ اگر چند قالب، انتخاب کاربر (به خاطر سپرده می‌شود)
  const [templates, setTemplates] = useState<PrintTemplate[]>([]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!tenantId || !docType) return;
    listTemplatesAction(tenantId, docType).then((r) => { if (r.status === 'success') setTemplates(r.data); });
    try { setChosen(JSON.parse(localStorage.getItem(`rekar.print-template.${docType}`) || '{}')); } catch { /* */ }
  }, [tenantId, docType]);
  const params = useSearchParams();
  const [size, setSize] = useState<PrintSize>('a4');
  const [job, setJob] = useState<{ id: number; size: PrintSize } | null>(null);
  useEffect(() => {
    try { const s = localStorage.getItem(KEY) as PrintSize | null; if (s && PRINT_SIZES.some((x) => x.key === s)) setSize(s); } catch { /* */ }
  }, []);
  const print = useCallback((s: PrintSize) => setJob({ id: Date.now(), size: s }), []);
  useEffect(() => {
    if (params.get('print') !== '1') return;
    let s: PrintSize = 'a4';
    try { s = (localStorage.getItem(KEY) as PrintSize) || 'a4'; } catch { /* */ }
    print(s);
  }, [params, print]);
  const choose = (s: PrintSize) => { setSize(s); try { localStorage.setItem(KEY, s); } catch { /* */ } };
  const forSize = useMemo(() => templates.filter((t) => t.paper === size), [templates, size]);
  const current = forSize.find((t) => t.id === chosen[size]) ?? forSize.find((t) => t.is_default) ?? forSize[0];
  const templateFor = (s: PrintSize) => {
    const list = templates.filter((t) => t.paper === s);
    const t = list.find((x) => x.id === chosen[s]) ?? list.find((x) => x.is_default) ?? list[0];
    return t ? normalizeConfig(t.config) : null;
  };
  const pick = (id: string) => {
    const next = { ...chosen, [size]: id };
    setChosen(next);
    try { localStorage.setItem(`rekar.print-template.${docType}`, JSON.stringify(next)); } catch { /* */ }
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
      {forSize.length > 1 && (
        <select aria-label="قالب چاپ" value={current?.id ?? ''} onChange={(e) => pick(e.target.value)}
          className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs">
          {forSize.map((t) => <option key={t.id} value={t.id}>{t.name}{t.is_default ? ' (پیش‌فرض)' : ''}</option>)}
        </select>
      )}
      <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} onClick={() => print(size)} title="F1">چاپ</Button>
      {job && <DocumentPrintSheets key={job.id} size={job.size} company={company} doc={doc} template={templateFor(job.size)} onDone={() => setJob(null)} />}
    </>
  );
}
