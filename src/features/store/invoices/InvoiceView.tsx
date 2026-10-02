'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, Copy, Paperclip, Pencil, Printer, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deleteInvoiceAction, downloadInvoiceAttachmentAction } from './actions';
import { InvoiceDocument } from './InvoiceDocument';
import type { Invoice, InvoiceKind } from './types';
import { KIND } from './types';

const VOUCHER_STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'default' }> = {
  final: { label: 'دائم', variant: 'success' }, temp: { label: 'موقت', variant: 'warning' }, draft: { label: 'پیش‌نویس', variant: 'default' },
};

/** مشاهده‌ی فقط‌خواندنی فاکتور + اسناد مرتبط و عملیات (F6 ویرایش، F5 کپی، F1 چاپ، F4 حذف، Esc بازگشت) */
export function InvoiceView({ kind, tenantId, inv }: { kind: InvoiceKind; tenantId: string; inv: Invoice }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/store/invoices`;
  const final = inv.voucher?.status === 'final';
  const taxLocked = ['sending', 'submitted', 'accepted'].includes(inv.tax_status ?? '');
  const locked = final || taxLocked;
  const lockReason = final ? 'سند حسابداری این فاکتور قطعی است' : 'این فاکتور به سامانه مودیان ارسال شده است';
  const docs = inv.receipts ?? inv.issues ?? [];

  const remove = async () => {
    if (!await confirmAction(`${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')} همراه ${KIND[kind].stockDoc} و سند حسابداری‌اش حذف شود؟`, { danger: true })) return;
    start(async () => {
      const r = await deleteInvoiceAction(kind, tenantId, inv.id);
      if (r.status === 'error') return setError(r.message);
      router.push(`${base}?tab=${kind}`);
      router.refresh();
    });
  };
  const download = () => start(async () => {
    const r = await downloadInvoiceAttachmentAction(kind, tenantId, inv.id);
    if (r.status === 'error') return setError(r.message);
    const bytes = Uint8Array.from(atob(r.data.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: r.data.type }));
    Object.assign(document.createElement('a'), { href: url, download: inv.attachment_name }).click();
    URL.revokeObjectURL(url);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" iconStart={<ArrowRight size={14} />} onClick={() => router.push(`${base}?tab=${kind}`)}>بازگشت</Button>
        <div className="flex-1" />
        <Button type="button" variant="secondary" size="sm" iconStart={<Pencil size={14} />} disabled={locked}
          title={locked ? lockReason : undefined} onClick={() => router.push(`${base}/${kind}/${inv.id}/edit`)}>ویرایش</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Copy size={14} />} onClick={() => router.push(`${base}/${kind}/new?copy=${inv.id}`)}>کپی</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} onClick={() => router.push(`${base}/${kind}/${inv.id}/print`)}>چاپ</Button>
        <Button type="button" variant="ghost" size="sm" iconStart={<Trash2 size={14} />} disabled={pending || locked}
          title={locked ? lockReason : undefined} onClick={remove}>حذف</Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {locked && <Alert variant="info">{lockReason}؛ ویرایش و حذف عادی آن ممکن نیست.</Alert>}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-primary)] px-4 py-3 text-sm">
        <span className="text-[var(--text-tertiary)]">اسناد مرتبط:</span>
        {inv.voucher
          ? <Link href={`/tenants/${tenantId}/accounting/journal/${inv.voucher.id}`} className="flex items-center gap-2 hover:underline">
              سند حسابداری {inv.voucher.document_number.toLocaleString('fa-IR')}
              <Badge variant={VOUCHER_STATUS[inv.voucher.status]?.variant ?? 'default'} size="sm">{VOUCHER_STATUS[inv.voucher.status]?.label ?? inv.voucher.status}</Badge>
            </Link>
          : <span className="text-[var(--text-tertiary)]">سند حسابداری —</span>}
        {docs.map((r) => (
          <Link key={r.transaction_id} href={`/tenants/${tenantId}/inventory/documents/${r.transaction_id}`} className="hover:underline">
            {KIND[kind].stockDoc} {r.number.toLocaleString('fa-IR')} ({r.warehouse_name}){r.cost && Number(r.cost) > 0 ? ` — بها ${Math.round(Number(r.cost)).toLocaleString('fa-IR')}` : ''}
          </Link>
        ))}
        {inv.attachment_name && (
          <button type="button" onClick={download} className="flex items-center gap-1 text-[var(--color-brand-600)] hover:underline" disabled={pending}>
            <Paperclip size={13} /> {inv.attachment_name}
          </button>
        )}
      </div>

      <InvoiceDocument kind={kind} inv={inv} />
    </div>
  );
}
