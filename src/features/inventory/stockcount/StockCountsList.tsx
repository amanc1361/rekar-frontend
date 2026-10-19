'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Plus } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import type { Warehouse } from '@/types/api';
import { createCountAction } from './actions';
import type { StockCount } from './types';
import { STATUS_LABEL } from './types';

const fmt = (s: string) => Number(s).toLocaleString('fa-IR');

/** فهرست انبارگردانی‌ها و ساخت پیش‌نویس */
export function StockCountsList({ tenantId, counts, warehouses }: { tenantId: string; counts: StockCount[]; warehouses: Warehouse[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [wh, setWh] = useState((warehouses.find((w) => w.is_default) ?? warehouses[0])?.id ?? '');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/inventory/stock-counts`;
  const create = () => start(async () => {
    setError(null);
    const r = await createCountAction(tenantId, { warehouse_id: wh, title: title.trim(), description: '' });
    if (r.status === 'error') return setError(r.message);
    router.push(`${base}/${r.data.id}`);
  });
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="primary" iconStart={<Plus size={15} />} onClick={() => setCreating(!creating)}>انبارگردانی جدید</Button>
      </div>
      {creating && (
        <section className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border-primary)] p-4">
          {error && <Alert variant="danger" className="w-full">{error}</Alert>}
          <FormField label="انبار" required htmlFor="sc_wh">
            <select id="sc_wh" className="h-10 w-48 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm" value={wh} onChange={(e) => setWh(e.target.value)}>
              {warehouses.filter((w) => w.is_active).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
          <FormField label="عنوان" htmlFor="sc_title">
            <Input id="sc_title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً انبارگردانی پایان سال" className="w-72" />
          </FormField>
          <Button type="button" variant="primary" loading={pending} disabled={!wh} onClick={create}>ساخت پیش‌نویس</Button>
        </section>
      )}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>{['شماره', 'عنوان', 'انبار', 'وضعیت', 'شروع', 'نهایی‌سازی'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {counts.length === 0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-[var(--text-tertiary)]">انبارگردانی‌ای نیست</td></tr>}
            {counts.map((c) => (
              <tr key={c.id} onClick={() => router.push(`${base}/${c.id}`)} className="cursor-pointer border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/60">
                <td className="px-3 py-2 tabular-nums">{fmt(c.count_number)}</td>
                <td className="px-3 py-2">{c.title || '—'}</td>
                <td className="px-3 py-2">{c.warehouse_name}</td>
                <td className="px-3 py-2">{STATUS_LABEL[c.status]}</td>
                <td className="px-3 py-2">{c.started_at ? new Date(c.started_at).toLocaleDateString('fa-IR') : '—'}</td>
                <td className="px-3 py-2">{c.finalized_at ? new Date(c.finalized_at).toLocaleDateString('fa-IR') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
