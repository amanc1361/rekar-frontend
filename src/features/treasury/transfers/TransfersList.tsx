'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { Eye, Plus } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { listTransfersAction } from '../core/actions';
import { KIND_LABEL, type Transfer } from '../core/types';
import { money } from '../core/ui';

export function TransfersList({ tenantId, canCreate }: { tenantId: string; canCreate: boolean }) {
  const fetchPage = useCallback((p: ListParams) => listTransfersAction(tenantId, p), [tenantId]);
  const href = (t: Transfer) => `/tenants/${tenantId}/treasury/internal-transfers/${t.id}`;
  const columns: ServerColumn<Transfer>[] = [
    { key: 'transfer_number', header: 'شماره', kind: 'number', render: (t) => <Link href={href(t)} className="font-medium hover:underline">{t.transfer_number.toLocaleString('fa-IR')}</Link>, value: (t) => t.transfer_number },
    { key: 'transfer_date', header: 'تاریخ', kind: 'date', render: (t) => formatDate(t.transfer_date), value: (t) => formatDate(t.transfer_date) },
    { key: 'source_title', header: 'مبدأ', kind: 'text', render: (t) => `${t.source_title} (${KIND_LABEL[t.source_kind]})`, value: (t) => t.source_title },
    { key: 'dest_title', header: 'مقصد', kind: 'text', render: (t) => `${t.dest_title} (${KIND_LABEL[t.dest_kind]})`, value: (t) => t.dest_title },
    { key: 'amount', header: 'مبلغ', kind: 'number', align: 'end', render: (t) => money(t.amount), value: (t) => Number(t.amount) },
    { key: 'fee', header: 'کارمزد', sortable: false, filterable: false, align: 'end', render: (t) => money(t.fee), value: (t) => Number(t.fee) },
    { key: 'reference', header: 'شماره پیگیری', sortable: false, filterable: false, value: (t) => t.reference },
    { key: 'status', header: 'وضعیت', kind: 'enum', options: [{ value: 'posted', label: 'ثبت‌شده' }, { value: 'cancelled', label: 'ابطال‌شده' }],
      render: (t) => (t.status === 'posted' ? <Badge variant="success">ثبت‌شده</Badge> : <Badge variant="danger">ابطال‌شده</Badge>), value: (t) => (t.status === 'posted' ? 'ثبت‌شده' : 'ابطال‌شده') },
    { key: 'view', header: '', sortable: false, filterable: false, render: (t) => <Link href={href(t)} aria-label="مشاهده" className="inline-flex rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><Eye size={15} /></Link> },
  ];
  return (
    <ServerDataTable columns={columns} fetchPage={fetchPage} rowKey={(t) => t.id} defaultSort="transfer_number" defaultDir="desc" title="انتقال وجه داخلی"
      emptyText="انتقال وجه داخلی ثبت نشده است."
      toolbar={canCreate && <Link href={`/tenants/${tenantId}/treasury/internal-transfers/new`}><Button variant="primary" iconStart={<Plus size={14} />}>انتقال وجه داخلی جدید</Button></Link>} />
  );
}
