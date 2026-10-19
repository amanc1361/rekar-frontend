'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Undo2 } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { chequeOpAction, revertChequeAction } from '../core/actions';
import { CHEQUE_EVENT_LABEL, CHEQUE_OPS, CHEQUE_STATUS_LABEL, type Cheque } from '../core/types';
import { AccountSelect, Dialog, money, ReasonDialog } from '../core/ui';

const REVERTIBLE = new Set(['deposit', 'collect', 'bounce', 'clear']);

export function ChequeView({ tenantId, cheque: c, canOperate }: { tenantId: string; cheque: Cheque; canOperate: boolean }) {
  const router = useRouter();
  const [op, setOp] = useState<string | null>(null);
  const [form, setForm] = useState({ date: todayIsoDate(), account: c.cash_account_id as string | null, reason: '', description: '' });
  const [reverting, setReverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ops = Object.entries(CHEQUE_OPS[c.direction]).filter(([, o]) => o.from.includes(c.status));
  const lastOp = [...(c.events ?? [])].reverse().find((e) => e.event !== 'reminder');
  const rule = op ? CHEQUE_OPS[c.direction][op] : null;
  const run = () => start(async () => {
    if (!op) return;
    setError(null);
    const r = await chequeOpAction(c.direction, tenantId, c.id, op, { date: form.date, cash_account_id: rule?.needsBank ? form.account : null,
      reason: form.reason, description: form.description, version: c.version });
    if (r.status === 'error') return setError(r.message);
    setOp(null);
    router.refresh();
  });
  const revert = (reason: string) => start(async () => {
    setError(null);
    const r = await revertChequeAction(c.direction, tenantId, c.id, reason);
    if (r.status === 'error') return setError(r.message);
    setReverting(false);
    router.refresh();
  });
  const row = (label: string, value: React.ReactNode) => value ? <div><span className="text-[var(--text-tertiary)]">{label}: </span><b>{value}</b></div> : null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant={c.status === 'bounced' || c.status === 'cancelled' ? 'danger' : 'default'}>{CHEQUE_STATUS_LABEL[c.status]}</Badge>
        {canOperate && (
          <div className="flex flex-wrap gap-2">
            {ops.map(([key, o]) => <Button key={key} variant={key === 'bounce' ? 'danger' : 'primary'} onClick={() => { setError(null); setOp(key); }}>{o.label}</Button>)}
            {lastOp && REVERTIBLE.has(lastOp.event) && <Button variant="outline" iconStart={<Undo2 size={14} />} onClick={() => setReverting(true)}>برگشت آخرین عملیات</Button>}
          </div>
        )}
      </div>
      {error && !op && !reverting && <Alert variant="danger">{error}</Alert>}
      <div className="grid gap-2 rounded-lg border border-[var(--border-primary)] p-4 text-sm md:grid-cols-3">
        {row('شماره چک', c.cheque_number)}
        {row('شناسه‌ی صیادی', c.sayad_id)}
        {row('مبلغ', `${money(c.amount)} ریال`)}
        {row('سررسید', formatDate(c.due_date))}
        {row('تاریخ صدور', c.issue_date ? formatDate(c.issue_date) : '')}
        {row(c.direction === 'received' ? 'دریافت از' : 'گیرنده', c.party_name)}
        {row('صادرکننده', c.drawer_name)}
        {row('بانک / شعبه', [c.bank_name, c.branch_name].filter(Boolean).join(' — '))}
        {row('شماره حساب', c.account_number)}
        {row(c.direction === 'received' ? 'بانک واگذاری/وصول' : 'حساب بانکی ما', c.account_title)}
        {row('دارنده‌ی فعلی', c.holder_name)}
        {row('تلفن', c.phone)}
        {c.origin_voucher_id && <div><Link className="text-[var(--color-brand-600,#4f46e5)] hover:underline"
          href={`/tenants/${tenantId}/treasury/vouchers/${c.direction === 'received' ? 'receipt' : 'payment'}/${c.origin_voucher_id}`}>قبض مبدأ چک</Link></div>}
      </div>
      <div>
        <h2 className="mb-2 font-semibold">تاریخچه‌ی عملیات</h2>
        <ol className="space-y-2 border-s-2 border-[var(--border-primary)] ps-4 text-sm">
          {c.events?.map((e, i) => (
            <li key={i}>
              <div className="flex flex-wrap gap-x-3">
                <b>{CHEQUE_EVENT_LABEL[e.event] ?? e.event}</b>
                <span className="text-[var(--text-tertiary)]">{formatDate(e.event_date)} — {e.user_name}</span>
                {e.from_status !== e.to_status && <span>{e.from_status ? `${CHEQUE_STATUS_LABEL[e.from_status]} ← ` : ''}{CHEQUE_STATUS_LABEL[e.to_status]}</span>}
              </div>
              <div className="text-[var(--text-secondary)]">
                {[e.party_name && `طرف حساب: ${e.party_name}`, e.account_title && `حساب: ${e.account_title}`, e.reason, e.description].filter(Boolean).join(' — ')}
                {e.journal_voucher_id && <> — <Link className="hover:underline" href={`/tenants/${tenantId}/accounting/journal/${e.journal_voucher_id}`}>سند حسابداری</Link></>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {op && rule && (
        <Dialog title={`${rule.label} چک ${c.cheque_number}`} onClose={() => setOp(null)} pending={pending}>
          <div className="space-y-3">
            <FormField label="تاریخ" htmlFor="op_date"><JalaliDateInput id="op_date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} /></FormField>
            {rule.needsBank && (
              <FormField label="حساب بانکی" htmlFor="op_acc">
                <AccountSelect id="op_acc" tenantId={tenantId} kinds={['bank']} value={form.account} onChange={(id) => setForm({ ...form, account: id })} />
              </FormField>
            )}
            {rule.needsReason && <FormField label="علت برگشت" htmlFor="op_reason" required><Input id="op_reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></FormField>}
            <FormField label="توضیحات" htmlFor="op_desc"><Input id="op_desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-3">
              <Button variant="ghost" onClick={() => setOp(null)} disabled={pending}>انصراف</Button>
              <Button variant={op === 'bounce' ? 'danger' : 'primary'} loading={pending} onClick={run}
                disabled={(rule.needsBank && !form.account) || (rule.needsReason && !form.reason.trim())}>ثبت {rule.label}</Button>
            </div>
          </div>
        </Dialog>
      )}
      {reverting && lastOp && (
        <ReasonDialog title={`برگشت عملیات «${CHEQUE_EVENT_LABEL[lastOp.event]}»`} actionLabel="برگشت عملیات" pending={pending} error={error}
          onClose={() => setReverting(false)} onConfirm={revert}
          description="سند حسابداری این عملیات باطل (موقت) یا معکوس (قطعی) می‌شود و چک به وضعیت و حساب پیشین برمی‌گردد. عملیات و برگشتش در تاریخچه می‌مانند." />
      )}
    </div>
  );
}
