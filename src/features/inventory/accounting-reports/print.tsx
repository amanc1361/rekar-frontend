'use client';

/** چاپ کارت حسابداری و کاردکس کالا روی قالب واحد (PrintSheet، افقی، سرستون گروه‌بندی‌شده) */

import type { ReactNode } from 'react';
import { PrintSheet, sheetMoney, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import { formatDate } from '@/lib/utils/format';
import type { CardRow, KardexRow } from './types';

const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const fd = (v?: string | null) => (v ? formatDate(v) : '');
const qty = (v: string) => (n(v) ? sheetNum(n(v), 3) : '');
const fi = (v: string, q: string) => (n(q) ? sheetNum(n(v), 2) : '');

export function StockCardPrint({ title, meta, rows, fifo, onDone }: { title: string; meta: ReactNode[]; rows: CardRow[]; fifo: boolean; onDone: () => void }) {
  const fiLabel = fifo ? 'فی متوسط' : 'فی';
  const grp = (g: string, p: 'opening' | 'in' | 'out' | 'ending'): SheetColumn<CardRow>[] => [
    { key: `${p}_qty`, header: 'مقدار', group: g, width: 6.5, align: 'num', render: (r) => qty(r[`${p}_qty`]) },
    { key: `${p}_fi`, header: fiLabel, group: g, width: 7, align: 'num', render: (r) => fi(r[`${p}_unit_cost`], r[`${p}_qty`]) },
    { key: `${p}_amount`, header: 'مبلغ', group: g, width: 9, align: 'num', render: (r) => sheetMoney(r[`${p}_amount`]), carry: 'sum', value: (r) => n(r[`${p}_amount`]) },
  ];
  const columns: SheetColumn<CardRow>[] = [
    { key: 'code', header: 'کد کالا', width: 7, align: 'center', render: (r) => <span dir="ltr">{r.code}</span> },
    { key: 'name', header: 'نام کالا / گونه', width: 15, wrap: true, render: (r) => <>{r.name}{r.variant_label && <span style={{ color: '#555' }}> — {r.variant_label}</span>}</> },
    { key: 'unit', header: 'واحد', width: 4.5, align: 'center', render: (r) => r.unit },
    ...grp('اول دوره', 'opening'), ...grp('ورود', 'in'), ...grp('خروج', 'out'), ...grp('پایان دوره', 'ending'),
  ];
  return <PrintSheet<CardRow> title={title} meta={meta} orientation="landscape" columns={columns} rows={rows} totalLabel="جمع" onDone={onDone} />;
}

export function KardexPrint({ title, meta, rows, fifo, onDone }: { title: string; meta: ReactNode[]; rows: KardexRow[]; fifo: boolean; onDone: () => void }) {
  const columns: SheetColumn<KardexRow>[] = [
    { key: 'date', header: 'تاریخ', width: 7, align: 'center', render: (r) => fd(r.date) },
    { key: 'doc', header: 'ش. سند', width: 5, align: 'center', render: (r) => sheetNum(r.transaction_number).replace(/٬/g, '') },
    { key: 'op', header: 'نوع عملیات', width: 10, wrap: true, render: (r) => r.operation },
    { key: 'wh', header: 'انبار', width: 7, wrap: true, render: (r) => r.warehouse_name },
    { key: 'item', header: 'کالا', width: 13, wrap: true, render: (r) => <>{r.code} {r.name}{r.variant_label && ` — ${r.variant_label}`}</> },
    { key: 'in_qty', header: 'مقدار', group: 'ورود', width: 6, align: 'num', render: (r) => qty(r.in_qty) },
    { key: 'in_fi', header: 'فی', group: 'ورود', width: 6.5, align: 'num', render: (r) => fi(r.in_unit_cost, r.in_qty) },
    { key: 'in_amount', header: 'مبلغ', group: 'ورود', width: 8.5, align: 'num', render: (r) => sheetMoney(r.in_amount), carry: 'sum', value: (r) => n(r.in_amount) },
    { key: 'out_qty', header: 'مقدار', group: 'خروج', width: 6, align: 'num', render: (r) => qty(r.out_qty) },
    { key: 'out_fi', header: fifo ? 'فی مؤثر' : 'فی', group: 'خروج', width: 6.5, align: 'num', render: (r) => fi(r.out_unit_cost, r.out_qty) },
    { key: 'out_amount', header: 'مبلغ', group: 'خروج', width: 8.5, align: 'num', render: (r) => sheetMoney(r.out_amount), carry: 'sum', value: (r) => n(r.out_amount) },
    { key: 'bal_qty', header: 'مقدار', group: 'مانده', width: 6, align: 'num', render: (r) => sheetNum(n(r.balance_qty), 3) },
    { key: 'bal_fi', header: fifo ? 'فی متوسط' : 'فی', group: 'مانده', width: 6.5, align: 'num', render: (r) => fi(r.balance_unit_cost, r.balance_qty) },
    { key: 'bal_amount', header: 'مبلغ', group: 'مانده', width: 9, align: 'num', render: (r) => sheetNum(n(r.balance_amount)) },
  ];
  return <PrintSheet<KardexRow> title={title} meta={meta} orientation="landscape" columns={columns} rows={rows} totalLabel="جمع بازه" onDone={onDone} />;
}
