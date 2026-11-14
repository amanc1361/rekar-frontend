'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftRight, Plus } from 'lucide-react';
import type { Direction, Transaction, TxStatus } from './types';
import { DIRECTION_LABEL, STATUS_LABEL } from './types';

const fmt = (s?: string) => (s === undefined ? '—' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));

/** فهرست رسید و حواله — زبانه‌ی جهت و فیلتر وضعیت در آدرس صفحه */
export function TransactionsList({ tenantId, items, total, page, perPage }: { tenantId: string; items: Transaction[]; total: number; page: number; perPage: number }) {
  const router = useRouter();
  const sp = useSearchParams();
  const dir = (sp.get('direction') ?? '') as Direction | '';
  const status = (sp.get('status') ?? '') as TxStatus | '';
  const base = `/tenants/${tenantId}/inventory/documents`;
  const go = (patch: Record<string, string>) => {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) (v ? q.set(k, v) : q.delete(k));
    if (!('page' in patch)) q.delete('page');
    router.push(`${base}?${q.toString()}`);
  };
  const money = items.some((t) => t.total_cost !== undefined);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const tab = (v: Direction | '', label: string) => (
    <button type="button" onClick={() => go({ direction: v })} aria-pressed={dir === v}
      className={`h-9 rounded-md px-4 text-sm ${dir === v ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>{label}</button>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex gap-1 rounded-md bg-[var(--bg-secondary)] p-1">{tab('', 'همه')}{tab('receipt', 'رسید')}{tab('issue', 'حواله')}</div>
        <select className="h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm" value={status} onChange={(e) => go({ status: e.target.value })}>
          <option value="">همه‌ی وضعیت‌ها</option>
          {(Object.keys(STATUS_LABEL) as TxStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <div className="ms-auto flex gap-2">
          <Link href={`${base}/new?direction=issue&type=INV_I_TRANSFER`} className="flex h-10 items-center gap-1.5 rounded-md border border-[var(--color-brand-600)] px-4 text-sm font-medium text-[var(--color-brand-600)]">
            <ArrowLeftRight size={15} /> انتقال بین انبارها
          </Link>
          <Link href={`${base}/new?direction=receipt`} className="flex h-10 items-center gap-1.5 rounded-md bg-[var(--color-brand-600)] px-4 text-sm font-medium text-white"><Plus size={15} /> رسید</Link>
          <Link href={`${base}/new?direction=issue`} className="flex h-10 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-4 text-sm font-medium"><Plus size={15} /> حواله</Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>{['', 'شماره', 'تاریخ', 'نوع', 'انبار', 'شرح', 'وضعیت', 'جمع مقدار', ...(money ? ['جمع ارزش'] : [])].map((h, i) => <th key={i} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {items.length === 0 && <tr><td colSpan={9} className="px-3 py-10 text-center text-[var(--text-tertiary)]">سندی نیست</td></tr>}
            {items.map((t) => (
              <tr key={t.id} onClick={() => router.push(`${base}/${t.id}`)} className="cursor-pointer border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/60">
                <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 text-[11px] ${t.direction === 'receipt' ? 'bg-[var(--success)]/15 text-[var(--success)]' : 'bg-[var(--warning)]/15 text-[var(--warning)]'}`}>{DIRECTION_LABEL[t.direction]}</span></td>
                <td className="px-3 py-2 tabular-nums">{fmt(String(t.transaction_number))}</td>
                <td className="px-3 py-2">{new Date(t.document_date).toLocaleDateString('fa-IR')}</td>
                <td className="px-3 py-2">{t.type_title}</td>
                <td className="px-3 py-2">{t.warehouse_name}{t.destination_warehouse_name && <span className="text-[var(--text-tertiary)]"> ← {t.destination_warehouse_name}</span>}</td>
                <td className="max-w-[16rem] truncate px-3 py-2 text-[var(--text-secondary)]">{t.description}</td>
                <td className="px-3 py-2">{STATUS_LABEL[t.status]}</td>
                <td className="px-3 py-2 tabular-nums">{fmt(t.total_quantity)}</td>
                {money && <td className="px-3 py-2 tabular-nums">{t.direction === 'issue' && t.status === 'draft' ? '—' : fmt(t.total_cost)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })} className="h-8 rounded px-3 disabled:opacity-40">قبلی</button>
          <span>{fmt(String(page))} از {fmt(String(pages))}</span>
          <button type="button" disabled={page >= pages} onClick={() => go({ page: String(page + 1) })} className="h-8 rounded px-3 disabled:opacity-40">بعدی</button>
        </div>
      )}
    </div>
  );
}
