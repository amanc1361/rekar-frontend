'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Ban, Pencil, Printer } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { formatDate } from '@/lib/utils/format';
import { cancelVoucherAction } from '../core/actions';
import { CHEQUE_STATUS_LABEL, METHOD_LABEL, VOUCHER_LABEL, type Voucher } from '../core/types';
import { money, ReasonDialog } from '../core/ui';
import { VoucherPrint } from '../core/print';
import { requestPrint } from '@/components/print/sheet/PrintSheet';

export function VoucherView({ tenantId, voucher: v, canCancel, canEdit, company }: { tenantId: string; voucher: Voucher; canCancel: boolean; canEdit: boolean; company: string }) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const title = VOUCHER_LABEL[v.kind];
  const cancel = (reason: string) => start(async () => {
    setError(null);
    const r = await cancelVoucherAction(v.kind, tenantId, v.id, reason);
    if (r.status === 'error') return setError(r.message);
    setCancelling(false);
    router.refresh();
  });
  const dir = v.kind === 'receipt' ? 'received' : 'issued';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          {v.status === 'posted' ? <Badge variant="success">ثبت‌شده</Badge> : <Badge variant="danger">ابطال‌شده</Badge>}
          {v.journal_voucher_id && (
            <Link href={`/tenants/${tenantId}/accounting/journal/${v.journal_voucher_id}`} className="text-sm text-[var(--color-brand-600,#4f46e5)] hover:underline">
              سند حسابداری {v.journal_number?.toLocaleString('fa-IR')} ({v.journal_status === 'final' ? 'قطعی' : v.journal_status === 'voided' ? 'باطل' : 'موقت'})
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          {canEdit && v.status === 'posted' && v.journal_status !== 'final' && !v.register_shift_id &&
            <Link href={`/tenants/${tenantId}/treasury/vouchers/${v.kind}/${v.id}/edit`}><Button variant="outline" iconStart={<Pencil size={14} />}>ویرایش</Button></Link>}
          <Button variant="outline" iconStart={<Printer size={14} />} onClick={requestPrint}>چاپ</Button>
          {canCancel && v.status === 'posted' && <Button variant="danger" iconStart={<Ban size={14} />} onClick={() => setCancelling(true)}>ابطال</Button>}
        </div>
      </div>
      {v.status === 'cancelled' && <Alert variant="warning">این قبض در {formatDate(v.cancelled_at ?? '')} ابطال شده است: {v.cancel_reason}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      {!!v.allocations?.length && <Alert variant={v.status === 'posted' ? 'success' : 'warning'}>{v.status === 'posted' ? 'تخصیص قبض:' : 'تخصیص‌های این قبض با ابطال آزاد شده‌اند:'} {v.allocations.map((a) => <Link key={a.invoice_id} className="ms-2 underline" href={`/tenants/${tenantId}/store/invoices/${a.invoice_kind}/${a.invoice_id}`}>فاکتور {a.invoice_number.toLocaleString('fa-IR')}، {money(a.amount)} ریال</Link>)}</Alert>}

      <div className="rounded-lg border border-[var(--border-primary)] p-5 print:border-0 print:p-0">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-primary)] pb-3">
          <div>
            <div className="text-xs text-[var(--text-tertiary)]">{company}</div>
            <h2 className="text-lg font-bold">{title} شماره {v.voucher_number.toLocaleString('fa-IR')}</h2>
          </div>
          <div className="text-sm">تاریخ: <b>{formatDate(v.voucher_date)}</b></div>
        </div>
        <div className="mb-4 grid gap-2 text-sm md:grid-cols-3">
          <div>{v.kind === 'receipt' ? 'دریافت از' : 'پرداخت به'}: <b>{v.party_code} — {v.party_name}</b></div>
          <div>مبلغ کل: <b>{money(v.total_amount)} ریال</b></div>
          {v.description && <div>شرح: {v.description}</div>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
              <tr>{['ردیف', 'روش', 'حساب', 'چک', 'سررسید', 'وضعیت چک', 'شماره پیگیری', 'مبلغ'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {v.lines?.map((l) => (
                <tr key={l.line_no} className="border-t border-[var(--border-primary)]">
                  <td className="px-3 py-2">{l.line_no.toLocaleString('fa-IR')}</td>
                  <td className="px-3 py-2">{METHOD_LABEL[l.method]}</td>
                  <td className="px-3 py-2">{l.account_title}</td>
                  <td className="px-3 py-2">
                    {l.cheque_id ? <Link className="hover:underline" href={`/tenants/${tenantId}/treasury/cheques/${l.method === 'cheque_spend' ? 'received' : dir}/${l.cheque_id}`}>
                      {l.cheque_number}{l.cheque_bank ? ` — ${l.cheque_bank}` : ''}</Link> : ''}
                  </td>
                  <td className="px-3 py-2">{l.cheque_due_date ? formatDate(l.cheque_due_date) : ''}</td>
                  <td className="px-3 py-2">{l.cheque_status ? CHEQUE_STATUS_LABEL[l.cheque_status] ?? l.cheque_status : ''}</td>
                  <td className="px-3 py-2" dir="ltr">{l.reference}</td>
                  <td className="px-3 py-2 text-end">{money(l.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-[var(--border-primary)] font-semibold"><td colSpan={7} className="px-3 py-2">جمع</td><td className="px-3 py-2 text-end">{money(v.total_amount)}</td></tr></tfoot>
          </table>
        </div>
        <div className="mt-10 hidden grid-cols-2 gap-8 text-center text-sm print:grid">
          <div>امضای {v.kind === 'receipt' ? 'دریافت‌کننده' : 'پرداخت‌کننده'}</div><div>امضای {v.kind === 'receipt' ? 'پرداخت‌کننده' : 'گیرنده'}</div>
        </div>
      </div>
      {cancelling && (
        <ReasonDialog title={`ابطال ${title}`} actionLabel="ابطال قبض" pending={pending} error={error} onClose={() => setCancelling(false)} onConfirm={cancel}
          description="اثر حسابداری قبض باطل (سند موقت) یا معکوس (سند قطعی) می‌شود؛ چک‌های دریافتی/صادره‌ی قبض ابطال و چک خرج‌شده نزد صندوق برمی‌گردد. اگر چکی عملیات بعدی داشته باشد، ابطال ممکن نیست." />
      )}
      <VoucherPrint v={v} companyName={company} />
    </div>
  );
}
