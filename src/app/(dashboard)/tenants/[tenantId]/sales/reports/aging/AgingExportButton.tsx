'use client';

import { receivablesAgingXlsxUrl } from '@/features/reports/xlsxUrls';
import { ReportToolbar } from "@/components/reports";

type Row = {
  customer_code: string;
  customer_name: string;
  current: number | string;
  overdue_1_30: number | string;
  overdue_31_60: number | string;
  overdue_61_90: number | string;
  overdue_90_plus: number | string;
  total: number | string;
};

export function AgingExportButton({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.customer_code,
    r.customer_name,
    Number(r.current),
    Number(r.overdue_1_30),
    Number(r.overdue_31_60),
    Number(r.overdue_61_90),
    Number(r.overdue_90_plus),
    Number(r.total),
  ]);

  // ردیف جمع
  const totals = rows.reduce(
    (acc, r) => ({
      current: acc.current + Number(r.current),
      d1_30: acc.d1_30 + Number(r.overdue_1_30),
      d31_60: acc.d31_60 + Number(r.overdue_31_60),
      d61_90: acc.d61_90 + Number(r.overdue_61_90),
      d90_plus: acc.d90_plus + Number(r.overdue_90_plus),
      total: acc.total + Number(r.total),
    }),
    { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0, total: 0 },
  );

  return (
    <ReportToolbar
      paginatedPrint={{
        printClass: 'aging-print',
        numericColumns: [2, 3, 4, 5, 6, 7],
        orientation: 'landscape',
      }}
      xlsxUrl={receivablesAgingXlsxUrl()}
      xlsxDisabled={rows.length === 0}
      printTitle="تحلیل سنی دریافتنی‌ها"
      filename="aging-report"
      headers={['کد', 'مشتری', 'جاری', '1-30 روز', '31-60 روز', '61-90 روز', '+90 روز', 'جمع']}
      rows={dataRows}
      totals={[['', 'جمع کل', totals.current, totals.d1_30, totals.d31_60, totals.d61_90, totals.d90_plus, totals.total]]}
    />
  );
}
