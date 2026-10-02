'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Copy, Eye, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { deleteInvoiceAction, listInvoicesAction } from './actions';
import type { Invoice, InvoiceKind, Settlement } from './types';
import { KIND, SETTLEMENT_LABEL, TAX_STATUS_LABEL } from './types';

const money = (v: string) => Number(v).toLocaleString('fa-IR');
const iconBtn = 'flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]';

/** فهرست فاکتورها (خرید/فروش): جست‌وجو، فیلتر ستون‌ها، صفحه‌بندی سمت سرور */
export function InvoicesList({ kind, tenantId }: { kind: InvoiceKind; tenantId: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const fetchPage = useCallback((p: ListParams) => listInvoicesAction(kind, tenantId, p), [kind, tenantId]);
  const base = `/tenants/${tenantId}/store/invoices/${kind}`;

  const remove = async (inv: Invoice) => {
    if (!await confirmAction(`${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')} همراه ${KIND[kind].stockDoc} و سند حسابداری‌اش حذف شود؟`, { danger: true })) return;
    start(async () => {
      const r = await deleteInvoiceAction(kind, tenantId, inv.id);
      if (r.status === 'error') return setMsg(r.message);
      setMsg(null);
      setRefresh((n) => n + 1);
    });
  };

  const columns: ServerColumn<Invoice>[] = [
    { key: 'invoice_number', header: 'شماره', kind: 'number', width: '6rem',
      render: (v) => <Link href={`${base}/${v.id}`} className="font-medium tabular-nums hover:underline">{v.invoice_number.toLocaleString('fa-IR')}</Link> },
    { key: 'invoice_date', header: 'تاریخ', kind: 'date', width: '7rem', render: (v) => formatDate(v.invoice_date), value: (v) => formatDate(v.invoice_date) },
    ...(kind === 'purchase' ? [{ key: 'supplier_invoice_number', header: 'شماره فاکتور فروشنده', width: '9rem', render: (v: Invoice) => <span dir="ltr">{v.supplier_invoice_number || '—'}</span> }] : []),
    { key: 'party_name', header: 'طرف حساب', width: '14rem',
      render: (v) => <span>{v.party_name} <span className="text-xs text-[var(--text-tertiary)]">({v.party_code})</span></span> },
    { key: 'settlement_type', header: 'نوع تسویه', kind: 'enum', width: '7rem',
      options: (Object.keys(SETTLEMENT_LABEL) as Settlement[]).map((s) => ({ value: s, label: SETTLEMENT_LABEL[s] })),
      render: (v) => <Badge variant={v.settlement_type === 'credit' ? 'warning' : 'default'} size="sm">{SETTLEMENT_LABEL[v.settlement_type]}</Badge>,
      value: (v) => SETTLEMENT_LABEL[v.settlement_type] },
    { key: 'vat_enabled', header: 'ارزش افزوده', kind: 'enum', width: '6rem', options: [{ value: 'yes', label: 'دارد' }, { value: 'no', label: 'ندارد' }],
      render: (v) => (v.vat_enabled ? 'دارد' : '—'), value: (v) => (v.vat_enabled ? 'دارد' : 'ندارد') },
    { key: 'final_amount', header: 'مبلغ نهایی', kind: 'number', align: 'end', width: '9rem',
      render: (v) => <span className="font-medium tabular-nums">{money(v.final_amount)}</span> },
    ...(kind === 'sale' ? [{ key: 'tax_status', header: 'سامانه مودیان', kind: 'enum' as const, width: '8rem',
      options: Object.entries(TAX_STATUS_LABEL).map(([value, label]) => ({ value, label })),
      render: (v: Invoice) => (v.tax_status ? <Badge variant={v.tax_status === 'accepted' || v.tax_status === 'submitted' ? 'success' : v.tax_status === 'send_error' || v.tax_status === 'rejected' ? 'danger' : 'default'} size="sm">{TAX_STATUS_LABEL[v.tax_status]}</Badge> : '—'),
      value: (v: Invoice) => TAX_STATUS_LABEL[v.tax_status || 'none'] }] : []),
    { key: 'line_count', header: 'ردیف', kind: 'number', align: 'center', width: '4rem', filterable: false, render: (v) => v.line_count.toLocaleString('fa-IR') },
    { key: 'actions', header: '', sortable: false, filterable: false, width: '10rem', value: () => '',
      render: (v) => (
        <div className="flex items-center gap-0.5">
          <Link href={`${base}/${v.id}`} className={iconBtn} title="مشاهده" aria-label="مشاهده"><Eye size={14} /></Link>
          <Link href={`${base}/${v.id}/edit`} className={iconBtn} title="ویرایش" aria-label="ویرایش"><Pencil size={14} /></Link>
          <Link href={`${base}/new?copy=${v.id}`} className={iconBtn} title="کپی" aria-label="کپی"><Copy size={14} /></Link>
          <Link href={`${base}/${v.id}/print`} className={iconBtn} title="چاپ" aria-label="چاپ"><Printer size={14} /></Link>
          <button type="button" className={`${iconBtn} hover:text-[var(--danger)]`} title="حذف" aria-label="حذف" disabled={pending} onClick={() => remove(v)}><Trash2 size={14} /></button>
        </div>
      ) },
  ];

  return (
    <div className="space-y-3">
      {msg && <Alert variant="danger">{msg}</Alert>}
      <ServerDataTable<Invoice>
        key={refresh}
        title={KIND[kind].plural}
        columns={columns}
        fetchPage={fetchPage}
        rowKey={(v) => v.id}
        defaultSort="invoice_number"
        defaultDir="desc"
        extra={{ q: search }}
        emptyText={`${KIND[kind].title}ی ثبت نشده است`}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-72">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <input className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm" value={q}
                onChange={(e) => setQ(e.target.value)} placeholder={kind === 'purchase' ? 'شماره، شماره فروشنده، نام یا کد طرف حساب' : 'شماره، نام یا کد طرف حساب'} aria-label="جست‌وجو" />
            </div>
            <Button type="button" variant="primary" size="sm" iconStart={<Plus size={14} />} onClick={() => router.push(`${base}/new`)}>جدید</Button>
          </div>
        }
      />
    </div>
  );
}
