'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { AlertTriangle, PackageSearch, RefreshCw, ShoppingCart } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { WarehousePicker } from '@/features/inventory/components/WarehousePicker';
import { reorderSuggestionsAction } from '@/features/inventory/actions';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { reorderSuggestionsXlsxUrl } from '@/features/reports/xlsxUrls';
import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { PrintButton } from '@/components/print';
import { cn, formatNumber, toFa } from '@/lib/utils';
import type { ReorderSuggestion, Warehouse } from '@/types/api';

const URGENCY: Record<string, { label: string; cls: string }> = {
  critical: { label: 'فوری', cls: 'bg-[var(--danger)]/10 text-[var(--danger)]' },
  warning:  { label: 'هشدار', cls: 'bg-[var(--warning)]/10 text-[var(--warning)]' },
  normal:   { label: 'عادی', cls: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]' },
};

export function ReorderSuggestionsClient({
  tenantId, warehouses,
}: { tenantId: string; warehouses: Warehouse[] }) {
  const [warehouseId, setWarehouseId] = useState('');
  const [lookback, setLookback] = useState('30');
  const [coverage, setCoverage] = useState('14');
  const [rows, setRows] = useState<ReorderSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();

  const load = () => {
    setError(null);
    startTransition(async () => {
      const r = await reorderSuggestionsAction(tenantId, {
        warehouse_id: warehouseId || undefined,
        lookback_days: Number(lookback) || 30,
        coverage_days: Number(coverage) || 14,
      });
      if (r.status === 'success') { setRows(r.data); setLoaded(true); }
      else setError(r.message);
    });
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const totalAmount = rows.reduce((s, r) => s + Number(r.estimated_amount || 0), 0);
  const criticalCount = rows.filter((r) => r.urgency === 'critical').length;
  const daysLeftLabel = (v: string) => (Number(v) >= 9999 ? '—' : `${toFa(Number(v).toFixed(1))} روز`);

  return (
    <div className="space-y-5">
      <Card data-no-print>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <FormField label="انبار">
              <WarehousePicker
                warehouses={warehouses}
                value={warehouseId}
                onChange={setWarehouseId}
                placeholder="همه انبارها"
              />
            </FormField>
            <FormField label="سرعت فروش بر اساس (روز)" htmlFor="rs_lb">
              <Input id="rs_lb" type="number" dir="ltr" min="7" value={lookback} onChange={(e) => setLookback(e.target.value)} />
            </FormField>
            <FormField label="افق پوشش (روز)" htmlFor="rs_cv">
              <Input id="rs_cv" type="number" dir="ltr" min="1" value={coverage} onChange={(e) => setCoverage(e.target.value)} />
            </FormField>
            <Button onClick={load} loading={pending} iconStart={<RefreshCw size={14} />}>
              محاسبه‌ی مجدد
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {loaded && rows.length === 0 ? (
        <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <PackageSearch size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            با روند فروش فعلی، کالایی نیاز به سفارش ندارد
          </p>
        </div>
      ) : rows.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-3 flex-wrap" data-no-print>
            <div className="flex items-center gap-3 flex-wrap text-sm">
              <span className="text-[var(--text-secondary)]">
                <b className="text-[var(--text-primary)]">{toFa(rows.length)}</b> قلم نیازمند سفارش
              </span>
              {criticalCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[var(--danger)]">
                  <AlertTriangle size={14} />
                  {toFa(criticalCount)} مورد فوری
                </span>
              )}
              <span className="text-[var(--text-secondary)]">
                مبلغ تقریبی: <b className="text-[var(--text-primary)] tabular-nums">{formatNumber(String(Math.round(totalAmount)))}</b>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ExcelButton url={reorderSuggestionsXlsxUrl({
                warehouseId: warehouseId || undefined,
                lookbackDays: Number(lookback) || 30,
                coverageDays: Number(coverage) || 14,
              })} />
              <PrintButton filename="reorder-suggestions" />
              <Link href={`/tenants/${tenantId}/purchases/documents/new`}>
                <Button size="sm" iconStart={<ShoppingCart size={14} />}>ثبت سفارش خرید</Button>
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-3 py-2.5 text-start font-medium">کالا</th>
                  <th className="px-3 py-2.5 text-end font-medium">موجودی</th>
                  <th className="px-3 py-2.5 text-end font-medium">فروش روزانه</th>
                  <th className="px-3 py-2.5 text-end font-medium">تا اتمام</th>
                  <th className="px-3 py-2.5 text-end font-medium">پیشنهاد سفارش</th>
                  <th className="px-3 py-2.5 text-start font-medium">تأمین‌کننده اخیر</th>
                  <th className="px-3 py-2.5 text-end font-medium">مبلغ تقریبی</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const u = URGENCY[r.urgency] ?? URGENCY.normal;
                  return (
                    <tr key={r.product_id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-[10px]', u.cls)}>{u.label}</span>
                          <div className="min-w-0">
                            <div className="text-[var(--text-primary)] font-medium truncate">{r.product_name}</div>
                            <div className="text-[11px] text-[var(--text-tertiary)] font-mono">{r.product_code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums">
                        {formatNumber(r.on_hand)}
                        <span className="text-[var(--text-tertiary)] text-xs"> {r.base_unit}</span>
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums text-[var(--text-secondary)]">{formatNumber(r.daily_rate)}</td>
                      <td className={cn('px-3 py-2.5 text-end tabular-nums', r.urgency === 'critical' && 'text-[var(--danger)] font-medium')}>
                        {daysLeftLabel(r.days_left)}
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums font-semibold text-[var(--color-brand-600)]">
                        {formatNumber(r.suggested_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--text-secondary)] truncate max-w-[12rem]">{r.supplier_name || '—'}</td>
                      <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.estimated_amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-semibold">
                  <td className="px-3 py-2.5" colSpan={6}>جمع مبلغ تقریبی سفارش</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(String(Math.round(totalAmount)))}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <PaginatedTablePrint
            printClass="reorder-print"
            title="پیشنهاد سفارش خرید"
            meta={[
              `سرعت فروش بر اساس ${toFa(lookback)} روز اخیر — افق پوشش ${toFa(coverage)} روز`,
              `${toFa(rows.length)} قلم نیازمند سفارش`,
            ]}
            orientation="landscape"
            columns={[
              { header: 'کد', width: '20mm' },
              { header: 'نام کالا' },
              { header: 'واحد', width: '14mm', align: 'center' },
              { header: 'موجودی', numeric: true },
              { header: 'فروش روزانه', numeric: true },
              { header: 'تا اتمام', numeric: true },
              { header: 'پیشنهاد سفارش', numeric: true },
              { header: 'تأمین‌کننده', width: '34mm' },
              { header: 'مبلغ تقریبی', numeric: true },
            ]}
            rows={rows.map((r) => [
              r.product_code, r.product_name, r.base_unit,
              formatNumber(r.on_hand), formatNumber(r.daily_rate),
              daysLeftLabel(r.days_left), formatNumber(r.suggested_qty),
              r.supplier_name, formatNumber(r.estimated_amount),
            ])}
            totals={['جمع', '', '', '', '', '', '', '', formatNumber(String(Math.round(totalAmount)))]}
          />
        </>
      )}
    </div>
  );
}
