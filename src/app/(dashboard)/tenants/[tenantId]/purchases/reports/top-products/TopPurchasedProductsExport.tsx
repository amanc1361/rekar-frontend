'use client';

import { ReportToolbar } from "@/components/reports";

type Row = {
  product_code: string;
  product_name: string;
  quantity: string;
  total_amount: string;
};

export function TopPurchasedProductsExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.product_code, r.product_name,
    Number(r.quantity), Number(r.total_amount),
  ]);
  const total = rows.reduce((s, r) => s + Number(r.total_amount), 0);
  return (
    <ReportToolbar
      printTitle="کالاهای پرخرید"
      filename="top-purchased-products"
      headers={['کد', 'کالا', 'تعداد', 'مجموع خرید']}
      rows={dataRows}
      totals={[['', 'جمع کل', '', total]]}
    />
  );
}
