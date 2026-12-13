'use client';

import { useStorePath, useRetailWorkspace } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import Link from 'next/link';
import { ShareButton } from '@/features/docshare/ShareButton';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, Copy, FileOutput, Paperclip, Pencil, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deleteInvoiceAction } from './actions';
import { InvoiceAttachmentPreview } from './InvoiceAttachmentPreview';
import { InvoiceDocument } from './InvoiceDocument';
import type { Party } from '@/features/store/parties/types';
import { PrintControl } from '@/features/store/print/PrintControl';
import { invoicePrintDoc } from '@/features/store/print/builders';
import type { PrintCompany } from '@/features/store/print/DocumentPrintSheets';
import type { Invoice, InvoiceKind } from './types';
import { KIND } from './types';

const VOUCHER_STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'default' }> = {
  final: { label: 'دائم', variant: 'success' }, temp: { label: 'موقت', variant: 'warning' }, draft: { label: 'پیش‌نویس', variant: 'default' },
};

/** مشاهده‌ی فقط‌خواندنی فاکتور + اسناد مرتبط و عملیات (F6 ویرایش، F5 کپی، F1 چاپ، F4 حذف، Esc بازگشت) */
export function InvoiceView({ kind, tenantId, inv, company, party, currentBalance }: {
  kind: InvoiceKind; tenantId: string; inv: Invoice; company: PrintCompany | null; party: Party | null; currentBalance: number | null;
}) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const { can } = usePermissions();
  const canCreate = can(`store:${kind}:create`);
  const canUpdate = can(`store:${kind}:update`);
  const canDelete = can(`store:${kind}:delete`);
  const canReturn = kind !== 'proforma' && can(`store:${kind}:create`);
  const canReceiveOrPay = kind === 'sale' ? can('treasury:receipt:create') : can('treasury:payment:create');
  const canConvert = can('store:proforma:convert') && can('store:sale:create');
  const router = useRouter();
  const [showAttachment, setShowAttachment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = storePath(`invoices`);
  const final = inv.voucher?.status === 'final';
  const taxLocked = ['sending', 'submitted', 'accepted'].includes(inv.tax_status ?? '');
  const converted = !!inv.converted_sale_id; // پیش‌فاکتور تبدیل‌شده: فقط مشاهده/چاپ
  const locked = final || taxLocked || converted;
  const lockReason = converted ? 'این پیش‌فاکتور به فاکتور فروش تبدیل شده است' : final ? 'سند حسابداری این فاکتور قطعی است' : 'این فاکتور به سامانه مودیان ارسال شده است';
  const docs = inv.receipts ?? inv.issues ?? [];

  // تبدیل: فقط فرم فاکتور فروش با داده‌ی پیش‌فاکتور باز می‌شود؛ ثبت با روند عادی فروش (منقضی ← هشدار و تأیید)
  const convert = async () => {
    if (inv.expired && !await confirmAction('اعتبار این پیش‌فاکتور منقضی شده است.\nآیا همچنان می‌خواهید آن را به فاکتور فروش تبدیل کنید؟')) return;
    router.push(`${base}/sale/new?proforma=${inv.id}`);
  };
  const remove = async () => {
    const message = kind === 'proforma'
      ? `پیش‌فاکتور شماره ${inv.invoice_number.toLocaleString('fa-IR')} حذف شود؟`
      : retail ? `${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')} و اثر آن بر موجودی و حساب طرف معامله حذف شود؟`
      : `${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')} همراه ${KIND[kind].stockDoc} و سند حسابداری‌اش حذف شود؟`;
    if (!await confirmAction(message, { danger: true })) return;
    start(async () => {
      const r = await deleteInvoiceAction(kind, tenantId, inv.id);
      if (r.status === 'error') return setError(r.message);
      router.push(`${base}?tab=${kind}`);
      router.refresh();
    });
  };


  return (
    <div className="space-y-4">
      {showAttachment && <InvoiceAttachmentPreview kind={kind} tenantId={tenantId} invoice={inv} onClose={() => setShowAttachment(false)} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" iconStart={<ArrowRight size={14} />} onClick={() => router.push(`${base}?tab=${kind}`)}>بازگشت</Button>
        <div className="flex-1" />
        {retail && canReturn && <Link className="rounded-lg border border-[var(--border-primary)] px-3 py-2 text-sm" href={storePath(`returns/${kind}-return/new?invoice=${inv.id}`)}>برگشت کالا از این فاکتور</Link>}
        {retail && kind !== 'proforma' && canReceiveOrPay && Number(inv.outstanding_amount) > 0 && <Link className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white" href={`/retail/${tenantId}/${kind === 'sale' ? 'receipts' : 'payments'}/new?${new URLSearchParams({ [kind]: inv.id })}`}>{kind === 'sale' ? 'دریافت از مشتری' : 'پرداخت به فروشنده'}</Link>}
        {canUpdate && <Button type="button" variant="secondary" size="sm" iconStart={<Pencil size={14} />} disabled={locked}
          title={locked ? lockReason : undefined} onClick={() => router.push(`${base}/${kind}/${inv.id}/edit`)}>ویرایش</Button>
        }
        {canCreate && <Button type="button" variant="secondary" size="sm" iconStart={<Copy size={14} />} onClick={() => router.push(`${base}/${kind}/new?copy=${inv.id}`)}>کپی</Button>}
        <PrintControl company={company} doc={invoicePrintDoc(kind, inv, party, currentBalance)} tenantId={tenantId} docType={kind} docId={inv.id} />
          <ShareButton tenantId={tenantId} docType={kind} docId={inv.id} title={`${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')}`} phone={party?.mobile || party?.phone || ''} />
        {kind === 'proforma' && canConvert && (converted
          ? <Button type="button" variant="primary" size="sm" iconStart={<FileOutput size={14} />} onClick={() => router.push(`${base}/sale/${inv.converted_sale_id}`)}>مشاهده فاکتور فروش</Button>
          : <Button type="button" variant="primary" size="sm" iconStart={<FileOutput size={14} />} onClick={convert}>تبدیل به فاکتور فروش</Button>)}
        {canDelete && <Button type="button" variant="ghost" size="sm" iconStart={<Trash2 size={14} />} disabled={pending || locked || inv.tax_status === 'voided'}
          title={locked ? lockReason : undefined} onClick={remove}>حذف</Button>}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {!locked && inv.tax_status === 'voided' && <Alert variant="info">ابطال مالیاتی پذیرفته شد. برای ارسال مجدد، همین فاکتور را ویرایش و با گزینه «ارسال به سامانه مودیان» ذخیره کنید. صورتحساب جدید در صف ارسال قرار می‌گیرد.</Alert>}
      {locked && <Alert variant="info">{lockReason}؛ ویرایش و حذف عادی آن ممکن نیست.</Alert>}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-primary)] px-4 py-3 text-sm">
        <span className="text-[var(--text-tertiary)]">{kind === 'proforma' ? 'وضعیت:' : 'اسناد مرتبط:'}</span>
        {kind === 'proforma' && <Badge variant={inv.expired ? 'warning' : 'success'} size="sm">{inv.expired ? 'منقضی‌شده' : 'معتبر'}</Badge>}
        {kind === 'proforma' && (converted
          ? <Link href={`${base}/sale/${inv.converted_sale_id}`} className="hover:underline">فاکتور فروش {(inv.converted_sale_number ?? 0).toLocaleString('fa-IR')}</Link>
          : <span className="text-[var(--text-tertiary)]">به فاکتور فروش تبدیل نشده — بدون اثر حسابداری، انباری و مالیاتی</span>)}
        {inv.source_proforma_id && (
          <Link href={`${base}/proforma/${inv.source_proforma_id}`} className="hover:underline">پیش‌فاکتور {(inv.source_proforma_number ?? 0).toLocaleString('fa-IR')}</Link>
        )}
        {kind !== 'proforma' && <span className="font-medium">{inv.payment_status === 'returned' ? 'بسته‌شده با برگشت کامل' : inv.payment_status === 'paid' ? 'تسویه‌شده' : inv.payment_status === 'partial' ? 'تسویه جزئی' : 'تسویه‌نشده'} — مانده {Number(inv.outstanding_amount).toLocaleString('fa-IR')} ریال</span>}
        {retail && kind !== 'proforma' ? <span>موجودی و حساب مشتری / فروشنده به‌روز شده است.</span> : kind === 'proforma' ? null : inv.voucher
          ? <Link href={`/tenants/${tenantId}/accounting/journal/${inv.voucher.id}`} className="flex items-center gap-2 hover:underline">
              سند حسابداری {inv.voucher.document_number.toLocaleString('fa-IR')}
              <Badge variant={VOUCHER_STATUS[inv.voucher.status]?.variant ?? 'default'} size="sm">{VOUCHER_STATUS[inv.voucher.status]?.label ?? inv.voucher.status}</Badge>
            </Link>
          : <span className="text-[var(--text-tertiary)]">سند حسابداری —</span>}
        {!retail && docs.map((r) => (
          <Link key={r.transaction_id} href={`/tenants/${tenantId}/inventory/documents/${r.transaction_id}`} className="hover:underline">
            {KIND[kind].stockDoc} {r.number.toLocaleString('fa-IR')} ({r.warehouse_name}){r.cost && Number(r.cost) > 0 ? ` — بها ${Math.round(Number(r.cost)).toLocaleString('fa-IR')}` : ''}
          </Link>
        ))}
        {inv.attachment_name && (
          <button type="button" onClick={() => setShowAttachment(true)} className="flex items-center gap-1 text-[var(--color-brand-600)] hover:underline" disabled={pending}>
            <Paperclip size={13} /> {inv.attachment_name}
          </button>
        )}
      </div>

      <InvoiceDocument kind={kind} inv={inv} />
    </div>
  );
}
