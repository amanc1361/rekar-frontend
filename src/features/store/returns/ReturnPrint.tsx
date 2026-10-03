'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { ReturnDocument } from './ReturnDocument';
import type { Return, ReturnKind } from './types';
import { RETURN_KIND } from './types';

const PAGE: Record<'a4' | 'a5', string> = {
  a4: '@page { size: A4 portrait; margin: 10mm; @bottom-center { content: none } @bottom-left { content: none } }',
  a5: '@page { size: A5 portrait; margin: 7mm; @bottom-center { content: none } @bottom-left { content: none } }',
};

/** چاپ برگشت (A4 / A5)؛ دکمه‌ی «چاپ» (F1) پنجره‌ی چاپ مرورگر را باز می‌کند */
export function ReturnPrint({ kind, r, companyName, logoUrl, backHref }: { kind: ReturnKind; r: Return; companyName: string; logoUrl: string | null; backHref: string }) {
  const [size, setSize] = useState<'a4' | 'a5'>('a4');
  const [printedAt, setPrintedAt] = useState('');
  useEffect(() => { setPrintedAt(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'short', timeStyle: 'short' }).format(new Date())); }, []);
  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: `@media print { ${PAGE[size]} }` }} />
      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <Link href={backHref} className="flex items-center gap-1 text-sm text-[var(--text-secondary)]"><ArrowRight size={14} /> بازگشت</Link>
        <div className="flex-1" />
        <div role="radiogroup" aria-label="اندازه‌ی چاپ" className="inline-flex gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
          {(['a4', 'a5'] as const).map((s) => (
            <label key={s} className={`flex h-8 cursor-pointer items-center rounded-md px-3 text-sm ${size === s ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
              <input type="radio" className="sr-only" checked={size === s} onChange={() => setSize(s)} />{s.toUpperCase()}
            </label>
          ))}
        </div>
        <Button type="button" variant="primary" iconStart={<Printer size={15} />} onClick={() => window.print()} title="F1">چاپ</Button>
      </div>
      <div className={`print-area mx-auto space-y-3 bg-white p-2 text-black ${size === 'a5' ? 'max-w-[148mm] text-[11px]' : 'max-w-[210mm] text-[12px]'}`}>
        <div className="flex items-center justify-between border-b-2 border-black pb-2">
          <div className="flex items-center gap-3">
            {logoUrl && <img src={logoUrl} alt="" className="h-14 w-14 object-contain" />}
            <div className="text-[15px] font-bold">{companyName}</div>
          </div>
          <div className="text-[16px] font-bold">{RETURN_KIND[kind].title}</div>
          <div className="text-left">شماره: <b>{r.return_number.toLocaleString('fa-IR')}</b></div>
        </div>
        <ReturnDocument kind={kind} r={r} />
        <div className="rounded border border-black p-2"><b>مبلغ نهایی به حروف:</b> {amountToPersianWords(r.final_amount)}</div>
        <div className="grid grid-cols-2 gap-8 pt-6 text-center">
          <div className="border-t border-black pt-1">مهر و امضای فروشنده</div>
          <div className="border-t border-black pt-1">مهر و امضای خریدار</div>
        </div>
        <div className="text-[10px] text-gray-600">تاریخ و ساعت چاپ: {printedAt}</div>
      </div>
    </div>
  );
}
