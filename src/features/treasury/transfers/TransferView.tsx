'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Ban, Printer } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { formatDate } from '@/lib/utils/format';
import { cancelTransferAction } from '../core/actions';
import { KIND_LABEL, type Transfer } from '../core/types';
import { money, ReasonDialog } from '../core/ui';
import { TransferPrint } from '../core/print';
import { requestPrint } from '@/components/print/sheet/PrintSheet';

export function TransferView({ tenantId, transfer: t, canCancel, company }: { tenantId: string; transfer: Transfer; canCancel: boolean; company: string }) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const cancel = (reason: string) => start(async () => {
    setError(null);
    const r = await cancelTransferAction(tenantId, t.id, reason);
    if (r.status === 'error') return setError(r.message);
    setCancelling(false);
    router.refresh();
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          {t.status === 'posted' ? <Badge variant="success">ثبت‌شده</Badge> : <Badge variant="danger">ابطال‌شده</Badge>}
          {t.journal_voucher_id && <Link className="text-sm text-[var(--color-brand-600,#4f46e5)] hover:underline" href={`/tenants/${tenantId}/accounting/journal/${t.journal_voucher_id}`}>سند حسابداری</Link>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" iconStart={<Printer size={14} />} onClick={requestPrint}>چاپ</Button>
          {canCancel && t.status === 'posted' && <Button variant="danger" iconStart={<Ban size={14} />} onClick={() => setCancelling(true)}>ابطال</Button>}
        </div>
      </div>
      {t.status === 'cancelled' && <Alert variant="warning">ابطال‌شده: {t.cancel_reason}</Alert>}
      <div className="rounded-lg border border-[var(--border-primary)] p-5 text-sm print:border-0">
        <div className="mb-4 flex justify-between border-b border-[var(--border-primary)] pb-3">
          <div><div className="text-xs text-[var(--text-tertiary)]">{company}</div><h2 className="text-lg font-bold">انتقال وجه داخلی شماره {t.transfer_number.toLocaleString('fa-IR')}</h2></div>
          <div>تاریخ: <b>{formatDate(t.transfer_date)}</b></div>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <div>از: <b>{t.source_title}</b> ({KIND_LABEL[t.source_kind]})</div>
          <div>به: <b>{t.dest_title}</b> ({KIND_LABEL[t.dest_kind]})</div>
          <div>مبلغ: <b>{money(t.amount)} ریال</b></div>
          <div>کارمزد: <b>{money(t.fee)} ریال</b></div>
          {t.reference && <div>شماره پیگیری: <b dir="ltr">{t.reference}</b></div>}
          {t.description && <div>توضیحات: {t.description}</div>}
          <div className="text-[var(--text-tertiary)]">ثبت: {t.user_name}</div>
        </div>
      </div>
      {error && !cancelling && <Alert variant="danger">{error}</Alert>}
      {cancelling && <ReasonDialog title="ابطال انتقال وجه داخلی" actionLabel="ابطال" pending={pending} error={error} onClose={() => setCancelling(false)} onConfirm={cancel}
        description="سند حسابداری انتقال باطل (موقت) یا معکوس (قطعی) می‌شود؛ انتقال حذف نمی‌شود." />}
      <TransferPrint t={t} companyName={company} />
    </div>
  );
}
