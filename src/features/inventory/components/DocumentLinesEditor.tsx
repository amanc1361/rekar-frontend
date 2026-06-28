'use client';

import { useMemo, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { lastPurchasePriceAction } from '@/features/inventory/actions';
import { ProductPicker } from './ProductPicker';
import type { Product } from '@/types/api';

type LastPrice = { unit_cost: string; date: string | null };

export type EditableLine = {
  uid: string;            // local-only key
  product: Product | null;
  quantity: string;
  unit_cost: string;
  description: string;
  unitName?: string;        // واحد انتخابی (واحد پایه یا فرعی)
  conversionFactor?: string; // ضریب تبدیل به واحد پایه (پیش‌فرض ۱)
};

export function emptyLine(): EditableLine {
  return {
    uid: Math.random().toString(36).slice(2, 9),
    product: null,
    quantity: '',
    unit_cost: '',
    description: '',
    unitName: undefined,
    conversionFactor: '1',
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
  // آخرین قیمت خرید هر کالا (نگاشت productId → قیمت)
  const [lastPrices, setLastPrices] = useState<Record<string, LastPrice>>({});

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

  // وقتی کالا انتخاب می‌شود و سند ورودی است، آخرین قیمت خرید را واکشی کن
  const handleProductChange = useCallback((idx: number, p: Product | null) => {
    // واحد پیش‌فرض = واحد پایه (ضریب ۱)
    updateLine(idx, {
      product: p,
      unitName: p?.base_unit,
      conversionFactor: '1',
    });
    if (showUnitCost && p && lastPrices[p.id] === undefined) {
      lastPurchasePriceAction(tenantId, p.id).then((res) => {
        if (res.status === 'success' && res.data.found) {
          setLastPrices((prev) => ({
            ...prev,
            [p.id]: { unit_cost: res.data.unit_cost, date: res.data.date },
          }));
        }
      }).catch(() => { /* بی‌صدا — راهنما اختیاری است */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, showUnitCost, tenantId, lastPrices]);

  // تغییر واحد یک ردیف
  const handleUnitChange = (idx: number, unitName: string) => {
    const line = lines[idx];
    const product = line.product;
    if (!product) return;
    let factor = '1';
    if (unitName !== product.base_unit) {
      const u = (product.units ?? []).find((x) => x.unit_name === unitName);
      if (u) factor = u.conversion_to_base;
    }
    updateLine(idx, { unitName, conversionFactor: factor });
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
                  <td className="px-3 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(idx + 1)}</td>
                  <td className="px-3 py-2">
                    <ProductPicker
                      tenantId={tenantId}
                      value={line.product}
                      onChange={(p) => handleProductChange(idx, p)}
                      excludeServices={true}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <MoneyInput
                      value={line.quantity}
                      onChange={(value) => updateLine(idx, { quantity: value })}
                      className="h-11 px-3"
                    />
                    {line.product && (line.product.units ?? []).length > 0 && (
                      <div className="mt-1 space-y-0.5">
                        <select
                          value={line.unitName ?? line.product.base_unit}
                          onChange={(e) => handleUnitChange(idx, e.target.value)}
                          className="w-full h-7 text-xs rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1"
                        >
                          <option value={line.product.base_unit}>{line.product.base_unit} (پایه)</option>
                          {(line.product.units ?? []).map((u) => (
                            <option key={u.id} value={u.unit_name}>
                              {u.unit_name} (×{u.conversion_to_base})
                            </option>
                          ))}
                        </select>
                        {line.conversionFactor && line.conversionFactor !== '1' && !isNaN(qty) && qty > 0 && (
                          <p className="text-[10px] text-[var(--text-tertiary)] text-center">
                            = {formatNumber(qty * Number(line.conversionFactor))} {line.product.base_unit}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                  {showUnitCost && (
                    <td className="px-3 py-2">
                      <MoneyInput
                        value={line.unit_cost}
                        onChange={(value) => updateLine(idx, { unit_cost: value })}
                        className="h-11 px-3"
                      />
                      {line.product && lastPrices[line.product.id] && (
                        <button
                          type="button"
                          onClick={() => updateLine(idx, { unit_cost: lastPrices[line.product!.id].unit_cost })}
                          className="mt-1 text-[11px] text-[var(--color-brand-600)] hover:underline whitespace-nowrap"
                          title="کلیک کنید تا این قیمت اعمال شود"
                        >
                          آخرین خرید: {formatNumber(lastPrices[line.product.id].unit_cost)}
                          {lastPrices[line.product.id].date ? ` (${lastPrices[line.product.id].date})` : ''}
                        </button>
                      )}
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
