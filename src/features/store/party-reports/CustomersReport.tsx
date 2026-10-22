'use client';

import { useStorePath } from '@/features/store/workspace';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { FormField } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { isoToJalali, jalaliToIso, todayIsoDate } from '@/lib/utils/jalali';
import { customersAction } from './actions';
import type { CustomerRow, CustomerTotals } from './types';
import { money, PartySelect } from './ui';

/** معیارهای رتبه‌بندی (شاخص‌های واقعی؛ بدون امتیاز ساختگی) */
const CRITERIA = [
  { v: 'net_sales', l: 'فروش خالص' }, { v: 'sales', l: 'مبلغ فروش' }, { v: 'invoice_count', l: 'تعداد فاکتور' }, { v: 'purchase_days', l: 'تعداد دفعات (روزهای) خرید' },
  { v: 'avg_invoice', l: 'میانگین هر فاکتور' }, { v: 'gross_profit', l: 'سود ناخالص' }, { v: 'last_purchase', l: 'آخرین خرید' },
];

function monthStart() {
  const j = isoToJalali(todayIsoDate());
  return j ? jalaliToIso({ year: j.year, month: j.month, day: 1 }) : todayIsoDate();
}

/** عملکرد مشتریان؛ با ranking همان داده با معیار رتبه‌بندی و ستون رتبه (یک Query مشترک در سرور) */
export function CustomersReport({ tenantId, ranking }: { tenantId: string; ranking: boolean }) {
  const storePath = useStorePath(tenantId);
  const [range, setRange] = useState({ from: monthStart(), to: todayIsoDate() });
  const [party, setParty] = useState<string | null>(null);
  const [criterion, setCriterion] = useState('net_sales');
  const [totals, setTotals] = useState<CustomerTotals | null>(null);
  const fetchPage = useCallback(async (p: ListParams) => {
    const r = await customersAction(tenantId, p);
    if ('items' in r && !p.export) setTotals(r.totals);
    return r;
  }, [tenantId]);
  const num = (key: keyof CustomerRow, header: string, isMoney = true): ServerColumn<CustomerRow> => ({
    key, header, kind: 'number', align: 'end', render: (r) => (r[key] === null ? '—' : isMoney ? money(r[key] as string) : Number(r[key]).toLocaleString('fa-IR')),
    value: (r) => (r[key] === null ? null : Number(r[key])),
  });
  const columns: ServerColumn<CustomerRow>[] = [
    ...(ranking ? [{ key: 'rank', header: 'رتبه', sortable: false, filterable: false, render: (r: CustomerRow) => <b>{r.rank.toLocaleString('fa-IR')}</b>, value: (r: CustomerRow) => r.rank }] : []),
    { key: 'code', header: 'کد', kind: 'text', value: (r) => r.code },
    { key: 'name', header: 'نام مشتری', kind: 'text', render: (r) => <Link className="font-medium hover:underline" href={storePath(`parties/${r.party_id}`)}>{r.name}</Link>, value: (r) => r.name },
    num('invoice_count', 'تعداد فاکتور', false), num('purchase_days', 'روزهای خرید', false),
    num('sales', 'فروش'), { ...num('return_count', 'تعداد برگشت', false), sortable: false, filterable: false }, num('returns', 'برگشت از فروش'), num('net_sales', 'فروش خالص'),
    num('avg_invoice', 'میانگین هر فاکتور'), num('gross_profit', 'سود ناخالص'),
    { ...num('margin', 'حاشیه‌ی سود ٪', false), render: (r) => (r.margin === null ? '—' : `${Number(r.margin).toLocaleString('fa-IR')}٪`) },
    { key: 'last_purchase', header: 'آخرین خرید', kind: 'date', render: (r) => (r.last_purchase ? formatDate(r.last_purchase) : '—'), value: (r) => (r.last_purchase ? formatDate(r.last_purchase) : '') },
  ];
  const extra: Record<string, string> = { from: range.from, to: range.to, ...(party ? { party_id: party } : {}), ...(ranking ? { ranking: '1' } : {}) };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <FormField label="از تاریخ" htmlFor="cu_from"><JalaliDateInput id="cu_from" value={range.from} onChange={(v) => setRange({ ...range, from: v })} /></FormField>
        <FormField label="تا تاریخ" htmlFor="cu_to"><JalaliDateInput id="cu_to" value={range.to} onChange={(v) => setRange({ ...range, to: v })} /></FormField>
        {ranking ? (
          <FormField label="معیار رتبه‌بندی" htmlFor="cu_crit">
            <select id="cu_crit" value={criterion} onChange={(e) => setCriterion(e.target.value)} className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
              {CRITERIA.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
            </select>
          </FormField>
        ) : (
          <FormField label="مشتری" htmlFor="cu_party" className="min-w-64"><PartySelect id="cu_party" tenantId={tenantId} type="buyer_seller" value={party} onChange={(id) => setParty(id)} /></FormField>
        )}
      </div>
      <p className="text-xs text-[var(--text-tertiary)]">فقط خریدار/فروشنده‌های دارای فروش یا برگشت در بازه. مبالغ بدون مالیات بر ارزش افزوده (همان تعریف گزارش‌های فروشگاه)؛ فروش خالص = فروش − برگشت؛ میانگین = فروش خالص ÷ تعداد فاکتور؛ سود ناخالص از بهای تمام‌شده‌ی ثبت‌شده در فاکتور و برگشت.{!ranking && ' بازه‌ی فروش خالص را از فیلتر ستون «فروش خالص» تعیین کنید.'}</p>
      <ServerDataTable key={ranking ? criterion : 'perf'} columns={columns} fetchPage={fetchPage} rowKey={(r) => r.party_id} defaultSort={ranking ? criterion : 'net_sales'} defaultDir="desc"
        extra={extra} title={ranking ? 'رده‌بندی مشتریان' : 'عملکرد مشتریان'} emptyText="در بازه‌ی انتخاب‌شده موردی یافت نشد."
        footer={totals && <div className="flex flex-wrap gap-6 text-sm">
          <span>{totals.count.toLocaleString('fa-IR')} مشتری</span><span>فاکتور: <b>{totals.invoice_count.toLocaleString('fa-IR')}</b></span>
          <span>فروش: <b>{money(totals.sales)}</b></span><span>برگشت: <b>{money(totals.returns)}</b></span>
          <span>فروش خالص: <b>{money(totals.net_sales)}</b></span><span>سود ناخالص: <b>{money(totals.gross_profit)}</b></span></div>} />
    </div>
  );
}
