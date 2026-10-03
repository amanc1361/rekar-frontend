'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { DocumentPrintSheets, PRINT_SIZES, type PrintCompany, type PrintDoc, type PrintSize } from './DocumentPrintSheets';

const KEY = 'rekar.store.print-size';

/**
 * کنترل چاپ صفحه‌ی مشاهده: انتخاب اندازه + «چاپ» (F1). نسخه‌ی کاغذی جدا ساخته و مستقیم چاپ می‌شود.
 * ?print=1 در آدرس ← چاپ خودکار پس از باز شدن (پیوند چاپ از فهرست‌ها).
 */
export function PrintControl<T>({ company, doc }: { company: PrintCompany | null; doc: PrintDoc<T> }) {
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
  return (
    <>
      <div role="radiogroup" aria-label="اندازه‌ی چاپ" className="inline-flex gap-0.5 rounded-lg bg-[var(--bg-secondary)] p-0.5">
        {PRINT_SIZES.map((s) => (
          <label key={s.key} className={`flex h-7 cursor-pointer items-center rounded-md px-2 text-xs ${size === s.key ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
            <input type="radio" className="sr-only" name="print-size" checked={size === s.key} onChange={() => choose(s.key)} />{s.label}
          </label>
        ))}
      </div>
      <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} onClick={() => print(size)} title="F1">چاپ</Button>
      {job && <DocumentPrintSheets key={job.id} size={job.size} company={company} doc={doc} onDone={() => setJob(null)} />}
    </>
  );
}
