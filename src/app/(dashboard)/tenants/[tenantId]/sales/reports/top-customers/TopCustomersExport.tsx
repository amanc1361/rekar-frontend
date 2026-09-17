'use client';

import { topCustomersXlsxUrl } from '@/features/reports/xlsxUrls';
import { ReportToolbar } from "@/components/reports";

type Row = {
  customer_code: string;
  customer_name: string;
  invoice_count: number | string;
  total_amount: number | string;
};

export function TopCustomersExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.customer_code,
    r.customer_name,
    Number(r.invoice_count),
    Number(r.total_amount),
  ]);
  const total = rows.reduce((s, r) => s + Number(r.total_amount), 0);
  return (
    <ReportToolbar
      paginatedPrint={{
        printClass: 'top-customers-print',
        numericColumns: [2, 3],
      }}
      xlsxUrl={topCustomersXlsxUrl({})}
      xlsxDisabled={rows.length === 0}
      printTitle="مشتریان برتر"
      filename="top-customers"
      headers={['کد', 'مشتری', 'تعداد فاکتور', 'مجموع فروش']}
      rows={dataRows}
      totals={[['', 'جمع کل', '', total]]}
    />
  );
}
