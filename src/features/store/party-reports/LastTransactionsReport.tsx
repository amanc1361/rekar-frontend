'use client';

import { useRetailWorkspace, useStorePath } from '@/features/store/workspace';
import { retailSourceHref } from '@/features/retail/source-path';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { sourceHref } from '@/lib/accounting/sourceHref';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { PARTY_TYPE_LABEL } from '../parties/types';
import { lastTransactionsAction } from './actions';
import type { LastRow } from './types';
import { money } from './ui';

const monthsAgo = (m: number) => { const d = new Date(); d.setMonth(d.getMonth() - m); return d.toISOString().slice(0, 10); };
const IDLE = [{ m: 0, l: 'همه' }, { m: 3, l: 'بی‌معامله در ۳ ماه اخیر' }, { m: 6, l: 'بی‌معامله در ۶ ماه اخیر' }, { m: 12, l: 'بی‌معامله در یک سال اخیر' }];

/** آخرین معامله‌ی اشخاص — فقط اسناد تجاری (فاکتور خرید/فروش، برگشت‌ها، قبض دریافت/پرداخت)، بدون سند دستی/افتتاحیه/ابطال‌شده */
export function LastTransactionsReport({ tenantId }: { tenantId: string }) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const [idle, setIdle] = useState(0);
  const [none, setNone] = useState(false);
  const fetchPage = useCallback((p: ListParams) => lastTransactionsAction(tenantId, p), [tenantId]);
  const columns: ServerColumn<LastRow>[] = [
    { key: 'code', header: 'کد', kind: 'text', value: (r) => r.code },
    { key: 'name', header: 'نام', kind: 'text', render: (r) => <Link className="font-medium hover:underline" href={storePath(`parties/${r.party_id}`)}>{r.name}</Link>, value: (r) => r.name },
    { key: 'party_type', header: 'نوع طرف حساب', kind: 'enum', options: Object.entries(PARTY_TYPE_LABEL).map(([value, label]) => ({ value, label })), value: (r) => PARTY_TYPE_LABEL[r.party_type] },
    { key: 'last_date', header: 'تاریخ آخرین معامله', kind: 'date', render: (r) => (r.last_date ? formatDate(r.last_date) : <span className="text-[var(--text-tertiary)]">بدون معامله</span>),
      value: (r) => (r.last_date ? formatDate(r.last_date) : '') },
    { key: 'kind', header: 'نوع معامله', sortable: false, filterable: false, render: (r) => (r.entry_id
      ? retail ? (retailSourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id)
        ? <Link className="hover:underline" href={retailSourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id)!}>{r.last_kind}</Link> : r.last_kind)
        : <Link className="hover:underline" href={sourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id, r.entry_id)}>{r.last_kind}</Link> : '—'),
      value: (r) => r.last_kind },
    { key: 'number', header: 'شماره سند', sortable: false, filterable: false, value: (r) => r.document_number },
    { key: 'amount', header: 'مبلغ', kind: 'number', align: 'end', render: (r) => (r.amount ? money(r.amount) : '—'), value: (r) => (r.amount ? Number(r.amount) : null) },
  ];
  const extra: Record<string, string> = { ...(idle ? { 'f.last_date.max': monthsAgo(idle) } : {}), ...(none ? { include_none: '1' } : {}) };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {IDLE.map((x) => <Button key={x.m} size="sm" variant={idle === x.m ? 'primary' : 'outline'} onClick={() => setIdle(x.m)}>{x.l}</Button>)}
        <label className="ms-2 flex items-center gap-1.5 text-sm"><input type="checkbox" checked={none} onChange={(e) => setNone(e.target.checked)} /> شامل اشخاص بدون هیچ معامله</label>
      </div>
      <p className="text-xs text-[var(--text-tertiary)]">معامله شامل فاکتور خرید و فروش، برگشت کالا و دریافت یا پرداخت پول است. موارد حذف‌شده یا باطل‌شده در این گزارش نمی‌آیند.</p>
      <ServerDataTable key={`${idle}-${none}`} columns={columns} fetchPage={fetchPage} rowKey={(r) => r.party_id} defaultSort="last_date" defaultDir="asc"
        extra={extra} title="آخرین معامله‌ی اشخاص" emptyText="موردی یافت نشد." />
    </div>
  );
}
