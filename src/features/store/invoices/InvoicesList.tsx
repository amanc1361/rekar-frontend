'use client';

import { useStorePath } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Copy, Eye, FileOutput, Paperclip, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { deleteInvoiceAction, listInvoicesAction } from './actions';
import type { Invoice, InvoiceKind, Settlement } from './types';
import { InvoiceAttachmentPreview } from './InvoiceAttachmentPreview';
import { KIND, SETTLEMENT_LABEL, TAX_STATUS_LABEL } from './types';

const money = (v: string) => Number(v).toLocaleString('fa-IR');
const iconBtn = 'flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]';

/** فهرست فاکتورها (خرید/فروش): جست‌وجو، فیلتر ستون‌ها، صفحه‌بندی سمت سرور */
const CONVERTED_MSG = 'این پیش‌فاکتور به فاکتور فروش تبدیل شده است و فقط قابل مشاهده و چاپ است';

export function InvoicesList({ kind, tenantId }: { kind: InvoiceKind; tenantId: string }) {
  const storePath = useStorePath(tenantId);
  const { can } = usePermissions();
  const canCreate = can(`store:${kind}:create`);
  const canUpdate = can(`store:${kind}:update`);
  const canDelete = can(`store:${kind}:delete`);
  const canConvert = kind === 'proforma' && can('store:proforma:convert') && can('store:sale:create');
  const router = useRouter();
  const [attachment, setAttachment] = useState<Invoice | null>(null);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const fetchPage = useCallback((p: ListParams) => listInvoicesAction(kind, tenantId, p), [kind, tenantId]);
  const base = storePath(`invoices/${kind}`);

  // تبدیل: فقط فرم فاکتور فروش با داده‌ی پیش‌فاکتور باز می‌شود (بدون هیچ ثبت)؛ منقضی ← هشدار و تأیید
  const convertProforma = async (v: Invoice) => {
    if (v.expired && !await confirmAction('اعتبار این پیش‌فاکتور منقضی شده است.\nآیا همچنان می‌خواهید آن را به فاکتور فروش تبدیل کنید؟')) return;
    router.push(storePath(`invoices/sale/new?proforma=${v.id}`));
  };
  const remove = async (inv: Invoice) => {
    if (!await confirmAction(kind === 'proforma' ? `پیش‌فاکتور شماره ${inv.invoice_number.toLocaleString('fa-IR')} حذف شود؟` : `${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')} همراه ${KIND[kind].stockDoc} و سند حسابداری‌اش حذف شود؟`, { danger: true })) return;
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
    { key: 'invoice_date', header: 'تاریخ', kind: 'date', width: '9rem', rangeFilterLayout: 'column', render: (v) => formatDate(v.invoice_date), value: (v) => formatDate(v.invoice_date) },
    ...(kind !== 'proforma' ? [{ key: 'due_date', header: 'سررسید', kind: 'date' as const, width: '9rem', rangeFilterLayout: 'column' as const, render: (v: Invoice) => v.due_date ? formatDate(v.due_date) : '—', value: (v: Invoice) => v.due_date ? formatDate(v.due_date) : '' }] : []),
    ...(kind === 'purchase' ? [{ key: 'supplier_invoice_number', header: 'شماره فاکتور فروشنده', width: '7rem', render: (v: Invoice) => <span dir="ltr">{v.supplier_invoice_number || '—'}</span> }] : []),
    { key: 'party_name', header: 'طرف حساب', width: '11rem',
      render: (v) => <span>{v.party_name} <span className="text-xs text-[var(--text-tertiary)]">({v.party_code})</span></span> },
    { key: 'settlement_type', header: 'نوع تسویه', kind: 'enum', width: '7rem',
      options: (Object.keys(SETTLEMENT_LABEL) as Settlement[]).map((s) => ({ value: s, label: SETTLEMENT_LABEL[s] })),
      render: (v) => <Badge variant={v.settlement_type === 'credit' ? 'warning' : 'default'} size="sm">{SETTLEMENT_LABEL[v.settlement_type]}</Badge>,
      value: (v) => SETTLEMENT_LABEL[v.settlement_type] },
    { key: 'vat_enabled', header: 'ارزش افزوده', kind: 'enum', width: '6rem', options: [{ value: 'yes', label: 'دارد' }, { value: 'no', label: 'ندارد' }],
      render: (v) => (v.vat_enabled ? 'دارد' : '—'), value: (v) => (v.vat_enabled ? 'دارد' : 'ندارد') },
    { key: 'final_amount', header: 'مبلغ نهایی', kind: 'number', align: 'end', width: '9rem',
      render: (v) => <span className="font-medium tabular-nums">{money(v.final_amount)}</span> },
    ...(kind !== 'proforma' ? [
      { key: 'outstanding_amount', header: 'مانده', align: 'end' as const, width: '8rem', sortable: false, filterable: false,
        render: (v: Invoice) => <span className="font-medium tabular-nums">{money(v.outstanding_amount)}</span> },
      { key: 'payment_status', header: 'وضعیت تسویه', width: '7rem', sortable: false, filterable: false,
        render: (v: Invoice) => <Badge variant={v.payment_status === 'paid' || v.payment_status === 'returned' ? 'success' : v.payment_status === 'partial' ? 'warning' : 'default'} size="sm">
          {v.payment_status === 'returned' ? 'برگشت کامل' : v.payment_status === 'paid' ? 'تسویه‌شده' : v.payment_status === 'partial' ? 'جزئی' : 'تسویه‌نشده'}
        </Badge> },
    ] : []),
    ...(kind === 'sale' ? [{ key: 'tax_status', header: 'سامانه مودیان', kind: 'enum' as const, width: '8rem',
      options: Object.entries(TAX_STATUS_LABEL).map(([value, label]) => ({ value, label })),
      render: (v: Invoice) => (v.tax_status ? <Badge variant={v.tax_status === 'accepted' || v.tax_status === 'submitted' ? 'success' : v.tax_status === 'send_error' || v.tax_status === 'rejected' ? 'danger' : 'default'} size="sm">{TAX_STATUS_LABEL[v.tax_status]}</Badge> : '—'),
      value: (v: Invoice) => TAX_STATUS_LABEL[v.tax_status || 'none'] }] : []),
    ...(kind === 'proforma' ? [
      { key: 'valid_until', header: 'معتبر تا', kind: 'date' as const, width: '9rem', rangeFilterLayout: 'column' as const, render: (v: Invoice) => formatDate(v.valid_until ?? ''), value: (v: Invoice) => formatDate(v.valid_until ?? '') },
      { key: 'validity', header: 'اعتبار', kind: 'enum' as const, width: '6rem', options: [{ value: 'valid', label: 'معتبر' }, { value: 'expired', label: 'منقضی‌شده' }],
        render: (v: Invoice) => <Badge variant={v.expired ? 'warning' : 'success'} size="sm">{v.expired ? 'منقضی‌شده' : 'معتبر'}</Badge>, value: (v: Invoice) => (v.expired ? 'منقضی‌شده' : 'معتبر') },
      { key: 'converted', header: 'فاکتور فروش', kind: 'enum' as const, width: '7rem', options: [{ value: 'yes', label: 'تبدیل‌شده' }, { value: 'no', label: 'تبدیل‌نشده' }],
        render: (v: Invoice) => (v.converted_sale_id
          ? <Link href={storePath(`invoices/sale/${v.converted_sale_id}`)} className="tabular-nums hover:underline">{(v.converted_sale_number ?? 0).toLocaleString('fa-IR')}</Link> : '—'),
        value: (v: Invoice) => (v.converted_sale_number ? String(v.converted_sale_number) : '') },
    ] : []),
    { key: 'line_count', header: 'ردیف', kind: 'number', align: 'center', width: '4rem', filterable: false, render: (v) => v.line_count.toLocaleString('fa-IR') },
    { key: 'actions', header: '', sortable: false, filterable: false, width: kind === 'proforma' ? '14rem' : '12rem', value: () => '',
      render: (v) => (
        <div className="flex items-center gap-0.5">
          {v.attachment_name && <button type="button" className={iconBtn} title={`مشاهده پیوست: ${v.attachment_name}`} aria-label="مشاهده پیوست" onClick={() => setAttachment(v)}><Paperclip size={14} /></button>}
          <Link href={`${base}/${v.id}`} className={iconBtn} title="مشاهده" aria-label="مشاهده"><Eye size={14} /></Link>
          {v.converted_sale_id || !canUpdate
            ? <span className={`${iconBtn} opacity-40`} title={CONVERTED_MSG}><Pencil size={14} /></span>
            : <Link href={`${base}/${v.id}/edit`} className={iconBtn} title="ویرایش" aria-label="ویرایش"><Pencil size={14} /></Link>}
          {canCreate && <Link href={`${base}/new?copy=${v.id}`} className={iconBtn} title="کپی" aria-label="کپی"><Copy size={14} /></Link>}
          <Link href={`${base}/${v.id}/print`} className={iconBtn} title="چاپ" aria-label="چاپ"><Printer size={14} /></Link>
          {canDelete && <button type="button" className={`${iconBtn} hover:text-[var(--danger)] disabled:opacity-40`} title={v.converted_sale_id ? CONVERTED_MSG : 'حذف'} aria-label="حذف"
            disabled={pending || !!v.converted_sale_id} onClick={() => remove(v)}><Trash2 size={14} /></button>
          }
          {canConvert && (
            <button type="button" className={`${iconBtn} disabled:opacity-40`} aria-label="تبدیل به فاکتور فروش"
              title={v.converted_sale_id ? `تبدیل شده به فاکتور فروش ${(v.converted_sale_number ?? 0).toLocaleString('fa-IR')}` : 'تبدیل به فاکتور فروش'}
              disabled={!!v.converted_sale_id} onClick={() => convertProforma(v)}><FileOutput size={14} /></button>
          )}
        </div>
      ) },
  ];

  return (
    <div className="space-y-3">
      {attachment && <InvoiceAttachmentPreview key={attachment.id} kind={kind} tenantId={tenantId} invoice={attachment} onClose={() => setAttachment(null)} />}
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
        filterLayout="panel"
        emptyText={`${KIND[kind].title}ی ثبت نشده است`}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-72">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <input className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm" value={q}
                onChange={(e) => setQ(e.target.value)} placeholder={kind === 'purchase' ? 'شماره، شماره فروشنده، نام یا کد طرف حساب' : 'شماره، نام یا کد طرف حساب'} aria-label="جست‌وجو" />
            </div>
            {canCreate && <Button type="button" variant="primary" size="sm" iconStart={<Plus size={14} />} onClick={() => router.push(`${base}/new`)}>جدید</Button>}
          </div>
        }
      />
    </div>
  );
}
