'use client';

import { useMemo, useState, Fragment } from 'react';
import { Plus, Trash2, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { useGridKeyboardNav } from '@/components/keyboard/useGridKeyboardNav';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { BarcodeScanner } from '@/features/visitor/components/BarcodeScanner';
import { searchProductsAction } from '@/features/inventory/actions';
import { LineOptionsPicker, isParametric } from '@/features/inventory/components/LineOptionsPicker';
import type { Product, OptionSelection } from '@/types/api';

export type EditableSalesLine = {
  uid: string;
  product: Product | null;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  tax_rate: string;
  description: string;
  unitName?: string;
  conversionFactor?: string;
  options?: OptionSelection[];
  optionsSummary?: string;
  optionsValid?: boolean;
};

export function emptySalesLine(defaultTaxRate: string = '0'): EditableSalesLine {
  return {
    uid: Math.random().toString(36).slice(2, 9),
    product: null,
    quantity: '',
    unit_price: '',
    discount_pct: '0',
    tax_rate: defaultTaxRate,
    description: '',
    unitName: undefined,
    conversionFactor: '1',
  };
}

type Props = {
  tenantId: string;
  lines: EditableSalesLine[];
  onChange: (lines: EditableSalesLine[]) => void;
  defaultTaxRate?: string;
};

export function SalesLinesEditor({ tenantId, lines, onChange, defaultTaxRate = '0' }: Props) {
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

  const updateLine = (idx: number, patch: Partial<EditableSalesLine>) => {
    const newLines = [...lines];
    newLines[idx] = { ...newLines[idx], ...patch };
    onChange(newLines);
  };

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);

  // افزودن محصول با بارکد اسکن‌شده
  const handleBarcodeDetected = async (code: string) => {
    setScannerOpen(false);
    setScanMsg(null);
    const res = await searchProductsAction(tenantId, code.trim());
    if (res.status !== 'success' || res.data.length === 0) {
      setScanMsg(`کالایی با بارکد «${code}» یافت نشد`);
      return;
    }
    const exact = res.data.find((p) => p.barcode === code || p.code === code) ?? res.data[0];
    const existingIdx = lines.findIndex((l) => l.product?.id === exact.id);
    if (existingIdx >= 0) {
      const cur = Number(lines[existingIdx].quantity) || 0;
      updateLine(existingIdx, { quantity: String(cur + 1) });
      setScanMsg(`«${exact.name}» — مقدار به ${cur + 1} افزایش یافت`);
      return;
    }
    const taxRate = exact.tax_rate && Number(exact.tax_rate) > 0 ? exact.tax_rate : defaultTaxRate;
    const newLine: EditableSalesLine = {
      ...emptySalesLine(defaultTaxRate),
      product: exact,
      quantity: '1',
      tax_rate: taxRate,
      unitName: exact.base_unit,
      conversionFactor: '1',
    };
    const lastIdx = lines.length - 1;
    if (lastIdx >= 0 && !lines[lastIdx].product) {
      const copy = [...lines];
      copy[lastIdx] = newLine;
      onChange(copy);
    } else {
      onChange([...lines, newLine]);
    }
    setScanMsg(`«${exact.name}» افزوده شد`);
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
              const parametric = isParametric(line.product);
              return (
                <Fragment key={line.uid}>
                <tr className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2 text-xs tabular-nums text-[var(--text-tertiary)]">{idx + 1}</td>
                  <td className="px-2 py-2">
                    <ProductPicker
                      tenantId={tenantId}
                      value={line.product}
                      onChange={(p) => {
                        const newTaxRate = p?.tax_rate && Number(p.tax_rate) > 0 ? p.tax_rate : line.tax_rate;
                        updateLine(idx, { product: p, tax_rate: newTaxRate, unitName: p?.base_unit, conversionFactor: '1' });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number" step="0.0001" min="0"
                      value={line.quantity} dir="ltr"
                      onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--text-primary)]"
                    />
                    {line.product && (line.product.units ?? []).length > 0 && (
                      <select
                        value={line.unitName ?? line.product.base_unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          let factor = '1';
                          if (line.product && val !== line.product.base_unit) {
                            const u = (line.product.units ?? []).find((x) => x.unit_name === val);
                            if (u) factor = u.conversion_to_base;
                          }
                          updateLine(idx, { unitName: val, conversionFactor: factor });
                        }}
                        className="mt-1 h-7 w-full text-xs rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1"
                      >
                        <option value={line.product.base_unit}>{line.product.base_unit} (پایه)</option>
                        {(line.product.units ?? []).map((u) => (
                          <option key={u.id} value={u.unit_name}>{u.unit_name} (×{u.conversion_to_base})</option>
                        ))}
                      </select>
                    )}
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
                {parametric && line.product && (
                  <tr className="border-b border-[var(--border-primary)] last:border-0">
                    <td />
                    <td colSpan={7} className="px-2 pb-3 pt-0">
                      <LineOptionsPicker
                        product={line.product}
                        value={line.options ?? []}
                        onChange={(sel, res) => {
                          const patch: Partial<EditableSalesLine> = { options: sel, optionsSummary: res.summary, optionsValid: res.valid };
                          if (res.valid) patch.unit_price = String(res.unitPrice);
                          updateLine(idx, patch);
                        }}
                        compact
                      />
                    </td>
                  </tr>
                )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" iconStart={<Plus size={14} />} onClick={() => onChange([...lines, emptySalesLine(defaultTaxRate)])}>
            افزودن ردیف
          </Button>
          <Button variant="ghost" iconStart={<ScanLine size={14} />} onClick={() => { setScanMsg(null); setScannerOpen(true); }}>
            اسکن بارکد
          </Button>
          {scanMsg && <span className="text-xs text-[var(--text-secondary)]">{scanMsg}</span>}
        </div>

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
      {scannerOpen && (
        <BarcodeScanner
          onDetect={handleBarcodeDetected}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
