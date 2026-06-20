'use client';

import { ReportToolbar } from "@/components/reports";

type Row = {
  supplier_code: string;
  supplier_name: string;
  invoice_count: number | string;
  total_amount: string;
};

export function TopSuppliersExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.supplier_code, r.supplier_name,
    Number(r.invoice_count), Number(r.total_amount),
  ]);
  const total = rows.reduce((s, r) => s + Number(r.total_amount), 0);
  return (
    <ReportToolbar
      printTitle="تامین‌کنندگان برتر"
      filename="top-suppliers"
      headers={['کد', 'تأمین‌کننده', 'تعداد فاکتور', 'مجموع خرید']}
      rows={dataRows}
      totals={[['', 'جمع کل', '', total]]}
    />
  );
}
