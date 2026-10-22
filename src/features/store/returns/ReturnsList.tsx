'use client';

import { useStorePath } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Eye, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { TAX_STATUS_LABEL } from '@/features/store/invoices/types';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { deleteReturnAction, listReturnsAction } from './actions';
import type { Return, ReturnKind } from './types';
import { RETURN_KIND } from './types';

const iconBtn = 'flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]';

/** فهرست برگشت‌ها: جست‌وجو (شماره‌ی برگشت، شماره‌ی فاکتور اصلی، نام/کد طرف حساب)، فیلتر، صفحه‌بندی سمت سرور */
export function ReturnsList({ kind, tenantId }: { kind: ReturnKind; tenantId: string }) {
  const storePath = useStorePath(tenantId);
  const { can } = usePermissions();
  const canCreate = can(`store:${kind}:create`);
  const canUpdate = can(`store:${kind}:update`);
  const canDelete = can(`store:${kind}:delete`);
  const router = useRouter();
  const K = RETURN_KIND[kind];
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const fetchPage = useCallback((p: ListParams) => listReturnsAction(kind, tenantId, p), [kind, tenantId]);
  const base = storePath(`returns/${K.segment}`);

  const remove = async (r: Return) => {
    if (!await confirmAction(`${K.title} شماره ${r.return_number.toLocaleString('fa-IR')} همراه ${K.stockDoc} و سند حسابداری‌اش حذف شود؟`, { danger: true })) return;
    start(async () => {
      const res = await deleteReturnAction(kind, tenantId, r.id);
      if (res.status === 'error') return setMsg(res.message);
      setMsg(null);
      setRefresh((n) => n + 1);
    });
  };

  const columns: ServerColumn<Return>[] = [
    { key: 'return_number', header: 'شماره', kind: 'number', width: '6rem',
      render: (r) => <Link href={`${base}/${r.id}`} className="font-medium tabular-nums hover:underline">{r.return_number.toLocaleString('fa-IR')}</Link> },
    { key: 'return_date', header: 'تاریخ', kind: 'date', width: '7rem', render: (r) => formatDate(r.return_date), value: (r) => formatDate(r.return_date) },
    { key: 'original_invoice_number', header: 'فاکتور اصلی', kind: 'number', width: '7rem', render: (r) => <span className="tabular-nums">{r.original_invoice_number.toLocaleString('fa-IR')}</span> },
    { key: 'party_name', header: 'طرف حساب', width: '14rem', render: (r) => <span>{r.party_name} <span className="text-xs text-[var(--text-tertiary)]">({r.party_code})</span></span> },
    { key: 'final_amount', header: 'مبلغ نهایی', kind: 'number', align: 'end', width: '9rem', render: (r) => <span className="font-medium tabular-nums">{Number(r.final_amount).toLocaleString('fa-IR')}</span> },
    { key: 'line_count', header: 'ردیف', kind: 'number', align: 'center', width: '4rem', filterable: false, render: (r) => r.line_count.toLocaleString('fa-IR') },
    ...(kind === 'sale' ? [{ key: 'tax', header: 'سامانه مودیان', sortable: false, filterable: false, width: '8rem', value: (r: Return) => TAX_STATUS_LABEL[r.tax_status || 'none'],
      render: (r: Return) => (r.tax_status ? <Badge variant="default" size="sm">{TAX_STATUS_LABEL[r.tax_status]}</Badge> : '—') }] : []),
    { key: 'actions', header: '', sortable: false, filterable: false, width: '8rem', value: () => '',
      render: (r) => (
        <div className="flex items-center gap-0.5">
          <Link href={`${base}/${r.id}`} className={iconBtn} title="مشاهده" aria-label="مشاهده"><Eye size={14} /></Link>
          {canUpdate && <Link href={`${base}/${r.id}/edit`} className={iconBtn} title="ویرایش" aria-label="ویرایش"><Pencil size={14} /></Link>}
          <Link href={`${base}/${r.id}/print`} className={iconBtn} title="چاپ" aria-label="چاپ"><Printer size={14} /></Link>
          {canDelete && <button type="button" className={`${iconBtn} hover:text-[var(--danger)]`} title="حذف" aria-label="حذف" disabled={pending} onClick={() => remove(r)}><Trash2 size={14} /></button>}
        </div>
      ) },
  ];

  return (
    <div className="space-y-3">
      {msg && <Alert variant="danger">{msg}</Alert>}
      <ServerDataTable<Return> key={refresh} title={K.plural} columns={columns} fetchPage={fetchPage} rowKey={(r) => r.id}
        defaultSort="return_number" defaultDir="desc" extra={{ q: search }} emptyText={`${K.title}ی ثبت نشده است`}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-72">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <input className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm" value={q}
                onChange={(e) => setQ(e.target.value)} placeholder="شماره برگشت، شماره فاکتور، نام یا کد طرف حساب" aria-label="جست‌وجو" />
            </div>
            {canCreate && <Button type="button" variant="primary" size="sm" iconStart={<Plus size={14} />} onClick={() => router.push(`${base}/new`)}>جدید</Button>}
          </div>
        } />
    </div>
  );
}
