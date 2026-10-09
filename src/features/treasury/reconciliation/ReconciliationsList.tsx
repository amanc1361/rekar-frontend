'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Plus } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import { createReconciliationAction, listReconciliationsAction } from '../core/actions';
import type { Reconciliation } from '../core/types';
import { AccountSelect, AmountInput, Dialog } from '../core/ui';

export const REC_STATUS: Record<string, { label: string; variant: 'default' | 'success' | 'danger' }> = {
  open: { label: 'باز', variant: 'default' }, finalized: { label: 'نهایی', variant: 'success' }, cancelled: { label: 'ابطال‌شده', variant: 'danger' },
};

export function ReconciliationsList({ tenantId, canManage }: { tenantId: string; canManage: boolean }) {
  const router = useRouter();
  const [list, setList] = useState<Reconciliation[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ account: null as string | null, from: '', to: '', opening: '', closing: '', notes: '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { listReconciliationsAction(tenantId).then((r) => (r.status === 'success' ? setList(r.data) : setError(r.message))); }, [tenantId]);
  const create = () => start(async () => {
    setError(null);
    const r = await createReconciliationAction(tenantId, { cash_account_id: f.account!, period_from: f.from, period_to: f.to,
      statement_opening: f.opening || null, statement_closing: f.closing || null, notes: f.notes });
    if (r.status === 'error') return setError(r.message);
    router.push(`/tenants/${tenantId}/treasury/reconciliation/${r.data.id}`);
  });
  return (
    <div className="space-y-4">
      {canManage && <div className="flex justify-end"><Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setCreating(true)}>تطبیق جدید</Button></div>}
      {error && !creating && <Alert variant="danger">{error}</Alert>}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
            <tr>{['حساب بانکی', 'از', 'تا', 'وضعیت', 'ایجاد', 'نهایی‌سازی'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list === null && <tr><td colSpan={6} className="px-3 py-6 text-center text-[var(--text-tertiary)]">در حال بارگذاری…</td></tr>}
            {list?.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-[var(--text-tertiary)]">تطبیقی ثبت نشده است.</td></tr>}
            {list?.map((r) => (
              <tr key={r.id} className="border-t border-[var(--border-primary)]">
                <td className="px-3 py-2"><Link className="font-medium hover:underline" href={`/tenants/${tenantId}/treasury/reconciliation/${r.id}`}>{r.account_title}{r.bank_name ? ` — ${r.bank_name}` : ''}</Link></td>
                <td className="px-3 py-2">{formatDate(r.period_from)}</td>
                <td className="px-3 py-2">{formatDate(r.period_to)}</td>
                <td className="px-3 py-2"><Badge variant={REC_STATUS[r.status].variant}>{REC_STATUS[r.status].label}</Badge></td>
                <td className="px-3 py-2">{formatDate(r.created_at)}</td>
                <td className="px-3 py-2">{r.finalized_at ? formatDate(r.finalized_at) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {creating && (
        <Dialog title="تطبیق بانکی جدید" onClose={() => setCreating(false)} pending={pending}>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField label="حساب بانکی" htmlFor="rc_acc" required className="md:col-span-2">
              <AccountSelect id="rc_acc" tenantId={tenantId} kinds={['bank']} value={f.account} onChange={(id) => setF({ ...f, account: id })} />
            </FormField>
            <FormField label="از تاریخ" htmlFor="rc_from" required><JalaliDateInput id="rc_from" value={f.from} onChange={(v) => setF({ ...f, from: v })} /></FormField>
            <FormField label="تا تاریخ" htmlFor="rc_to" required><JalaliDateInput id="rc_to" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></FormField>
            <FormField label="مانده‌ی ابتدای صورتحساب" htmlFor="rc_open"><AmountInput id="rc_open" value={f.opening} onChange={(v) => setF({ ...f, opening: v })} /></FormField>
            <FormField label="مانده‌ی انتهای صورتحساب" htmlFor="rc_close"><AmountInput id="rc_close" value={f.closing} onChange={(v) => setF({ ...f, closing: v })} /></FormField>
            <FormField label="یادداشت" htmlFor="rc_notes" className="md:col-span-2"><Input id="rc_notes" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></FormField>
          </div>
          {error && <div className="mt-3"><Alert variant="danger">{error}</Alert></div>}
          <div className="mt-4 flex justify-end gap-2 border-t border-[var(--border-primary)] pt-3">
            <Button variant="ghost" onClick={() => setCreating(false)} disabled={pending}>انصراف</Button>
            <Button variant="primary" loading={pending} onClick={create} disabled={!f.account || !f.from || !f.to}>ایجاد</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
