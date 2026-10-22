'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui';
import { formatDate } from '@/lib/utils/format';
import { useStorePath } from '@/features/store/workspace';
import { agingAction } from './actions';
import type { AgingBucket, AgingReportData } from './types';
import { money } from './ui';

const LABEL: Record<AgingBucket, string> = { no_due: 'بدون سررسید', future: 'سررسید آینده', due_today: 'سررسید امروز', overdue_1_30: '۱ تا ۳۰ روز گذشته', overdue_31_60: '۳۱ تا ۶۰ روز گذشته', overdue_61_90: '۶۱ تا ۹۰ روز گذشته', overdue_over_90: 'بیش از ۹۰ روز گذشته' };

export function AgingReport({ tenantId, direction }: { tenantId: string; direction: 'receivable' | 'payable' }) {
  const [data, setData] = useState<AgingReportData | null>(null); const [error, setError] = useState('');
  const path = useStorePath(tenantId); const sale = direction === 'receivable';
  useEffect(() => { agingAction(tenantId, direction).then((r) => r.status === 'success' ? setData(r.data) : setError(r.message)); }, [tenantId, direction]);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!data) return <p className="text-sm text-[var(--text-secondary)]">در حال تهیه گزارش…</p>;
  const t = data.totals;
  const cards: [AgingBucket, string][] = [['overdue_over_90', t.overdue_over_90], ['overdue_61_90', t.overdue_61_90], ['overdue_31_60', t.overdue_31_60], ['overdue_1_30', t.overdue_1_30], ['due_today', t.due_today], ['future', t.future], ['no_due', t.no_due]];
  return <div className="space-y-4">
    <p className="text-sm text-[var(--text-secondary)]">مانده باز = مبلغ فاکتور منهای برگشت‌ها و {sale ? 'دریافت' : 'پرداخت'}‌های تخصیص‌یافته. فاکتور بدون تاریخ سررسید جدا نمایش داده می‌شود.</p>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([k, v]) => <div key={k} className="rounded-lg border border-[var(--border-primary)] p-3"><div className="text-xs text-[var(--text-tertiary)]">{LABEL[k]}</div><div className="mt-1 font-bold">{money(v)} ریال</div></div>)}</div>
    <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]"><table className="w-full text-sm"><thead className="bg-[var(--bg-secondary)]"><tr>{['فاکتور', 'تاریخ', 'سررسید', 'طرف حساب', 'مبلغ', 'برگشت', 'تسویه', 'مانده', 'وضعیت'].map((x) => <th key={x} className="px-3 py-2 text-start">{x}</th>)}</tr></thead><tbody>
      {data.rows.map((r) => <tr key={r.invoice_id} className="border-t border-[var(--border-primary)]"><td className="px-3 py-2"><Link className="font-medium hover:underline" href={path(`invoices/${sale ? 'sale' : 'purchase'}/${r.invoice_id}`)}>{r.invoice_number.toLocaleString('fa-IR')}</Link></td><td className="px-3 py-2">{formatDate(r.invoice_date)}</td><td className="px-3 py-2">{r.due_date ? formatDate(r.due_date) : '—'}</td><td className="px-3 py-2">{r.party_name} <span className="text-xs text-[var(--text-tertiary)]">({r.party_code})</span></td>{[r.final_amount, r.returned_amount, r.allocated_amount, r.outstanding_amount].map((v, i) => <td key={i} className="px-3 py-2 text-end tabular-nums">{money(v)}</td>)}<td className="px-3 py-2">{LABEL[r.bucket]}</td></tr>)}
      {!data.rows.length && <tr><td colSpan={9} className="p-8 text-center text-[var(--text-tertiary)]">مانده بازی وجود ندارد.</td></tr>}
    </tbody><tfoot><tr className="border-t-2 border-[var(--border-primary)] font-bold"><td colSpan={7} className="px-3 py-2">جمع {t.count.toLocaleString('fa-IR')} فاکتور</td><td className="px-3 py-2 text-end">{money(t.outstanding_amount)}</td><td /></tr></tfoot></table></div>
  </div>;
}
