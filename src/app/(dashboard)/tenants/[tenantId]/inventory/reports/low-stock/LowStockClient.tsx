'use client';

import Link from 'next/link';
import { CheckCircle, AlertTriangle, Package } from 'lucide-react';
import { Alert } from '@/components/ui';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { lowStockXlsxUrl } from '@/features/reports/xlsxUrls';
import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { PrintButton, PrintLayout } from '@/components/print';
import { formatNumber } from '@/lib/utils';
import type { StockBalance } from '@/types/api';

type Props = {
  tenantId: string;
  items: StockBalance[];
};

export function LowStockClient({ tenantId, items }: Props) {
  if (items.length === 0) {
    return (
      <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
        <CheckCircle size={32} className="mx-auto text-[var(--success)]" />
        <p className="mt-3 text-base text-[var(--text-primary)] font-medium">عالی! هیچ کمبودی نداریم</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          همه کالاها بالای حداقل سطح موجودی هستند
        </p>
      </div>
    );
  }

  return (
    <PrintLayout title="گزارش کالاهای کم‌موجود">
      <div className="space-y-4">
        <div className="flex items-center justify-between" data-no-print>
          <Alert variant="warning">
            <p className="text-sm">
              <strong>{items.length} ردیف کمبود</strong> پیدا شد. برای تکمیل موجودی، اقدام به ثبت سند رسید کنید.
            </p>
          </Alert>
          <div className="flex items-center gap-2">
            <ExcelButton url={lowStockXlsxUrl()} disabled={items.length === 0} />
            <PrintButton filename="low-stock" />
          </div>

        <PaginatedTablePrint
          printClass="low-stock-print"
          title="کالاهای نیازمند سفارش"
          meta={[`${items.length} ردیف کمبود`]}
          columns={[
            { header: 'کد کالا', width: '22mm' },
            { header: 'نام کالا' },
            { header: 'انبار', width: '30mm' },
            { header: 'واحد', width: '16mm', align: 'center' },
            { header: 'موجودی', numeric: true },
            { header: 'حداقل', numeric: true },
            { header: 'نقطه سفارش', numeric: true },
          ]}
          rows={items.map((r) => [
            r.product_code, r.product_name, r.warehouse_name, r.base_unit,
            formatNumber(r.quantity), formatNumber(r.min_stock_level),
            r.reorder_point ? formatNumber(r.reorder_point) : '',
          ])}
        />
        </div>

      <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr className="border-b border-[var(--border-primary)]">
              <th className="px-3 py-2 text-start w-24">کد</th>
              <th className="px-3 py-2 text-start">کالا</th>
              <th className="px-3 py-2 text-start w-32">انبار</th>
              <th className="px-3 py-2 text-end w-28">موجودی فعلی</th>
              <th className="px-3 py-2 text-end w-28">حداقل لازم</th>
              <th className="px-3 py-2 text-end w-32">نقطه سفارش</th>
              <th className="px-3 py-2 text-end w-28">کسری</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s, i) => {
              const qty = Number(s.quantity);
              const min = Number(s.min_stock_level);
              const shortfall = min - qty;
              return (
                <tr key={`${s.product_id}-${s.warehouse_id}-${i}`}
                  className="border-b border-[var(--border-primary)] last:border-0 bg-[var(--warning-bg)] hover:bg-[var(--interactive-hover)]"
                >
                  <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{s.product_code}</td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/tenants/${tenantId}/inventory/products/${s.product_id}`}
                      className="text-[var(--text-primary)] hover:underline"
                    >
                      {s.product_name}
                    </Link>
                    <span className="text-xs text-[var(--text-tertiary)] ms-1">({s.base_unit})</span>
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{s.warehouse_name}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)] font-medium">{formatNumber(s.quantity)}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">{formatNumber(s.min_stock_level)}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--text-tertiary)]">{s.reorder_point ? formatNumber(s.reorder_point) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--danger)] font-medium">{formatNumber(shortfall)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
    </PrintLayout>
  );
}
