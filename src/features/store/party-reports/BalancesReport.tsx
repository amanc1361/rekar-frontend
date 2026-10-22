'use client';

import { useRetailWorkspace, useStorePath } from '@/features/store/workspace';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { FormField } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import type { ListParams } from '@/lib/list/params';
import { todayIsoDate } from '@/lib/utils/jalali';
import { PARTY_TYPE_LABEL } from '../parties/types';
import { balancesAction } from './actions';
import type { BalanceRow, BalanceTotals, Nature } from './types';
import { money, nature } from './ui';

const TITLE: Record<Nature, string> = { debtors: 'اشخاص بدهکار', creditors: 'اشخاص بستانکار', zero: 'اشخاص بی‌حساب' };
const SORT: Record<Nature, { sort: string; dir: 'asc' | 'desc' }> = {
  debtors: { sort: 'balance', dir: 'desc' }, creditors: { sort: 'balance', dir: 'asc' }, zero: { sort: 'name', dir: 'asc' },
};

/** مانده‌ی اشخاص از دفتر حسابداری تا پایان روز انتخابی — فقط ماهیت مانده بین سه گزارش فرق دارد */
export function BalancesReport({ tenantId, kind }: { tenantId: string; kind: Nature }) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const [asOf, setAsOf] = useState(todayIsoDate());
  const [idle, setIdle] = useState(false);
  const [totals, setTotals] = useState<BalanceTotals | null>(null);
  const fetchPage = useCallback(async (p: ListParams) => {
    const r = await balancesAction(tenantId, kind, p);
    if ('items' in r && !p.export) setTotals(r.totals);
    return r;
  }, [tenantId, kind]);
  const ledger = (r: BalanceRow) => storePath(`party-reports/ledger?party=${r.party_id}`);
  const columns: ServerColumn<BalanceRow>[] = [
    { key: 'code', header: 'کد', kind: 'text', value: (r) => r.code },
    { key: 'name', header: 'نام', kind: 'text', render: (r) => <Link className="font-medium hover:underline" href={storePath(`parties/${r.party_id}`)}>{r.name}</Link>, value: (r) => r.name },
    { key: 'party_type', header: 'نوع طرف حساب', kind: 'enum', options: Object.entries(PARTY_TYPE_LABEL).map(([value, label]) => ({ value, label })),
      value: (r) => PARTY_TYPE_LABEL[r.party_type] },
    { key: 'debit', header: retail ? 'جمع خرید و بدهی' : 'جمع بدهکار', kind: 'number', align: 'end', render: (r) => money(r.debit), value: (r) => Number(r.debit) },
    { key: 'credit', header: retail ? 'جمع پرداخت و بستانکاری' : 'جمع بستانکار', kind: 'number', align: 'end', render: (r) => money(r.credit), value: (r) => Number(r.credit) },
    { key: 'balance', header: 'مانده', kind: 'number', align: 'end', render: (r) => <b>{money(r.balance)}</b>, value: (r) => Math.abs(Number(r.balance)) },
    { key: 'nature', header: 'نوع مانده', sortable: false, filterable: false, value: (r) => nature(r.balance) },
    { key: 'ledger', header: '', sortable: false, filterable: false, render: (r) => (
      <Link href={ledger(r)} aria-label="گردش حساب" title="گردش حساب" className="inline-flex rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><BookOpen size={15} /></Link>) },
  ];
  const extra: Record<string, string> = { as_of: asOf, ...(idle ? { include_idle: '1' } : {}) };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-4">
        <FormField label="مانده تا پایان روز" htmlFor="pb_asof"><JalaliDateInput id="pb_asof" value={asOf} onChange={setAsOf} /></FormField>
        {kind === 'zero' && <label className="flex items-center gap-1.5 pb-2 text-sm"><input type="checkbox" checked={idle} onChange={(e) => setIdle(e.target.checked)} /> شامل اشخاص بدون هیچ گردش</label>}
        <p className="pb-2 text-xs text-[var(--text-tertiary)]">{retail ? 'این مانده از همه فروش‌ها، خریدها، برگشت‌ها و دریافت‌وپرداخت‌های ثبت‌شده محاسبه می‌شود.' : 'منبع: دفتر حسابداری (تفصیلی هر شخص، اسناد موقت و قطعی).'}{kind === 'zero' && ' «بی‌حساب» یعنی مانده‌ی دقیقاً صفر، حتی با گردش.'}</p>
      </div>
      <ServerDataTable key={kind} columns={columns} fetchPage={fetchPage} rowKey={(r) => r.party_id} defaultSort={SORT[kind].sort} defaultDir={SORT[kind].dir}
        extra={extra} title={TITLE[kind]} emptyText="در تاریخ انتخاب‌شده موردی یافت نشد."
        footer={totals && <div className="flex flex-wrap gap-6 text-sm">
          <span>{totals.count.toLocaleString('fa-IR')} شخص</span><span>جمع بدهکار: <b>{money(totals.debit)}</b></span>
          <span>جمع بستانکار: <b>{money(totals.credit)}</b></span><span>جمع مانده: <b>{money(totals.balance)} {nature(totals.balance)}</b></span></div>} />
    </div>
  );
}
