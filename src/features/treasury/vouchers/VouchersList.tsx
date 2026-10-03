'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { Eye, Plus } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { listVouchersAction } from '../core/actions';
import { METHOD_LABEL, VOUCHER_LABEL, type Method, type Voucher, type VoucherKind } from '../core/types';
import { money } from '../core/ui';

export const methodsText = (m: string) => m.split(',').filter(Boolean).map((x) => METHOD_LABEL[x as Method] ?? x).join('، ');

export function VouchersList({ tenantId, kind, canCreate }: { tenantId: string; kind: VoucherKind; canCreate: boolean }) {
  const fetchPage = useCallback((p: ListParams) => listVouchersAction(kind, tenantId, p), [kind, tenantId]);
  const href = (v: Voucher) => `/tenants/${tenantId}/treasury/vouchers/${kind}/${v.id}`;
  const columns: ServerColumn<Voucher>[] = [
    { key: 'voucher_number', header: 'شماره', kind: 'number', render: (v) => <Link href={href(v)} className="font-medium hover:underline">{v.voucher_number.toLocaleString('fa-IR')}</Link>, value: (v) => v.voucher_number },
    { key: 'voucher_date', header: 'تاریخ', kind: 'date', render: (v) => formatDate(v.voucher_date), value: (v) => formatDate(v.voucher_date) },
    { key: 'party_name', header: 'طرف حساب', kind: 'text', render: (v) => `${v.party_code} — ${v.party_name}`, value: (v) => v.party_name },
    { key: 'total_amount', header: 'مبلغ', kind: 'number', align: 'end', render: (v) => money(v.total_amount), value: (v) => Number(v.total_amount) },
    { key: 'methods', header: 'روش‌ها', sortable: false, filterable: false, render: (v) => methodsText(v.methods), value: (v) => methodsText(v.methods) },
    { key: 'journal', header: 'سند حسابداری', sortable: false, filterable: false, render: (v) => (v.journal_number ? v.journal_number.toLocaleString('fa-IR') : '—'), value: (v) => v.journal_number ?? '' },
    { key: 'status', header: 'وضعیت', kind: 'enum', options: [{ value: 'posted', label: 'ثبت‌شده' }, { value: 'cancelled', label: 'ابطال‌شده' }],
      render: (v) => (v.status === 'posted' ? <Badge variant="success">ثبت‌شده</Badge> : <Badge variant="danger">ابطال‌شده</Badge>), value: (v) => (v.status === 'posted' ? 'ثبت‌شده' : 'ابطال‌شده') },
    { key: 'actions', header: '', sortable: false, filterable: false, render: (v) => (
      <Link href={href(v)} aria-label="مشاهده" className="inline-flex rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><Eye size={15} /></Link>) },
  ];
  return (
    <ServerDataTable key={kind} columns={columns} fetchPage={fetchPage} rowKey={(v) => v.id} defaultSort="voucher_number" defaultDir="desc"
      title={`${VOUCHER_LABEL[kind]}‌ها`} emptyText={`${VOUCHER_LABEL[kind]}ی ثبت نشده است.`}
      toolbar={canCreate && (
        <Link href={`/tenants/${tenantId}/treasury/${kind === 'receipt' ? 'receipts' : 'payments'}/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>{VOUCHER_LABEL[kind]} تازه</Button>
        </Link>
      )} />
  );
}
