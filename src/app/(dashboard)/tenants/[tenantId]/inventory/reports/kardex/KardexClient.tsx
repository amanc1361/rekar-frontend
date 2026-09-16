'use client';

import { ExcelButton } from '@/features/reports/ExcelButton';
import { kardexXlsxUrl } from '@/features/reports/xlsxUrls';
import { useState, useTransition } from 'react';
import { Filter, Package } from 'lucide-react';
import {
  Alert, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { PrintButton, PrintLayout } from '@/components/print';
import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { kardexAction } from '@/features/inventory/actions';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import type { Product, StockMovement, Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  warehouses: Warehouse[];
  initialProduct: Product | null;
  initialWarehouseId: string;
  initialFromDate: string;
  initialToDate: string;
};

const MOVE_TYPE_LABELS: Record<string, { label: string; isIn: boolean }> = {
  in:              { label: 'ورود',         isIn: true },
  out:             { label: 'خروج',         isIn: false },
  transfer_in:     { label: 'انتقال (ورود)',  isIn: true },
  transfer_out:    { label: 'انتقال (خروج)',  isIn: false },
  adjustment_in:   { label: 'مازاد',         isIn: true },
  adjustment_out:  { label: 'کسری',         isIn: false },
  opening:         { label: 'موجودی آغازین', isIn: true },
};

export function KardexClient({
  tenantId, warehouses, initialProduct,
  initialWarehouseId, initialFromDate, initialToDate,
}: Props) {
  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [warehouseId, setWarehouseId] = useState(initialWarehouseId);
  const [fromDate, setFromDate] = useState(initialFromDate);
  const [toDate, setToDate] = useState(initialToDate);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [opening, setOpening] = useState({ qty: '0', value: '0' });
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = () => {
    if (!product) {
      setError('ابتدا کالا را انتخاب کنید');
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await kardexAction(tenantId, product.id, {
        warehouse_id: warehouseId || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });
      if (result.status === 'success') {
        setMovements(result.data.movements ?? []);
        setOpening({ qty: result.data.opening_qty ?? '0', value: result.data.opening_value ?? '0' });
        setLoaded(true);
      } else {
        setError(result.message ?? 'خطا در بارگذاری');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2" data-no-print>
        <ExcelButton
          url={kardexXlsxUrl(product?.id ?? '', {
            warehouseId: warehouseId || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            warehouseName: warehouses.find((w) => w.id === warehouseId)?.name,
            periodLabel: fromDate && toDate ? `${fromDate} تا ${toDate}` : undefined,
          })}
          disabled={!product}
        />
      </div>
      {/* Filters */}
      <Card data-no-print>
        <CardContent className="p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="کالا" required htmlFor="k_p">
              <ProductPicker
                tenantId={tenantId}
                value={product}
                onChange={setProduct}
                excludeServices={true}
              />
            </FormField>
            <FormField label="انبار" htmlFor="k_w">
              <WarehousePicker
                warehouses={warehouses}
                value={warehouseId}
                onChange={setWarehouseId}
                placeholder="همه انبارها"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <FormField label="از تاریخ" htmlFor="k_from">
              <Input id="k_from" type="date" dir="ltr" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </FormField>
            <FormField label="تا تاریخ" htmlFor="k_to">
              <Input id="k_to" type="date" dir="ltr" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </FormField>
            <button
              type="button"
              onClick={load}
              disabled={pending || !product}
              className={cn(
                'h-11 px-4 rounded-md text-sm bg-[var(--text-primary)] text-[var(--bg-primary)]',
                'hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-1 font-medium'
              )}
            >
              <Filter size={14} />
              نمایش گردش
            </button>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {loaded && (
        movements.length === 0 ? (
          <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
            <Package size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              برای این کالا و فیلتر هیچ حرکتی وجود ندارد
            </p>
          </div>
        ) : (
          <PrintLayout
            title="کاردکس کالا"
            period={fromDate || toDate ? `از ${formatIsoJalali(fromDate || '')} تا ${formatIsoJalali(toDate || '')}` : undefined}
          >
            <div className="flex justify-end mb-3" data-no-print>
              <PrintButton filename="kardex" />
            </div>

            <PaginatedTablePrint
              printClass="kardex-print"
              title="کارت انبار (کاردکس)"
              meta={[
                product ? `کالا: ${product.code} — ${product.name}` : '',
                warehouseId ? `انبار: ${warehouses.find((w) => w.id === warehouseId)?.name ?? ''}` : 'همه‌ی انبارها',
                fromDate || toDate ? `دوره: ${formatIsoJalali(fromDate || '')} تا ${formatIsoJalali(toDate || '')}` : '',
              ].filter(Boolean)}
              columns={[
                { header: 'تاریخ', width: '20mm' },
                { header: 'نوع حرکت', width: '26mm' },
                { header: 'ورود', numeric: true },
                { header: 'خروج', numeric: true },
                { header: 'قیمت واحد', numeric: true },
                { header: 'مانده مقدار', numeric: true },
                { header: 'مانده ارزش', numeric: true },
              ]}
              leadRows={fromDate ? [['—', 'مانده ابتدای دوره', '', '', '', formatNumber(opening.qty), formatNumber(opening.value)]] : []}
              rows={movements.map((m) => {
                const info = MOVE_TYPE_LABELS[m.movement_type] ?? { label: m.movement_type, isIn: false };
                return [
                  formatIsoJalali(m.movement_date),
                  info.label,
                  Number(m.quantity) >= 0 ? formatNumber(m.quantity) : '',
                  Number(m.quantity) < 0 ? formatNumber(Math.abs(Number(m.quantity))) : '',
                  formatNumber(m.unit_cost),
                  formatNumber(m.balance_after_qty),
                  formatNumber(m.balance_after_value),
                ];
              })}
            />
            <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-28">تاریخ</th>
                  <th className="px-3 py-2 text-start w-32">نوع حرکت</th>
                  <th className="px-3 py-2 text-end w-28">ورود</th>
                  <th className="px-3 py-2 text-end w-28">خروج</th>
                  <th className="px-3 py-2 text-end w-32">قیمت واحد</th>
                  <th className="px-3 py-2 text-end w-28">مانده مقدار</th>
                  <th className="px-3 py-2 text-end w-36">مانده ارزش</th>
                </tr>
              </thead>
              <tbody>
                {(fromDate && Number(opening.qty) !== 0) && (
                  <tr className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]/60">
                    <td className="px-3 py-2 text-xs text-[var(--text-tertiary)]">—</td>
                    <td className="px-3 py-2 text-xs font-medium text-[var(--text-primary)]">مانده ابتدای دوره</td>
                    <td className="px-3 py-2 text-end text-[var(--text-tertiary)]">—</td>
                    <td className="px-3 py-2 text-end text-[var(--text-tertiary)]">—</td>
                    <td className="px-3 py-2 text-end text-[var(--text-tertiary)]">—</td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(opening.qty)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(opening.value)}</td>
                  </tr>
                )}
                {movements.map((m) => {
                  const info = MOVE_TYPE_LABELS[m.movement_type] ?? { label: m.movement_type, isIn: false };
                  return (
                    <tr key={m.id} className="border-b border-[var(--border-primary)] last:border-0">
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{formatIsoJalali(m.movement_date)}</td>
                      <td className="px-3 py-2 text-xs text-[var(--text-primary)]">{info.label}</td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">
                        {Number(m.quantity) >= 0 ? formatNumber(m.quantity) : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)]">
                        {Number(m.quantity) < 0 ? formatNumber(Math.abs(Number(m.quantity))) : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">{formatNumber(m.unit_cost)}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(m.balance_after_qty)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(m.balance_after_value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </PrintLayout>
        )
      )}
    </div>
  );
}
