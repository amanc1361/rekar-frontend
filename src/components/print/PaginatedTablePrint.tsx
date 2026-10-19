'use client';

/**
 * PaginatedTablePrint — سازگار‌کننده‌ی گزارش‌های جدولی قدیمی با قالب واحد چاپ (PrintSheet).
 * API قبلی حفظ شده است؛ دکمه‌ی «چاپ» و Ctrl+P در این صفحه‌ها برگه‌ی قالب واحد را چاپ می‌کنند.
 * ردیف‌های ثابت بالا (مثلاً مانده‌ی ابتدای دوره) و سطر جمع به‌صورت ردیف جمع نمایش داده می‌شوند (بدون انتقال خودکار:
 * معنای ستون‌ها — مبلغ یا مانده — اینجا معلوم نیست).
 */

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { PrintSheet, type SheetColumn, type SheetRow } from '@/components/print/sheet/PrintSheet';

export type PrintColumn = {
  header: string;
  /** عرض ستون در چاپ — مثلاً '18mm' یا '1fr' (نسبی) */
  width?: string;
  align?: 'start' | 'center' | 'end';
  /** اعداد را tabular و چپ‌چین می‌کند */
  numeric?: boolean;
};

type Cell = string | number | null | undefined;
export type PrintTableProps = {
  /** سازگاری با فراخوان‌های قبلی */
  printClass: string;
  title: string;
  tenantName?: string;
  /** خطوط توضیحی زیر عنوان: بازه، انبار، کالا */
  meta?: string[];
  columns: PrintColumn[];
  rows: Cell[][];
  /** سطر جمع — در پایان */
  totals?: Cell[];
  /** ردیف‌های ثابت بالای جدول (مثلاً «مانده ابتدای دوره») */
  leadRows?: Cell[][];
  orientation?: 'portrait' | 'landscape';
};

const widthOf = (w?: string) => {
  const m = /^([\d.]+)(mm|fr)?$/.exec(w ?? '');
  return m ? Number(m[1]) * (m[2] === 'fr' ? 18 : 1) : 18;
};
const show = (c: Cell, numeric?: boolean) =>
  c === null || c === undefined || c === '' ? '' : numeric && Number.isFinite(Number(c)) ? Number(c).toLocaleString('fa-IR') : String(c);

export function PaginatedTablePrint({ title, tenantName, meta = [], columns, rows, totals, leadRows = [], orientation = 'portrait' }: PrintTableProps) {
  const [printing, setPrinting] = useState(false);
  // Ctrl+P در این صفحه: چاپ قالب واحد به‌جای چاپ صفحه‌ی وب
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPrinting(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const cols: SheetColumn<Cell[]>[] = columns.map((c, i) => ({
    key: `c${i}`, header: c.header, width: widthOf(c.width),
    align: c.numeric || c.align === 'end' ? 'num' : c.align === 'center' ? 'center' : 'start',
    wrap: !c.numeric,
    render: (r) => show(r[i], c.numeric),
  }));
  const asValues = (r: Cell[]) => Object.fromEntries(columns.map((c, i) => [`c${i}`, show(r[i], c.numeric)]).slice(1));
  const sheetRows: SheetRow<Cell[]>[] = [
    ...leadRows.map((r) => ({ $subtotal: show(r[0]), values: asValues(r) })),
    ...rows,
    ...(totals ? [{ $subtotal: show(totals[0]) || 'جمع', values: asValues(totals) }] : []),
  ];
  return (
    <>
      <div className="flex justify-end print:hidden">
        <Button size="sm" variant="outline" iconStart={<Printer size={14} />} onClick={() => setPrinting(true)}>چاپ</Button>
      </div>
      {printing && (
        <PrintSheet<Cell[]> title={title} orientation={orientation} columns={cols} rows={sheetRows} totalLabel={false} onDone={() => setPrinting(false)}
          company={tenantName ? { name: tenantName } : undefined}
          meta={[meta[0] ?? '', meta[1] ?? '', meta.slice(2).join(' — ')]} />
      )}
    </>
  );
}
