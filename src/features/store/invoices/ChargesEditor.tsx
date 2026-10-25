'use client';

import { Plus, X } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { fmt } from './calc';
import type { ChargeInput } from './types';

const cellCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

/**
 * ویرایشگر اضافات یا کسورات (مشترک فاکتورها و برگشت‌ها). درصدی‌ها از جمع خالص ردیف‌ها و بدون
 * محاسبه‌ی مرکب؛ مبلغ محاسبه‌شده‌ی هر ردیف (amounts، هم‌اندیس charges) از پیش‌نمایش می‌آید.
 */
export function ChargesEditor({ kind, title, charges, amounts, onChange, compact = false }: {
  compact?: boolean; kind: 'addition' | 'deduction'; title: string; charges: ChargeInput[]; amounts: bigint[]; onChange: (next: ChargeInput[]) => void;
}) {
  const set = (i: number, patch: Partial<ChargeInput>) => onChange(charges.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <section className={`min-w-0 space-y-2 rounded-xl border border-[var(--border-primary)] ${compact ? "p-2" : "p-4"}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-1">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={13} />}
          onClick={() => onChange([...charges, { kind, description: '', calc_type: 'fixed', percent: '', amount: '' }])}>
          {kind === 'addition' ? 'افزودن اضافه' : 'افزودن کسر'}
        </Button>
      </div>
      {charges.map((c, i) => c.kind !== kind ? null : (
        <div key={i} className={`grid items-center gap-1.5 ${compact ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem]" : "grid-cols-2 sm:grid-cols-[minmax(12rem,1fr)_9rem_7rem_11rem_2rem]"}`}>
          <Input className={compact ? "col-span-3 h-9" : "col-span-2 sm:col-span-1"} value={c.description} onChange={(e) => set(i, { description: e.target.value })} aria-label="شرح (اختیاری)"
            placeholder={kind === 'addition' ? 'حمل، بسته‌بندی، بیمه، بارگیری…' : 'کسورات قراردادی، تخفیف توافقی…'} />
          <select className={cellCls} value={c.calc_type} onChange={(e) => set(i, { calc_type: e.target.value as ChargeInput['calc_type'] })} aria-label="نوع محاسبه">
            <option value="fixed">مبلغ ثابت</option><option value="percentage">درصدی</option>
          </select>
          {(!compact || c.calc_type === 'percentage') && <Input inputMode="decimal" dir="ltr" disabled={c.calc_type !== 'percentage'} value={c.calc_type === 'percentage' ? c.percent : ''}
            onChange={(e) => set(i, { percent: e.target.value })} aria-label="درصد" placeholder="٪" />}
          {c.calc_type === 'fixed'
            ? <MoneyInput value={c.amount} onChange={(v) => set(i, { amount: v })} className="h-9" />
            : <div className={`${compact ? "col-span-2" : ""} flex h-9 items-center justify-end rounded-md bg-[var(--bg-secondary)] px-2 text-sm tabular-nums`}>{fmt(amounts[i] ?? 0n)}</div>}
          <button type="button" aria-label="حذف ردیف" onClick={() => onChange(charges.filter((_, j) => j !== i))}
            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={14} /></button>
        </div>
      ))}
    </section>
  );
}
