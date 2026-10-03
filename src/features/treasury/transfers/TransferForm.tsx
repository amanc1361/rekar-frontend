'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { todayIsoDate } from '@/lib/utils/jalali';
import { createTransferAction } from '../core/actions';
import type { AccountKind, CashAccount } from '../core/types';
import { AccountSelect, AmountInput, money } from '../core/ui';

const ALL: AccountKind[] = ['bank', 'cash', 'petty'];

export function TransferForm({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [src, setSrc] = useState<CashAccount | null>(null);
  const [dst, setDst] = useState<CashAccount | null>(null);
  const [f, setF] = useState({ date: todayIsoDate(), amount: '', fee: '', reference: '', description: '' });
  const [error, setError] = useState<string | null>(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();
  const out = (Number(f.amount) || 0) + (Number(f.fee) || 0);
  const short = src && out > Number(src.balance);
  const submit = () => start(async () => {
    setError(null);
    const r = await createTransferAction(tenantId, { client_request_id: requestId, transfer_date: f.date, source_account_id: src!.id, dest_account_id: dst!.id,
      amount: f.amount || '0', fee: f.fee || '0', reference: f.reference, description: f.description });
    if (r.status === 'error') return setError(r.message);
    router.push(`/tenants/${tenantId}/treasury/internal-transfers/${r.data.id}`);
  });
  return (
    <div className="max-w-3xl space-y-4">
      <div className="grid gap-4 rounded-lg border border-[var(--border-primary)] p-4 md:grid-cols-2">
        <FormField label="حساب مبدأ" htmlFor="t_src" required>
          <AccountSelect id="t_src" tenantId={tenantId} kinds={ALL} value={src?.id ?? null} exclude={dst?.id} onChange={(_, a) => setSrc(a)} label="حساب مبدأ" />
        </FormField>
        <FormField label="حساب مقصد" htmlFor="t_dst" required>
          <AccountSelect id="t_dst" tenantId={tenantId} kinds={ALL} value={dst?.id ?? null} exclude={src?.id} onChange={(_, a) => setDst(a)} label="حساب مقصد" />
        </FormField>
        <FormField label="مبلغ انتقال (ریال)" htmlFor="t_amount" required><AmountInput id="t_amount" value={f.amount} onChange={(v) => setF({ ...f, amount: v })} /></FormField>
        <FormField label="کارمزد (ریال)" htmlFor="t_fee"><AmountInput id="t_fee" value={f.fee} onChange={(v) => setF({ ...f, fee: v })} /></FormField>
        <FormField label="تاریخ" htmlFor="t_date" required><JalaliDateInput id="t_date" value={f.date} onChange={(v) => setF({ ...f, date: v })} /></FormField>
        <FormField label="شماره پیگیری" htmlFor="t_ref"><Input id="t_ref" dir="ltr" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></FormField>
        <FormField label="توضیحات" htmlFor="t_desc" className="md:col-span-2"><Input id="t_desc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></FormField>
      </div>
      {src && (
        <div className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-sm">
          مانده‌ی مبدأ: <b>{money(src.balance)}</b> — برداشت از مبدأ (مبلغ + کارمزد): <b>{money(out)}</b>
          {short && <span className="ms-2 text-[var(--warning,#d97706)]">موجودی مبدأ کافی نیست؛ انتقال ثبت می‌شود ولی مانده‌ی مبدأ منفی خواهد شد.</span>}
        </div>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
        <Button variant="primary" loading={pending} onClick={submit} disabled={!src || !dst || !(Number(f.amount) > 0)}>ثبت انتقال وجه داخلی</Button>
      </div>
    </div>
  );
}
