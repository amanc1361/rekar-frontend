'use client';

import { useMemo } from 'react';
import { Plus, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { useQuickView } from '@/features/quickview/QuickViewProvider';
import type { Product } from '@/types/api';

export type EditablePurchaseLine = {
  uid: string;
  product: Product | null;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  tax_rate: string;
  description: string;
};

export function emptyPurchaseLine(defaultTaxRate: string = '0'): EditablePurchaseLine {
  return {
    uid: Math.random().toString(36).slice(2, 9),
    product: null,
    quantity: '',
    unit_price: '',
    discount_pct: '0',
    tax_rate: defaultTaxRate,
    description: '',
  };
}

type Props = {
  tenantId: string;
  lines: EditablePurchaseLine[];
  onChange: (lines: EditablePurchaseLine[]) => void;
  defaultTaxRate?: string;
};

export function PurchaseLinesEditor({ tenantId, lines, onChange, defaultTaxRate = '0' }: Props) {
  const quickView = useQuickView();
  // Calculate per-line and grand totals
  const totals = useMemo(() => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let grandTotal = 0;

    const lineCalcs = lines.map((l) => {
      const qty = Number(l.quantity) || 0;
      const price = Number(l.unit_price) || 0;
      const discountPct = Number(l.discount_pct) || 0;
      const taxRate = Number(l.tax_rate) || 0;

      const lineSubtotal = qty * price;
      const lineDiscount = (lineSubtotal * discountPct) / 100;
      const afterDiscount = lineSubtotal - lineDiscount;
      const lineTax = (afterDiscount * taxRate) / 100;
      const lineTotal = afterDiscount + lineTax;

      subtotal += lineSubtotal;
      totalDiscount += lineDiscount;
      totalTax += lineTax;
      grandTotal += lineTotal;

      return { lineSubtotal, lineDiscount, lineTax, lineTotal };
    });

    return { lineCalcs, subtotal, totalDiscount, totalTax, grandTotal };
  }, [lines]);

  const updateLine = (idx: number, patch: Partial<EditablePurchaseLine>) => {
    const newLines = [...lines];
    newLines[idx] = { ...newLines[idx], ...patch };
    onChange(newLines);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr className="border-b border-[var(--border-primary)]">
              <th className="px-2 py-2 text-start w-10">#</th>
              <th className="px-2 py-2 text-start min-w-[200px]">کالا</th>
              <th className="px-2 py-2 text-end w-24">مقدار</th>
              <th className="px-2 py-2 text-end w-32">قیمت واحد</th>
              <th className="px-2 py-2 text-end w-20">تخفیف ٪</th>
              <th className="px-2 py-2 text-end w-20">مالیات ٪</th>
              <th className="px-2 py-2 text-end w-32">جمع کل</th>
              <th className="px-2 py-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-sm text-[var(--text-tertiary)]">
                  هنوز ردیفی اضافه نشده
                </td>
              </tr>
            ) : lines.map((line, idx) => {
              const calc = totals.lineCalcs[idx];
              return (
                <tr key={line.uid} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{idx + 1}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-1">
                    <div className="min-w-0 flex-1">
                    <ProductPicker
                      tenantId={tenantId}
                      value={line.product}
                      onChange={(p) => {
                        // Auto-fill tax rate from product if available
                        const newTaxRate = p?.tax_rate && Number(p.tax_rate) > 0 ? p.tax_rate : line.tax_rate;
                        updateLine(idx, { product: p, tax_rate: newTaxRate });
                      }}
                    />
                    </div>
                    {line.product && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => quickView.openProduct(line.product!.id)}
                        title="نگاه سریع: موجودی و آخرین قیمت خرید"
                        aria-label="نگاه سریع به کالا"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--color-brand-600)]"
                      >
                        <Eye size={14} />
                      </button>
                    )}
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number" step="0.0001" min="0"
                      value={line.quantity} dir="ltr"
                      onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number" step="0.01" min="0"
                      value={line.unit_price} dir="ltr"
                      onChange={(e) => updateLine(idx, { unit_price: e.target.value })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number" step="0.01" min="0" max="100"
                      value={line.discount_pct} dir="ltr"
                      onChange={(e) => updateLine(idx, { discount_pct: e.target.value })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number" step="0.01" min="0" max="100"
                      value={line.tax_rate} dir="ltr"
                      onChange={(e) => updateLine(idx, { tax_rate: e.target.value })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                  </td>
                  <td className="px-2 py-2 text-end tabular-nums text-[var(--text-primary)]">
                    {calc.lineTotal > 0 ? formatNumber(calc.lineTotal) : '—'}
                  </td>
                  <td className="px-2 py-2">
                    <button type="button"
                      onClick={() => onChange(lines.filter((_, i) => i !== idx))}
                      className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                    ><Trash2 size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Button variant="ghost" iconStart={<Plus size={14} />} onClick={() => onChange([...lines, emptyPurchaseLine(defaultTaxRate)])}>
          افزودن ردیف
        </Button>

        {lines.length > 0 && (
          <div className="flex items-center gap-6 text-sm">
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">جمع کل</p>
              <p className="font-medium tabular-nums">{formatNumber(totals.subtotal)}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">تخفیف</p>
              <p className="font-medium tabular-nums text-[var(--danger)]">-{formatNumber(totals.totalDiscount)}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">مالیات</p>
              <p className="font-medium tabular-nums">{formatNumber(totals.totalTax)}</p>
            </div>
            <div className="text-end ps-4 border-s border-[var(--border-primary)]">
              <p className="text-xs text-[var(--text-tertiary)]">قابل پرداخت</p>
              <p className="text-lg font-bold tabular-nums">{formatNumber(totals.grandTotal)}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
