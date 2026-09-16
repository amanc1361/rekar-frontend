'use client';

import { ExcelButton } from '@/features/reports/ExcelButton';
import { valuationXlsxUrl } from '@/features/reports/xlsxUrls';
import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';

type Row = {
  warehouse_name: string;
  item_count: number;
  total_quantity: string;
  total_value: string;
};

/**
 * ValuationExport — دکمه‌های خروجی + نمای چاپ ارزش موجودی.
 * صفحه‌ی گزارش server component است، پس این بخش جدا و client نگه داشته می‌شود.
 */
export function ValuationExport({ rows }: { rows: Row[] }) {
  const totals = rows.reduce(
    (a, r) => ({
      items: a.items + r.item_count,
      qty: a.qty + Number(r.total_quantity || 0),
      value: a.value + Number(r.total_value || 0),
    }),
    { items: 0, qty: 0, value: 0 },
  );

  return (
    <>
      <div className="flex items-center gap-2" data-no-print>
        <ExcelButton url={valuationXlsxUrl()} disabled={rows.length === 0} />
        <PrintButton filename="inventory-valuation" />
      </div>

      <PaginatedTablePrint
        printClass="valuation-print"
        title="ارزش موجودی انبار"
        meta={[`${toFa(rows.length)} انبار`, `${toFa(totals.items)} ردیف کالا`]}
        columns={[
          { header: 'انبار' },
          { header: 'تعداد ردیف', numeric: true },
          { header: 'جمع مقدار', numeric: true },
          { header: 'ارزش کل', numeric: true },
        ]}
        rows={rows.map((r) => [
          r.warehouse_name,
          toFa(r.item_count),
          formatNumber(r.total_quantity),
          formatNumber(r.total_value),
        ])}
        totals={[
          'جمع کل',
          toFa(totals.items),
          formatNumber(String(totals.qty)),
          formatNumber(String(totals.value)),
        ]}
      />
    </>
  );
}
