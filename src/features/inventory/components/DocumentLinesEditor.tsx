'use client';

import { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { ProductPicker } from './ProductPicker';
import type { Product } from '@/types/api';

export type EditableLine = {
  uid: string;            // local-only key
  product: Product | null;
  quantity: string;
  unit_cost: string;
  description: string;
};

export function emptyLine(): EditableLine {
  return {
    uid: Math.random().toString(36).slice(2, 9),
    product: null,
    quantity: '',
    unit_cost: '',
    description: '',
  };
}

type Props = {
  tenantId: string;
  lines: EditableLine[];
  onChange: (lines: EditableLine[]) => void;
  showUnitCost?: boolean;  // false for issues with valuation by FIFO/avg
  unitCostLabel?: string;
};

/**
 * DocumentLinesEditor — جدول ردیف‌های سند
 *
 * هر ردیف:
 *   - product picker
 *   - quantity
 *   - unit_cost (اختیاری)
 *   - description
 *
 * مجموع‌ها در پایین نمایش داده می‌شوند.
 */
export function DocumentLinesEditor({ tenantId, lines, onChange, showUnitCost = true, unitCostLabel }: Props) {
  const totals = useMemo(() => {
    let totalQty = 0;
    let totalCost = 0;
    for (const l of lines) {
      const qty = Number(l.quantity);
      const cost = Number(l.unit_cost);
      if (!isNaN(qty)) totalQty += qty;
      if (!isNaN(qty) && !isNaN(cost)) totalCost += qty * cost;
    }
    return { totalQty, totalCost };
  }, [lines]);

  const updateLine = (idx: number, patch: Partial<EditableLine>) => {
    const newLines = [...lines];
    newLines[idx] = { ...newLines[idx], ...patch };
    onChange(newLines);
  };

  const removeLine = (idx: number) => {
    onChange(lines.filter((_, i) => i !== idx));
  };

  const addLine = () => {
    onChange([...lines, emptyLine()]);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr className="border-b border-[var(--border-primary)]">
              <th className="px-3 py-2 text-start w-12">#</th>
              <th className="px-3 py-2 text-start">کالا</th>
              <th className="px-3 py-2 text-end w-32">مقدار</th>
              {showUnitCost && (
                <th className="px-3 py-2 text-end w-36">{unitCostLabel ?? 'قیمت واحد'}</th>
              )}
              {showUnitCost && (
                <th className="px-3 py-2 text-end w-36">مبلغ</th>
              )}
              <th className="px-3 py-2 text-start">شرح ردیف</th>
              <th className="px-3 py-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={showUnitCost ? 7 : 5} className="p-8 text-center text-sm text-[var(--text-tertiary)]">
                  هنوز ردیفی اضافه نشده — روی «افزودن ردیف» بزنید
                </td>
              </tr>
            ) : lines.map((line, idx) => {
              const qty = Number(line.quantity);
              const cost = Number(line.unit_cost);
              const total = !isNaN(qty) && !isNaN(cost) ? qty * cost : 0;
              return (
                <tr key={line.uid} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-3 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <ProductPicker
                      tenantId={tenantId}
                      value={line.product}
                      onChange={(p) => updateLine(idx, { product: p })}
                      excludeServices={true}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.0001"
                      min="0"
                      value={line.quantity}
                      onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                      dir="ltr"
                      className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  {showUnitCost && (
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.0001"
                        min="0"
                        value={line.unit_cost}
                        onChange={(e) => updateLine(idx, { unit_cost: e.target.value })}
                        dir="ltr"
                        className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                      />
                    </td>
                  )}
                  {showUnitCost && (
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                      {total > 0 ? formatNumber(total) : '—'}
                    </td>
                  )}
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) => updateLine(idx, { description: e.target.value })}
                      placeholder="..."
                      className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                      aria-label="حذف ردیف"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {lines.length > 0 && showUnitCost && (
            <tfoot className="bg-[var(--bg-secondary)]">
              <tr>
                <td colSpan={2} className="px-3 py-2 text-end text-xs text-[var(--text-tertiary)]">جمع کل</td>
                <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(totals.totalQty)}</td>
                <td className="px-3 py-2"></td>
                <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(totals.totalCost)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <Button variant="ghost" iconStart={<Plus size={14} />} onClick={addLine}>
        افزودن ردیف
      </Button>
    </div>
  );
}
