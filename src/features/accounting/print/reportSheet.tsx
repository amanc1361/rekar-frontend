'use client';

/**
 * زیرساخت مشترک چاپ گزارش‌های حسابداری روی قالب واحد (PrintSheet):
 * رویداد چاپ صفحه، سطر اطلاعات (بازه، دوره، وضعیت اسناد) و ستون‌های مشترک دفاتر (کل، معین، تفصیلی).
 */

import { useEffect, useState, type ReactNode } from 'react';
import { sheetMoney, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting } from '@/types/api';

/** چاپ با رویداد «rekar:print-request» صفحه‌ی گزارش (دکمه‌ی چاپ نوار ابزار) */
export function usePrintRequest(): [boolean, () => void] {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const onReq = () => setPrinting(true);
    window.addEventListener('rekar:print-request', onReq);
    return () => window.removeEventListener('rekar:print-request', onReq);
  }, []);
  return [printing, () => setPrinting(false)];
}

export const jdate = (iso: string | null | undefined) => (iso ? formatIsoJalali(iso.slice(0, 10)) : '');

/** سطر اطلاعات سربرگ: [موضوع گزارش، بازه، دوره و وضعیت اسناد] */
export function reportMeta(subject: ReactNode, filter: ReportFilterValue, fiscalYears: FiscalYearAccounting[]): ReactNode[] {
  const fy = fiscalYears.find((f) => f.id === filter.fiscalYearId) ?? null;
  const from = filter.fromDate || fy?.start_date || '';
  const to = filter.toDate || fy?.end_date || '';
  const status = filter.includeFinal && filter.includeNonFinal ? 'همه‌ی اسناد' : filter.includeFinal ? 'فقط اسناد قطعی' : 'فقط اسناد غیرقطعی';
  const docs = filter.fromDoc || filter.toDoc ? ` — اسناد ${toFa(filter.fromDoc || '…')} تا ${toFa(filter.toDoc || '…')}` : '';
  return [subject, <>از {jdate(from)} تا {jdate(to)}{docs}</>, <>{fy ? `دوره‌ی ${fy.name} — ` : ''}{status}</>];
}

const n = (v: string | number | null | undefined) => {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
};

export type LedgerRowLike = {
  document_number: number;
  entry_date: string;
  entry_description: string;
  line_description: string;
  debit: string;
  credit: string;
  running_balance: string;
  account_code?: string;
  account_name?: string;
};

/** ستون‌های دفاتر: انتقال جمع بدهکار/بستانکار و مانده (نه جمع) با تشخیص بد/بس */
export function ledgerColumns<T extends LedgerRowLike>(opts: { account?: boolean } = {}): SheetColumn<T>[] {
  const cols: SheetColumn<T>[] = [
    { key: 'date', header: 'تاریخ', width: 9.5, align: 'center', render: (r) => jdate(r.entry_date) },
    { key: 'doc', header: 'ش. سند', width: 6.5, align: 'center', render: (r) => toFa(String(r.document_number)) },
  ];
  if (opts.account) {
    cols.push({ key: 'acc', header: 'حساب', width: 17, wrap: true, render: (r) => <>{toFa(r.account_code ?? '')} — {r.account_name}</> });
  }
  cols.push(
    { key: 'desc', header: 'شرح', width: opts.account ? 22 : 32, wrap: true, render: (r) => r.line_description || r.entry_description },
    { key: 'debit', header: 'بدهکار', width: 12.5, align: 'num', render: (r) => sheetMoney(r.debit), carry: 'sum', value: (r) => n(r.debit) },
    { key: 'credit', header: 'بستانکار', width: 12.5, align: 'num', render: (r) => sheetMoney(r.credit), carry: 'sum', value: (r) => n(r.credit) },
    {
      key: 'dir', header: 'تشخیص', width: 5.5, align: 'center', render: (r) => direction(n(r.running_balance)),
      carry: 'balance', value: (r) => n(r.running_balance), carryRender: direction,
    },
    {
      key: 'bal', header: 'مانده', width: 14, align: 'num', render: (r) => sheetNum(Math.abs(n(r.running_balance))),
      carry: 'balance', value: (r) => n(r.running_balance), carryRender: (v) => sheetNum(Math.abs(v)),
    },
  );
  return cols;
}

export const direction = (v: number) => (v > 0 ? 'بد' : v < 0 ? 'بس' : '—');

/** مقادیر «مانده‌ی اول دوره» برای ستون‌های دفتر */
export const ledgerOpening = (balance: string | number) => ({ values: { debit: 0, credit: 0, dir: n(balance), bal: n(balance) } });
export const toNum = n;

// ═══ صورت‌های مالی (ترازنامه، سود و زیان، جریان وجوه) ═══

export type StatementLine = {
  kind: 'section' | 'account' | 'subtotal' | 'total' | 'spacer';
  label: ReactNode;
  value: number | null;
  depth?: number;
  code?: string;
};

/** مبلغ صورت مالی: منفی داخل پرانتز */
const stmtAmount = (v: number | null) => (v === null ? '' : sheetNum(v));

/** ردیف‌های صورت مالی برای قالب واحد: بخش ← عنوان گروه، جمع/جمع کل ← ردیف جمع، حساب با تورفتگی سطح */
export function statementRows(lines: StatementLine[]) {
  return lines
    .filter((l) => l.kind !== 'spacer')
    .map((l) => {
      if (l.kind === 'section') return { $group: l.label };
      if (l.kind === 'subtotal' || l.kind === 'total') return { $subtotal: l.label, values: { amount: stmtAmount(l.value) } };
      return l;
    });
}

export const statementColumns = (valueHeader = 'مبلغ (ریال)'): SheetColumn<StatementLine>[] => [
  {
    key: 'label', header: 'شرح', width: 70, wrap: true,
    render: (l) => <span style={{ paddingRight: `${(l.depth ?? 0) * 4}mm` }}>{l.code && <span style={{ color: '#555', marginLeft: '2mm' }}>{toFa(l.code)}</span>}{l.label}</span>,
  },
  { key: 'amount', header: valueHeader, width: 30, align: 'num', render: (l) => stmtAmount(l.value) },
];
