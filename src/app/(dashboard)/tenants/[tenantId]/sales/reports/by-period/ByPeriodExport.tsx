'use client';

import { salesByPeriodXlsxUrl } from '@/features/reports/xlsxUrls';
import { ReportToolbar } from "@/components/reports";

type Row = {
  period: string;
  invoice_count: number;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paid_amount: string;
  balance: string;
};

export function ByPeriodExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.period,
    Number(r.invoice_count),
    Number(r.subtotal),
    Number(r.discount),
    Number(r.tax),
    Number(r.total),
    Number(r.paid_amount),
    Number(r.balance),
  ]);
  const sum = rows.reduce((acc, r) => ({
    subtotal: acc.subtotal + Number(r.subtotal),
    discount: acc.discount + Number(r.discount),
    tax: acc.tax + Number(r.tax),
    total: acc.total + Number(r.total),
    paid: acc.paid + Number(r.paid_amount),
    balance: acc.balance + Number(r.balance),
  }), { subtotal: 0, discount: 0, tax: 0, total: 0, paid: 0, balance: 0 });
  return (
    <ReportToolbar
      paginatedPrint={{
        printClass: 'by-period-print',
        numericColumns: [1, 2, 3, 4, 5, 6, 7],
        orientation: 'landscape',
      }}
      xlsxUrl={salesByPeriodXlsxUrl({})}
      xlsxDisabled={rows.length === 0}
      printTitle="فروش ماهیانه"
      filename="sales-by-period"
      headers={['دوره', 'تعداد فاکتور', 'جمع', 'تخفیف', 'مالیات', 'کل', 'پرداختی', 'مانده']}
      rows={dataRows}
      totals={[['جمع کل', '', sum.subtotal, sum.discount, sum.tax, sum.total, sum.paid, sum.balance]]}
    />
  );
}
