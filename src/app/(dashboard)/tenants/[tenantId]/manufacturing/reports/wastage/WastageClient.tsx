'use client';

import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { ExcelButton } from '@/features/reports/ExcelButton';
import { wastageXlsxUrl } from '@/features/reports/xlsxUrls';
import { useState, useTransition, useEffect } from 'react';
import { FileText, TrendingDown } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { ExportButton } from '@/components/reports';
import { formatNumber, toFa } from '@/lib/utils';
import { reportWastageAction } from '@/features/manufacturing/actions';
import type { WastageRow } from '@/features/manufacturing/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

function defaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function wastageVariant(pct: number): 'success' | 'warning' | 'danger' {
  if (pct < 3) return 'success';
  if (pct < 10) return 'warning';
  return 'danger';
}

export function WastageClient({ tenantId }: { tenantId: string }) {
  const def = defaultDateRange();
  const [from, setFrom] = useState(def.from);
  const [to, setTo] = useState(def.to);
  const [rows, setRows] = useState<WastageRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState(false);

  function load() {
    setError(null);
    startTransition(async () => {
      const r = await reportWastageAction(tenantId, from, to);
      if (r.status === 'error') { setError(r.message); return; }
      setRows(r.data);
      setLoaded(true);
    });
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end" data-no-print>
        <ExcelButton
          tenantId={tenantId}
          url={wastageXlsxUrl({ from, to, periodLabel: from && to ? `${from} تا ${to}` : undefined })}
          disabled={!rows || rows.length === 0}
        />
      </div>

      <PaginatedTablePrint
        printClass="wastage-print"
        title="تحلیل ضایعات تولید"
        meta={from && to ? [`دوره: ${from} تا ${to}`] : []}
        columns={[
          { header: 'کد محصول', width: '24mm' },
          { header: 'نام محصول' },
          { header: 'برنامه‌ریزی', numeric: true },
          { header: 'تولیدشده', numeric: true },
          { header: 'ضایعات', numeric: true },
          { header: 'درصد ضایعات', numeric: true },
        ]}
        rows={rows.map((r) => [
          r.product_code, r.product_name,
          formatNumber(r.total_planned), formatNumber(r.total_produced),
          formatNumber(r.total_wasted), `${r.wastage_pct}٪`,
        ])}
      />
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="wastage" />
      </div>
      <PrintHeader title="تحلیل ضایعات" />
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
                  filename="wastage-analysis"
                  headers={['کد', 'محصول', 'برنامه‌ریزی', 'تولیدشده', 'ضایعات', 'درصد ضایعات']}
                  rows={rows.map((r) => [
                    r.product_code, r.product_name,
                    Number(r.total_planned),
                    Number(r.total_produced),
                    Number(r.total_wasted),
                    Number(r.wastage_pct),
                  ])}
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
            <TrendingDown size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">
              ضایعاتی در این بازه ثبت نشده — این خبر خوبی است!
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
                  <th className="text-end font-medium px-4 py-2">برنامه‌ریزی</th>
                  <th className="text-end font-medium px-4 py-2">تولیدشده</th>
                  <th className="text-end font-medium px-4 py-2">ضایعات</th>
                  <th className="text-center font-medium px-4 py-2">درصد ضایعات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const pct = Number(r.wastage_pct);
                  return (
                    <tr key={r.product_id} className="border-t border-[var(--border-secondary)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{r.product_name}</div>
                        <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.product_code}</div>
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.total_planned)}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(r.total_produced)}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums text-[var(--brand-danger)]">
                        {formatNumber(r.total_wasted)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant={wastageVariant(pct)} size="sm">
                          {toFa(r.wastage_pct)}٪
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
