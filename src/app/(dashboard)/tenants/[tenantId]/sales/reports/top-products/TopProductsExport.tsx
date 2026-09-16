'use client';

import { topProductsXlsxUrl } from '@/features/reports/xlsxUrls';
import { ReportToolbar } from "@/components/reports";

type Row = {
  product_code: string;
  product_name: string;
  quantity: number | string;
  revenue: number | string;
};

export function TopProductsExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.product_code,
    r.product_name,
    Number(r.quantity),
    Number(r.revenue),
  ]);
  const total = rows.reduce((s, r) => s + Number(r.revenue), 0);
  return (
    <ReportToolbar
      paginatedPrint={{
        printClass: 'top-products-print',
        numericColumns: [2, 3],
      }}
      xlsxUrl={topProductsXlsxUrl({})}
      xlsxDisabled={rows.length === 0}
      printTitle="کالاهای پرفروش"
      filename="top-products"
      headers={['کد', 'کالا', 'تعداد', 'مجموع فروش']}
      rows={dataRows}
      totals={[['', 'جمع کل', '', total]]}
    />
  );
}
