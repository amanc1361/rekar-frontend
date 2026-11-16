'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Ban, CheckCircle2, FileText, Pencil, Printer, Trash2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { TransactionPrint } from './TransactionPrint';
import { requestPrint } from '@/components/print/sheet/PrintSheet';
import { cancelTransactionAction, deleteTransactionAction, finalizeTransactionAction } from './actions';
import type { Transaction } from './types';
import { DIRECTION_LABEL, STATUS_LABEL } from './types';

const fmt = (s?: string) => (s === undefined || s === '' ? '—' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));
const date = (s: string | null) => (s ? new Date(s).toLocaleDateString('fa-IR') : '');

const STATUS_CLS = {
  draft: 'bg-[var(--warning)]/15 text-[var(--warning)]',
  finalized: 'bg-[var(--success)]/15 text-[var(--success)]',
  cancelled: 'bg-[var(--danger)]/15 text-[var(--danger)]',
} as const;

/** جزئیات رسید یا حواله — عملیات بر اساس وضعیت */
export function TransactionDetail({ tenantId, tx, companyName, initialError }: { tenantId: string; tx: Transaction; companyName: string; initialError?: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/inventory/documents`;
  const money = tx.total_cost !== undefined;
  const lines = tx.lines ?? [];
  const showBatch = lines.some((l) => l.tracking_type === 'batch');
  const showSerial = lines.some((l) => l.tracking_type === 'serial');
  const isTransferReceipt = tx.direction === 'receipt' && tx.paired_transaction_id !== null;

  const act = (fn: () => Promise<{ status: string; message?: string }>, after?: () => void) => start(async () => {
    setError(null);
    const r = await fn();
    if (r.status === 'error') return setError(r.message ?? 'خطا');
    after?.();
    router.refresh();
  });

  return (
    <>
    <TransactionPrint tx={tx} companyName={companyName} />
    <div className="space-y-5 print:hidden">
      {error && (
        <Alert variant="danger">
          <p className="font-medium">سند قطعی نشد و هیچ اثری روی موجودی یا حسابداری نگذاشت:</p>
          <p className="mt-1">{error}</p>
        </Alert>
      )}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold">{DIRECTION_LABEL[tx.direction]} {tx.type_title}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CLS[tx.status]}`}>{STATUS_LABEL[tx.status]}</span>
          </div>
          <p className="text-[var(--text-secondary)]">
            شماره {fmt(String(tx.transaction_number))} — {date(tx.document_date)} — انبار {tx.warehouse_name}
            {tx.destination_warehouse_name && <> ← انبار مقصد {tx.destination_warehouse_name}</>}
            {tx.counterparty_name && <> — طرف مقابل: {tx.counterparty_name}</>}
            {tx.project_name && <> — پروژه: {tx.project_name}</>}
            {tx.cost_center_name && <> — مرکز هزینه: {tx.cost_center_name}</>}
          </p>
          {tx.description && <p>{tx.description}</p>}
          {tx.status === 'cancelled' && <p className="text-[var(--danger)]">باطل‌شده در {date(tx.cancelled_at)}: {tx.cancel_reason}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" iconStart={<Printer size={14} />} onClick={requestPrint}>چاپ</Button>
          {tx.paired_transaction_id && (
            <Link href={`${base}/${tx.paired_transaction_id}`} className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--bg-secondary)]">
              {tx.direction === 'issue' ? 'رسید انبار مقصد' : 'حواله‌ی انتقال'}
            </Link>
          )}
          {tx.voucher_id && (
            <Link href={`/tenants/${tenantId}/accounting/journal/${tx.voucher_id}`}
              className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--bg-secondary)]">
              <FileText size={14} /> سند حسابداری
            </Link>
          )}
          {tx.status === 'draft' && (
            <>
              <Link href={`${base}/${tx.id}/edit`} className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--bg-secondary)]">
                <Pencil size={14} /> ویرایش
              </Link>
              <Button type="button" variant="primary" iconStart={<CheckCircle2 size={14} />} loading={pending}
                onClick={() => act(() => finalizeTransactionAction(tenantId, tx.id))}>قطعی‌سازی</Button>
            </>
          )}
          {tx.status === 'finalized' && !(tx.direction === 'receipt' && tx.paired_transaction_id) && (
            <Link href={`${base}/${tx.id}/edit`} className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--bg-secondary)]">
              <Pencil size={14} /> ویرایش
            </Link>
          )}
          {tx.status === 'finalized' && (
            <Button type="button" variant="ghost" iconStart={<Ban size={14} />} disabled={pending} onClick={() => setCancelling(true)}>ابطال</Button>
          )}
          {tx.is_manual && !isTransferReceipt && (
            <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} disabled={pending}
              onClick={async () => (await confirmAction(
                tx.status === 'draft'
                  ? 'این پیش‌نویس رسید یا حواله انبار حذف شود؟'
                  : 'این رسید یا حواله انبار حذف شود؟ اثر موجودی و سند حسابداری غیردائم مرتبط نیز حذف می‌شود.',
                { danger: true, confirmLabel: 'حذف' },
              )) && act(() => deleteTransactionAction(tenantId, tx.id), () => router.push(base))}>حذف</Button>
          )}
        </div>
      </section>

      {cancelling && (
        <section className="space-y-3 rounded-xl border border-[var(--danger)]/40 p-5">
          <p className="text-sm">ابطال، اثر این سند را از موجودی برمی‌گرداند و سند حسابداری موقتش را باطل می‌کند. اگر سند حسابداری قطعی شده باشد، ابطال ممکن نیست؛ برای اصلاح، سند اصلاحی ثبت کنید.</p>
          <input className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm" placeholder="دلیل ابطال"
            value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          <div className="flex gap-2">
            <Button type="button" variant="danger" loading={pending} disabled={!reason.trim()}
              onClick={() => act(() => cancelTransactionAction(tenantId, tx.id, reason.trim()), () => setCancelling(false))}>ابطال سند</Button>
            <Button type="button" variant="ghost" onClick={() => setCancelling(false)}>انصراف</Button>
          </div>
        </section>
      )}

      <section className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>
              {['#', 'کد', 'کالا', 'واحد', 'مقدار', 'به واحد اصلی', ...(money ? ['بهای واحد', 'مبلغ'] : []), ...(showBatch ? ['بچ'] : []), ...(showSerial ? ['سریال'] : [])]
                .map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-t border-[var(--border-primary)]">
                <td className="px-3 py-2 text-[var(--text-tertiary)]">{fmt(String(l.line_no))}</td>
                <td className="px-3 py-2 font-mono text-xs" dir="ltr">{l.product_code}</td>
                <td className="px-3 py-2">{l.product_name}{l.description && <p className="text-xs text-[var(--text-tertiary)]">{l.description}</p>}
                  {(l.receipt_specification_definitions ?? []).map((definition) => {
                    const value = l.receipt_specification_values?.[definition.id];
                    return value ? <p key={definition.id} className="text-xs text-[var(--text-tertiary)]">{definition.label}: {value}{definition.unit ? ` ${definition.unit}` : ''}</p> : null;
                  })}
                </td>
                <td className="px-3 py-2">{l.unit_name}</td>
                <td className="px-3 py-2 tabular-nums">{fmt(l.quantity)}</td>
                <td className="px-3 py-2 tabular-nums">{fmt(l.base_quantity)}</td>
                {money && <td className="px-3 py-2 tabular-nums">{tx.direction === 'issue' && tx.status === 'draft' ? '—' : fmt(l.unit_cost)}</td>}
                {money && <td className="px-3 py-2 tabular-nums">{tx.direction === 'issue' && tx.status === 'draft' ? '—' : fmt(l.total_cost)}</td>}
                {showBatch && <td className="px-3 py-2 text-xs">{l.batch_number}{l.expiration_date && <span className="text-[var(--text-tertiary)]"> — انقضا {date(l.expiration_date)}</span>}</td>}
                {showSerial && <td className="px-3 py-2 font-mono text-xs" dir="ltr">{l.serials.join(', ')}</td>}
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)]/50 font-medium">
            <tr>
              <td colSpan={5} className="px-3 py-2">جمع</td>
              <td className="px-3 py-2 tabular-nums">{fmt(tx.total_quantity)}</td>
              {money && <td />}
              {money && <td className="px-3 py-2 tabular-nums">{tx.direction === 'issue' && tx.status === 'draft' ? 'هنگام قطعی‌سازی' : fmt(tx.total_cost)}</td>}
              {showBatch && <td />}
              {showSerial && <td />}
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
    </>
  );
}
