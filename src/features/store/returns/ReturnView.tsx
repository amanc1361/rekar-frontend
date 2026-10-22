'use client';

import { useStorePath, useRetailWorkspace } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import Link from 'next/link';
import { ShareButton } from '@/features/docshare/ShareButton';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { TAX_STATUS_LABEL } from '@/features/store/invoices/types';
import { deleteReturnAction } from './actions';
import { ReturnDocument } from './ReturnDocument';
import type { Party } from '@/features/store/parties/types';
import { PrintControl } from '@/features/store/print/PrintControl';
import { returnPrintDoc } from '@/features/store/print/builders';
import type { PrintCompany } from '@/features/store/print/DocumentPrintSheets';
import type { Return, ReturnKind } from './types';
import { RETURN_KIND } from './types';

/** مشاهده‌ی فقط‌خواندنی برگشت + اسناد مرتبط (F6 ویرایش، F1 چاپ، F4 حذف، Esc بازگشت) */
export function ReturnView({ kind, tenantId, r, company, party }: { kind: ReturnKind; tenantId: string; r: Return; company: PrintCompany | null; party: Party | null }) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const { can } = usePermissions();
  const canUpdate = can(`store:${kind}:update`);
  const canDelete = can(`store:${kind}:delete`);
  const router = useRouter();
  const K = RETURN_KIND[kind];
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = storePath(`returns/${K.segment}`);
  const final = r.voucher?.status === 'final';
  const taxLocked = ['sending', 'submitted', 'accepted'].includes(r.tax_status);
  const lockReason = final ? 'سند حسابداری این برگشت قطعی است' : taxLocked ? 'این برگشت به سامانه مودیان ارسال شده است' : '';

  const remove = async () => {
    const message = retail
      ? `${K.title} شماره ${r.return_number.toLocaleString('fa-IR')} و اثر آن بر موجودی و حساب طرف معامله حذف شود؟`
      : `${K.title} شماره ${r.return_number.toLocaleString('fa-IR')} همراه ${K.stockDoc} و سند حسابداری‌اش حذف شود؟`;
    if (!await confirmAction(message, { danger: true })) return;
    start(async () => {
      const res = await deleteReturnAction(kind, tenantId, r.id);
      if (res.status === 'error') return setError(res.message);
      router.push(storePath(`invoices?tab=${K.segment}`));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" iconStart={<ArrowRight size={14} />} onClick={() => router.push(storePath(`invoices?tab=${K.segment}`))}>بازگشت</Button>
        <div className="flex-1" />
        {canUpdate && <Button type="button" variant="secondary" size="sm" iconStart={<Pencil size={14} />} disabled={!!lockReason} title={lockReason || undefined} onClick={() => router.push(`${base}/${r.id}/edit`)}>ویرایش</Button>}
        <PrintControl company={company} doc={returnPrintDoc(kind, r, party)} tenantId={tenantId} docType={kind === 'sale' ? 'sale_return' : 'purchase_return'} docId={r.id} />
          <ShareButton tenantId={tenantId} docType={kind === 'sale' ? 'sale_return' : 'purchase_return'} docId={r.id} title={`برگشت از ${kind === 'sale' ? 'فروش' : 'خرید'} شماره ${r.return_number.toLocaleString('fa-IR')}`} phone={party?.mobile || party?.phone || ''} />
        {canDelete && <Button type="button" variant="ghost" size="sm" iconStart={<Trash2 size={14} />} disabled={pending || !!lockReason} title={lockReason || undefined} onClick={remove}>حذف</Button>}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {lockReason && <Alert variant="info">{lockReason}؛ ویرایش و حذف عادی آن ممکن نیست.</Alert>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-primary)] px-4 py-3 text-sm">
        <span className="text-[var(--text-tertiary)]">اسناد مرتبط:</span>
        <Link href={storePath(`invoices/${kind}/${r.original_invoice_id}`)} className="hover:underline">{K.invoice} {r.original_invoice_number.toLocaleString('fa-IR')}</Link>
        {!retail && r.voucher && <Link href={`/tenants/${tenantId}/accounting/journal/${r.voucher.id}`} className="hover:underline">سند حسابداری {r.voucher.document_number.toLocaleString('fa-IR')}</Link>}
        {!retail && (r.stock_docs ?? []).map((d) => (
          <Link key={d.transaction_id} href={`/tenants/${tenantId}/inventory/documents/${d.transaction_id}`} className="hover:underline">{K.stockDoc} {d.number.toLocaleString('fa-IR')} ({d.warehouse_name})</Link>
        ))}
        {kind === 'sale' && r.tax_status && <Badge variant="default" size="sm">سامانه مودیان: {TAX_STATUS_LABEL[r.tax_status]}</Badge>}
      </div>
      <ReturnDocument kind={kind} r={r} />
    </div>
  );
}
