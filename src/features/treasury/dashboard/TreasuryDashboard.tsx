'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/utils/format';
import { chequeSummaryAction, liquidityAction, listReconciliationsAction, tabularReportAction } from '../core/actions';
import type { Liquidity, TabularRow } from '../core/types';
import { BalanceText, money } from '../core/ui';

type Due = { rows: TabularRow[]; total: number; amount: string };

/** پیشخوان سبک خزانه: فقط گزارش‌های موجود (مانده از دفتر، چک‌ها، تطبیق‌های باز) — بدون Query سنگین */
export function TreasuryDashboard({ tenantId }: { tenantId: string }) {
  const [liq, setLiq] = useState<Liquidity | null>(null);
  const [due, setDue] = useState<Record<'received' | 'issued', Due | null>>({ received: null, issued: null });
  const [bounced, setBounced] = useState<{ count: number; amount: number } | null>(null);
  const [openRecs, setOpenRecs] = useState<number | null>(null);
  useEffect(() => {
    liquidityAction(tenantId).then((r) => r.status === 'success' && setLiq(r.data));
    for (const d of ['received', 'issued'] as const) {
      tabularReportAction(tenantId, 'cheques-due', { page: 1, pageSize: 6, sort: 'due_date', dir: 'asc', filters: {}, extra: { preset: 'week', direction: d } })
        .then((r) => 'items' in r && setDue((s) => ({ ...s, [d]: { rows: r.items, total: r.total, amount: r.totals.amount ?? '0' } })));
    }
    chequeSummaryAction(tenantId).then((r) => {
      if (r.status !== 'success') return;
      const b = r.data.filter((x) => x.status === 'bounced');
      setBounced({ count: b.reduce((s, x) => s + x.count, 0), amount: b.reduce((s, x) => s + Number(x.amount), 0) });
    });
    listReconciliationsAction(tenantId, undefined, 'open').then((r) => r.status === 'success' && setOpenRecs(r.data.length));
  }, [tenantId]);
  const b = `/tenants/${tenantId}/treasury`;
  const card = (label: string, value: React.ReactNode, href: string) => (
    <Link href={href} className="rounded-lg border border-[var(--border-primary)] p-4 transition-colors hover:border-[var(--color-brand-500,#6366f1)]">
      <div className="text-xs text-[var(--text-tertiary)]">{label}</div><div className="mt-1 text-lg font-semibold">{value ?? '…'}</div>
    </Link>
  );
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {card('مانده‌ی حساب‌های بانکی', liq && <BalanceText value={liq.totals.bank} />, `${b}/accounts?tab=bank`)}
        {card('مانده‌ی صندوق‌ها', liq && <BalanceText value={liq.totals.cash} />, `${b}/accounts?tab=cash`)}
        {card('مانده‌ی تنخواه‌ها', liq && <BalanceText value={liq.totals.petty} />, `${b}/accounts?tab=petty`)}
        {card('مجموع نقدینگی', liq && <BalanceText value={liq.total} />, `${b}/reports/liquidity`)}
        {card('چک‌های برگشتی', bounced && `${bounced.count.toLocaleString('fa-IR')} چک — ${money(bounced.amount)}`, `${b}/reports/cheques-bounced`)}
        {card('تطبیق‌های بانکی باز', openRecs?.toLocaleString('fa-IR'), `${b}/reconciliation`)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {(['received', 'issued'] as const).map((d) => (
          <div key={d} className="rounded-lg border border-[var(--border-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-4 py-2.5">
              <h2 className="font-semibold">{d === 'received' ? 'چک‌های دریافتی' : 'چک‌های صادره'} — سررسید تا هفت روز آینده</h2>
              <Link className="text-xs hover:underline" href={`${b}/reports/cheques-due`}>همه</Link>
            </div>
            {!due[d] ? <p className="p-4 text-sm text-[var(--text-tertiary)]">…</p>
              : due[d]!.rows.length === 0 ? <p className="p-4 text-sm text-[var(--text-tertiary)]">چکی در این بازه سررسید نمی‌شود.</p> : (
              <ul className="divide-y divide-[var(--border-primary)] text-sm">
                {due[d]!.rows.map((r) => (
                  <li key={String(r.id)} className="flex justify-between gap-3 px-4 py-2">
                    <Link className="hover:underline" href={`${b}/cheques/${d}/${r.id}`}>{String(r.cheque_number)} — {String(r.party_name)}</Link>
                    <span>{money(String(r.amount))} — {formatDate(String(r.due_date))}</span>
                  </li>
                ))}
                <li className="px-4 py-2 text-xs text-[var(--text-secondary)]">{due[d]!.total.toLocaleString('fa-IR')} چک، جمع {money(due[d]!.amount)}</li>
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
