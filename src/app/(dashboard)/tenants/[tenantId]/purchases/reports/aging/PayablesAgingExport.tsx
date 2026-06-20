'use client';

import { ReportToolbar } from "@/components/reports";

type Row = {
  supplier_code: string;
  supplier_name: string;
  current: string;
  d_30: string;
  d_60: string;
  d_90: string;
  over_90: string;
  total: string;
};

export function PayablesAgingExport({ rows }: { rows: Row[] }) {
  const dataRows = rows.map((r) => [
    r.supplier_code, r.supplier_name,
    Number(r.current), Number(r.d_30), Number(r.d_60),
    Number(r.d_90), Number(r.over_90), Number(r.total),
  ]);
  const totals = rows.reduce((acc, r) => ({
    current: acc.current + Number(r.current),
    d_30: acc.d_30 + Number(r.d_30),
    d_60: acc.d_60 + Number(r.d_60),
    d_90: acc.d_90 + Number(r.d_90),
    over_90: acc.over_90 + Number(r.over_90),
    total: acc.total + Number(r.total),
  }), { current: 0, d_30: 0, d_60: 0, d_90: 0, over_90: 0, total: 0 });
  return (
    <ReportToolbar
      printTitle="تحلیل سنی پرداختنی‌ها"
      filename="payables-aging"
      headers={['کد', 'تأمین‌کننده', 'جاری', '1-30 روز', '31-60 روز', '61-90 روز', '+90 روز', 'جمع']}
      rows={dataRows}
      totals={[['', 'جمع کل', totals.current, totals.d_30, totals.d_60, totals.d_90, totals.over_90, totals.total]]}
    />
  );
}
