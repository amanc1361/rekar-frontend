'use client';

import { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { Search, Package, AlertTriangle, TrendingDown } from 'lucide-react';
import {
  Badge, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { listStockAction } from '@/features/inventory/actions';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import type { StockBalance, Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  initialStock: StockBalance[];
  warehouses: Warehouse[];
  initialWarehouseId: string;
};

export function StockClient({ tenantId, initialStock, warehouses, initialWarehouseId }: Props) {
  const [warehouseId, setWarehouseId] = useState(initialWarehouseId);
  const [search, setSearch] = useState('');
  const [stock, setStock] = useState(initialStock);
  const [, startTransition] = useTransition();

  const handleWarehouseChange = (id: string) => {
    setWarehouseId(id);
    startTransition(async () => {
      const result = await listStockAction(tenantId, id || undefined);
      if (result.status === 'success') setStock(result.data);
    });
  };

  const filtered = useMemo(() => {
    if (!search) return stock;
    const lower = search.toLowerCase();
    return stock.filter((s) =>
      s.product_name.toLowerCase().includes(lower) ||
      s.product_code.toLowerCase().includes(lower)
    );
  }, [stock, search]);

  // Summary stats
  const totalValue = useMemo(() =>
    stock.reduce((sum, s) => sum + Number(s.total_value), 0),
    [stock]
  );
  const totalLines = stock.length;
  const belowMin = stock.filter((s) => Number(s.quantity) < Number(s.min_stock_level)).length;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Package size={18} className="text-[var(--text-tertiary)]" />
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">تعداد ردیف</p>
                <p className="text-lg font-bold tabular-nums">{totalLines.toLocaleString('fa-IR')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingDown size={18} className="text-[var(--text-tertiary)]" />
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">ارزش کل موجودی</p>
                <p className="text-lg font-bold tabular-nums">{formatNumber(totalValue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={18} className={belowMin > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-tertiary)]'} />
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">زیر حداقل</p>
                <p className="text-lg font-bold tabular-nums">{belowMin.toLocaleString('fa-IR')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField label="انبار" htmlFor="s_wh">
          <WarehousePicker
            warehouses={warehouses}
            value={warehouseId}
            onChange={handleWarehouseChange}
            placeholder="همه انبارها"
          />
        </FormField>
        <FormField label="جستجو" htmlFor="s_q">
          <div className="relative">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <Input
              id="s_q" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="نام یا کد کالا..."
              className="ps-10"
            />
          </div>
        </FormField>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Package size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {stock.length === 0 ? 'هنوز موجودی ثبت نشده — یک سند ورود ثبت کنید' : 'موردی پیدا نشد'}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-24">کد</th>
                <th className="px-3 py-2 text-start">کالا</th>
                <th className="px-3 py-2 text-start">انبار</th>
                <th className="px-3 py-2 text-end w-24">موجودی</th>
                <th className="px-3 py-2 text-end w-32">قیمت میانگین</th>
                <th className="px-3 py-2 text-end w-36">ارزش کل</th>
                <th className="px-3 py-2 w-24">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const qty = Number(s.quantity);
                const min = Number(s.min_stock_level);
                const reorder = s.reorder_point ? Number(s.reorder_point) : null;
                const isBelow = qty < min;
                const isReorder = reorder !== null && qty <= reorder && !isBelow;

                return (
                  <tr key={`${s.product_id}-${s.warehouse_id}`}
                      className={cn(
                        'border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]',
                        isBelow && 'bg-[var(--danger-bg)]'
                      )}
                  >
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{s.product_code}</td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/tenants/${tenantId}/inventory/reports/kardex?product=${s.product_id}`}
                        className="text-[var(--text-primary)] hover:underline"
                      >
                        {s.product_name}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-secondary)]">{s.warehouse_name}</td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {formatNumber(qty)} <span className="text-xs text-[var(--text-tertiary)]">{s.base_unit}</span>
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                      {formatNumber(s.avg_cost)}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">
                      {formatNumber(s.total_value)}
                    </td>
                    <td className="px-3 py-2">
                      {isBelow && <Badge variant="danger">زیر حداقل</Badge>}
                      {isReorder && <Badge variant="warning">نقطه سفارش</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-[var(--text-tertiary)]">
        {filtered.length} از {stock.length} ردیف
      </p>
    </div>
  );
}
