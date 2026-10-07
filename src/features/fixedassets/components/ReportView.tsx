'use client';

// نمایشگر عمومی گزارش‌های دارایی ثابت: فیلترها (در URL)، جدول با جمع، صفحه‌بندی سمت سرور، چاپ و خروجی اکسل

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { FileSpreadsheet, Printer, Search } from 'lucide-react';
import * as XLSXNs from 'xlsx';
import { Badge, Button, Card, CardContent, FormField, Pagination } from '@/components/ui';
import { openPrintSheet } from '@/components/print/sheet/PrintSheet';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate, toFa } from '@/lib/utils';
import type { Category, Custodian, Location, PageMeta, Report, ReportColumn, ReportInfo } from '../types';
import { COUNT_RESULT, STATUS, statusLabel } from './labels';
import { DetailSelect, NativeSelect, money } from './ui';

// رفع تایپ ناقص بسته‌ی xlsx در محیط bundler (همان راه‌حل ماژول حسابداری)
type XlsxLike = {
  utils: {
    json_to_sheet: (data: Record<string, unknown>[]) => Record<string, unknown>;
    book_new: () => Record<string, unknown>;
    book_append_sheet: (wb: unknown, ws: unknown, name?: string) => void;
  };
  writeFile: (wb: unknown, filename: string) => void;
};
const XLSX = XLSXNs as unknown as XlsxLike;

type Props = {
  tenantId: string; info: ReportInfo; report: Report | null; meta?: PageMeta; error?: string;
  categories: Category[]; locations: Location[]; custodians: Custodian[];
};

function cell(c: ReportColumn, v: unknown) {
  if (v === null || v === undefined || v === '') return '';
  switch (c.type) {
    case 'money': return money(v as string);
    case 'number': return toFa(String(v));
    case 'date': return formatDate(String(v));
    case 'status': return statusLabel(String(v));
    default: return String(v);
  }
}

export function ReportView({ tenantId, info, report, meta, error, categories, locations, custodians }: Props) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(sp.entries()));
  const [ccName, setCcName] = useState('');
  const has = (k: string) => info.filters.includes(k);
  const apply = () => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && k !== 'page' && p.set(k, v));
    router.push(`${path}?${p.toString()}`);
  };
  const totals = report?.totals ?? {};
  const hasTotals = report ? report.columns.some((c) => c.type === 'money' && totals[c.key] !== undefined && totals[c.key] !== null) : false;
  const firstText = report?.columns.findIndex((c) => c.type !== 'money') ?? 0;
  // گزارش‌های پرستون: فشرده تا در عرض صفحه جا شوند (بدون اسکرول افقی)
  const dense = (report?.columns.length ?? 0) >= 10;
  const pad = dense ? 'px-1.5' : 'px-3';

  const print = () => {
    if (!report) return;
    const money = report.columns.filter((c) => c.type === 'money');
    openPrintSheet<Record<string, unknown>>({
      title: report.title, orientation: report.columns.length > 8 ? 'landscape' : 'portrait',
      meta: [report.subtitle ?? '', `${toFa(report.total)} ردیف`],
      columns: report.columns.map((c) => ({
        key: c.key, header: c.title, width: c.type === 'money' ? 12 : c.type === 'text' ? 16 : 10,
        align: c.type === 'money' || c.type === 'number' ? 'num' : c.type === 'date' ? 'center' : 'start',
        render: (row) => cell(c, row[c.key]),
        ...(c.type === 'money' ? { carry: 'sum' as const, value: (row: Record<string, unknown>) => Number(row[c.key] ?? 0) } : {}),
      })),
      rows: report.rows, totalLabel: money.length ? 'جمع' : false,
    });
  };

  const excel = () => {
    if (!report) return;
    const data = report.rows.map((row) => Object.fromEntries(report.columns.map((c) => [c.title,
      c.type === 'money' || c.type === 'number' ? Number(row[c.key] ?? 0) : c.type === 'status' ? statusLabel(String(row[c.key] ?? '')) : row[c.key] ?? ''])));
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!views'] = [{ RTL: true }] as never;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'گزارش');
    XLSX.writeFile(wb, `${report.name}.xlsx`);
  };

  return (
    <div className="space-y-4">
      <Card><CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-6">
        {has('as_of') && <FormField label="تا تاریخ"><JalaliDateInput value={f.as_of ?? ''} onChange={(v) => setF({ ...f, as_of: v })} /></FormField>}
        {has('range') && <>
          <FormField label="از تاریخ" required><JalaliDateInput value={f.from ?? ''} onChange={(v) => setF({ ...f, from: v })} /></FormField>
          <FormField label="تا تاریخ" required><JalaliDateInput value={f.to ?? ''} onChange={(v) => setF({ ...f, to: v })} /></FormField>
        </>}
        {has('category') && <FormField label="گروه"><NativeSelect value={f.category_id ?? ''} onChange={(v) => setF({ ...f, category_id: v })}>
          <option value="">همه</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect></FormField>}
        {has('location') && <FormField label="محل"><NativeSelect value={f.location_id ?? ''} onChange={(v) => setF({ ...f, location_id: v })}>
          <option value="">همه</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></FormField>}
        {has('custodian') && <FormField label="تحویل‌گیرنده"><NativeSelect value={f.custodian_id ?? ''} onChange={(v) => setF({ ...f, custodian_id: v })}>
          <option value="">همه</option>{custodians.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect></FormField>}
        {has('cost_center') && <FormField label="مرکز هزینه"><DetailSelect tenantId={tenantId} kind="cost_center" value={f.cost_center_id || null} label={ccName}
          onChange={(id, name) => { setF({ ...f, cost_center_id: id ?? '' }); setCcName(name); }} /></FormField>}
        {has('status') && <FormField label="وضعیت"><NativeSelect value={f.status ?? ''} onChange={(v) => setF({ ...f, status: v })}>
          <option value="">همه</option>{Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</NativeSelect></FormField>}
        {has('asset') && <FormField label="کد دارایی (شناسه)" hint="از کارت دارایی باز کنید"><input className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm" dir="ltr"
          value={f.asset_id ?? ''} onChange={(e) => setF({ ...f, asset_id: e.target.value })} /></FormField>}
        <div className="flex items-end gap-2">
          <Button onClick={apply} iconStart={<Search size={14} />}>نمایش</Button>
        </div>
      </CardContent></Card>

      {error && <Card><CardContent className="p-6 text-sm text-[var(--danger)]">{error}</CardContent></Card>}
      {report && (
        <Card><CardContent className="space-y-3 p-0">
          <div className="flex items-center justify-between px-4 pt-4">
            <p className="text-xs text-[var(--text-tertiary)]">{report.subtitle} {report.subtitle ? '•' : ''} {toFa(report.total)} ردیف</p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={print} iconStart={<Printer size={14} />}>چاپ</Button>
              <Button size="sm" variant="ghost" onClick={excel} iconStart={<FileSpreadsheet size={14} />}>خروجی اکسل</Button>
            </div>
          </div>
          {report.rows.length === 0 ? <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">موردی یافت نشد.</p> : (
            <div className="overflow-x-auto"><table className={`w-full ${dense ? 'text-xs' : 'text-sm'}`}>
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
                {report.columns.map((c) => <th key={c.key} className={`${pad} py-2.5 font-medium ${c.type === 'money' || c.type === 'number' ? 'text-end' : 'text-right'}`}>{c.title}</th>)}
              </tr></thead>
              <tbody>{report.rows.map((row, i) => (
                <tr key={i} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  {report.columns.map((c) => (
                    <td key={c.key} className={`${pad} py-2 ${c.type === 'money' || c.type === 'number' ? 'text-end tabular-nums' : ''} ${c.type === 'money' && Number(row[c.key]) < 0 ? 'text-[var(--danger)]' : ''}`}>
                      {c.key === 'asset_code' && row.asset_id ? <Link className="hover:underline" href={`/tenants/${tenantId}/fixed-assets/assets/${row.asset_id}`}>{cell(c, row[c.key])}</Link>
                        : c.type === 'status' && COUNT_RESULT[String(row[c.key])] ? <Badge size="sm" variant={COUNT_RESULT[String(row[c.key])].variant}>{cell(c, row[c.key])}</Badge>
                        : cell(c, row[c.key])}
                    </td>))}
                </tr>))}
              </tbody>
              {hasTotals && (
                <tfoot className="border-t-2 border-[var(--border-primary)] font-semibold"><tr>
                  {report.columns.map((c, i) => <td key={c.key} className={`${pad} py-2.5 ${c.type === 'money' ? 'text-end tabular-nums' : ''}`}>
                    {c.type === 'money' ? money(totals[c.key] as string) : i === firstText ? 'جمع' : ''}</td>)}
                </tr></tfoot>
              )}
            </table></div>
          )}
          {report.name === 'reconciliation' && totals.depreciation_expense_fa !== undefined && (
            <p className="px-4 pb-4 text-sm">هزینه‌ی استهلاک بازه — دارایی: <b>{money(totals.depreciation_expense_fa as string)}</b> • دفاتر: <b>{money(totals.depreciation_expense_gl as string)}</b> • اختلاف: <b>{money(totals.depreciation_expense_diff as string)}</b></p>
          )}
          {meta && meta.total > meta.per_page && <div className="px-4 pb-4"><Pagination page={meta.page} perPage={meta.per_page} total={meta.total} /></div>}
        </CardContent></Card>
      )}
    </div>
  );
}
