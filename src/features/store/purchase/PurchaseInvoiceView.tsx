'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, Copy, Paperclip, Pencil, Printer, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deletePurchaseInvoiceAction, downloadPurchaseAttachmentAction } from './actions';
import { PurchaseInvoiceDocument } from './PurchaseInvoiceDocument';
import type { PurchaseInvoice } from './types';

const VOUCHER_STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'default' }> = {
  final: { label: 'دائم', variant: 'success' }, temp: { label: 'موقت', variant: 'warning' }, draft: { label: 'پیش‌نویس', variant: 'default' },
};

/** مشاهده‌ی فقط‌خواندنی فاکتور خرید + اسناد مرتبط و عملیات (F6 ویرایش، F5 کپی، F1 چاپ، F4 حذف، Esc بازگشت) */
export function PurchaseInvoiceView({ tenantId, inv }: { tenantId: string; inv: PurchaseInvoice }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/store/invoices`;
  const final = inv.voucher?.status === 'final';

  const remove = async () => {
    if (!await confirmAction(`فاکتور خرید شماره ${inv.invoice_number.toLocaleString('fa-IR')} همراه رسید انبار و سند حسابداری‌اش حذف شود؟`, { danger: true })) return;
    start(async () => {
      const r = await deletePurchaseInvoiceAction(tenantId, inv.id);
      if (r.status === 'error') return setError(r.message);
      router.push(base);
      router.refresh();
    });
  };
  const download = () => start(async () => {
    const r = await downloadPurchaseAttachmentAction(tenantId, inv.id);
    if (r.status === 'error') return setError(r.message);
    const bytes = Uint8Array.from(atob(r.data.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: r.data.type }));
    Object.assign(document.createElement('a'), { href: url, download: inv.attachment_name }).click();
    URL.revokeObjectURL(url);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" iconStart={<ArrowRight size={14} />} onClick={() => router.push(base)}>بازگشت</Button>
        <div className="flex-1" />
        <Button type="button" variant="secondary" size="sm" iconStart={<Pencil size={14} />} disabled={final}
          title={final ? 'سند حسابداری این فاکتور قطعی است' : undefined} onClick={() => router.push(`${base}/purchase/${inv.id}/edit`)}>ویرایش</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Copy size={14} />} onClick={() => router.push(`${base}/purchase/new?copy=${inv.id}`)}>کپی</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} onClick={() => router.push(`${base}/purchase/${inv.id}/print`)}>چاپ</Button>
        <Button type="button" variant="ghost" size="sm" iconStart={<Trash2 size={14} />} disabled={pending || final}
          title={final ? 'این فاکتور دارای سند حسابداری قطعی است و امکان حذف آن وجود ندارد' : undefined} onClick={remove}>حذف</Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {final && <Alert variant="info">سند حسابداری این فاکتور قطعی شده است؛ ویرایش و حذف آن ممکن نیست.</Alert>}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-primary)] px-4 py-3 text-sm">
        <span className="text-[var(--text-tertiary)]">اسناد مرتبط:</span>
        {inv.voucher
          ? <Link href={`/tenants/${tenantId}/accounting/journal/${inv.voucher.id}`} className="flex items-center gap-2 hover:underline">
              سند حسابداری {inv.voucher.document_number.toLocaleString('fa-IR')}
              <Badge variant={VOUCHER_STATUS[inv.voucher.status]?.variant ?? 'default'} size="sm">{VOUCHER_STATUS[inv.voucher.status]?.label ?? inv.voucher.status}</Badge>
            </Link>
          : <span className="text-[var(--text-tertiary)]">سند حسابداری —</span>}
        {(inv.receipts ?? []).map((r) => (
          <Link key={r.transaction_id} href={`/tenants/${tenantId}/inventory/documents/${r.transaction_id}`} className="hover:underline">
            رسید انبار {r.number.toLocaleString('fa-IR')} ({r.warehouse_name})
          </Link>
        ))}
        {inv.attachment_name && (
          <button type="button" onClick={download} className="flex items-center gap-1 text-[var(--color-brand-600)] hover:underline" disabled={pending}>
            <Paperclip size={13} /> {inv.attachment_name}
          </button>
        )}
      </div>

      <PurchaseInvoiceDocument inv={inv} />
    </div>
  );
}
