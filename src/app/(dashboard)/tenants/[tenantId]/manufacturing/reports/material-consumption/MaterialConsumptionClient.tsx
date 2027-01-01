'use client';

import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { materialConsumptionXlsxUrl } from '@/features/reports/xlsxUrls';
import { useState, useTransition, useEffect } from 'react';
import { FileText, Boxes } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { ExportButton } from '@/components/reports';
import { formatNumber, toFa } from '@/lib/utils';
import { reportMaterialConsumptionAction } from '@/features/manufacturing/actions';
import type { MaterialConsumptionRow } from '@/features/manufacturing/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

function defaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function MaterialConsumptionClient({ tenantId }: { tenantId: string }) {
  const def = defaultDateRange();
  const [from, setFrom] = useState(def.from);
  const [to, setTo] = useState(def.to);
  const [rows, setRows] = useState<MaterialConsumptionRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState(false);

  function load() {
    setError(null);
    startTransition(async () => {
      const r = await reportMaterialConsumptionAction(tenantId, from, to);
      if (r.status === 'error') { setError(r.message); return; }
      setRows(r.data);
      setLoaded(true);
    });
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const totalCost = rows.reduce((s, r) => s + Number(r.total_cost), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end" data-no-print>
        <ExcelButton
          tenantId={tenantId}
          url={materialConsumptionXlsxUrl({ from, to, periodLabel: from && to ? `${from} تا ${to}` : undefined })}
          disabled={!rows || rows.length === 0}
        />
      </div>

      <PaginatedTablePrint
        printClass="material-consumption-print"
        title="مصرف مواد اولیه"
        meta={from && to ? [`دوره: ${from} تا ${to}`] : []}
        columns={[
          { header: 'کد ماده', width: '24mm' },
          { header: 'نام ماده' },
          { header: 'واحد', width: '16mm', align: 'center' },
          { header: 'مقدار مصرف', numeric: true },
          { header: 'بهای کل', numeric: true },
          { header: 'تعداد حواله', numeric: true },
        ]}
        rows={rows.map((r) => [
          r.product_code, r.product_name, r.unit,
          formatNumber(r.total_qty), formatNumber(r.total_cost), r.issue_count,
        ])}
      />
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="material-consumption" />
      </div>
      <PrintHeader title="مصرف مواد در دوره" />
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
                  filename="material-consumption"
                  headers={['کد', 'ماده', 'مقدار کل', 'واحد', 'تعداد حواله', 'هزینه کل']}
                  rows={rows.map((r) => [
                    r.product_code, r.product_name,
                    Number(r.total_qty), r.unit, r.issue_count,
                    Number(r.total_cost),
                  ])}
                  totals={[['', 'جمع کل', '', '', '', totalCost]]}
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
            <Boxes size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">
              مصرف موادی در این بازه ثبت نشده است
            </p>
          </CardContent>
        </Card>
      ) : rows.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-2">ماده اولیه</th>
                  <th className="text-end font-medium px-4 py-2">مقدار کل</th>
                  <th className="text-end font-medium px-4 py-2">تعداد حواله</th>
                  <th className="text-end font-medium px-4 py-2">هزینه کل</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.product_id} className="border-t border-[var(--border-secondary)]">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{r.product_name}</div>
                      <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.product_code}</div>
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">
                      {formatNumber(r.total_qty)} {r.unit}
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{toFa(r.issue_count)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums font-semibold">{formatNumber(r.total_cost)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                  <td className="px-4 py-3" colSpan={3}>جمع کل هزینه</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(totalCost)}</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
