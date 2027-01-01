'use client';

import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { productionCostXlsxUrl } from '@/features/reports/xlsxUrls';
import { useState, useTransition, useEffect } from 'react';
import { FileText, Package } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { ExportButton } from '@/components/reports';
import { formatNumber, toFa } from '@/lib/utils';
import { reportProductionCostAction } from '@/features/manufacturing/actions';
import type { ProductionCostRow } from '@/features/manufacturing/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

function defaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function ProductionCostClient({ tenantId }: { tenantId: string }) {
  const def = defaultDateRange();
  const [from, setFrom] = useState(def.from);
  const [to, setTo] = useState(def.to);
  const [rows, setRows] = useState<ProductionCostRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState(false);

  function load() {
    setError(null);
    startTransition(async () => {
      const r = await reportProductionCostAction(tenantId, from, to);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setRows(r.data);
      setLoaded(true);
    });
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const totalCost = rows.reduce((s, r) => s + Number(r.total_cost), 0);
  const totalProduced = rows.reduce((s, r) => s + Number(r.total_produced), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end" data-no-print>
        <ExcelButton
          tenantId={tenantId}
          url={productionCostXlsxUrl({ from, to, periodLabel: from && to ? `${from} تا ${to}` : undefined })}
          disabled={!rows || rows.length === 0}
        />
      </div>

      <PaginatedTablePrint
        printClass="production-cost-print"
        title="بهای تمام‌شده تولید"
        meta={from && to ? [`دوره: ${from} تا ${to}`] : []}
        orientation="landscape"
        columns={[
          { header: 'کد محصول', width: '24mm' },
          { header: 'نام محصول' },
          { header: 'تعداد سفارش', numeric: true },
          { header: 'مقدار تولید', numeric: true },
          { header: 'ضایعات', numeric: true },
          { header: 'بهای کل', numeric: true },
          { header: 'بهای هر واحد', numeric: true },
        ]}
        rows={(rows ?? []).map((r) => [
          r.product_code, r.product_name, r.order_count,
          formatNumber(r.total_produced), formatNumber(r.total_wasted),
          formatNumber(r.total_cost), formatNumber(r.avg_unit_cost),
        ])}
      />
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="production-cost" />
      </div>
      <PrintHeader title="بهای تمام‌شده محصولات" />
      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <FormField label="از تاریخ">
              <JalaliDateInput value={from} onChange={(isoDate) => setFrom(isoDate)} />
            </FormField>
            <FormField label="تا تاریخ">
              <JalaliDateInput value={to} onChange={(isoDate) => setTo(isoDate)} />
            </FormField>
            <div className="flex gap-2">
              <Button onClick={load} loading={pending} iconStart={<FileText size={14} />}>
                تهیه گزارش
              </Button>
              {rows.length > 0 && (
                <ExportButton
                  filename="production-cost"
                  headers={['کد', 'محصول', 'تعداد سفارش', 'تولیدشده', 'ضایعات', 'هزینه کل', 'بهای واحد']}
                  rows={rows.map((r) => [
                    r.product_code,
                    r.product_name,
                    r.order_count,
                    Number(r.total_produced),
                    Number(r.total_wasted),
                    Number(r.total_cost),
                    Number(r.avg_unit_cost),
                  ])}
                  totals={[['', 'جمع کل', '', totalProduced, '', totalCost, '']]}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {loaded && rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Package size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">
              سفارشی تکمیل‌شده در این بازه یافت نشد
            </p>
          </CardContent>
        </Card>
      ) : rows.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-2">محصول</th>
                  <th className="text-end font-medium px-4 py-2">تعداد سفارش</th>
                  <th className="text-end font-medium px-4 py-2">تولیدشده</th>
                  <th className="text-end font-medium px-4 py-2">ضایعات</th>
                  <th className="text-end font-medium px-4 py-2">هزینه کل</th>
                  <th className="text-end font-medium px-4 py-2">بهای واحد</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.product_id} className="border-t border-[var(--border-secondary)]">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{r.product_name}</div>
                      <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.product_code}</div>
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{toFa(r.order_count)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.total_produced)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-[var(--brand-danger)]">
                      {Number(r.total_wasted) > 0 ? formatNumber(r.total_wasted) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.total_cost)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                      {formatNumber(r.avg_unit_cost)}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                  <td className="px-4 py-3">جمع کل</td>
                  <td colSpan={1}></td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(totalProduced)}</td>
                  <td></td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(totalCost)}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
