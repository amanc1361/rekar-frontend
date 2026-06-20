'use client';

import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { toFa } from '@/lib/utils';
import type { PayrollPeriod } from '@/features/payroll/types';

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

type Props = {
  tenantId: string;
  periods: PayrollPeriod[];
  selectedId: string;
  /** نام فایل در URL — مثل insurance.csv */
  exportSuffix: string;
  exportLabel: string;
  /** پارامتر اختیاری مثل format=mellat برای bank-payment */
  exportFormat?: string;
};

export function PeriodPickerWithExport({
  tenantId, periods, selectedId, exportSuffix, exportLabel, exportFormat,
}: Props) {
  const router = useRouter();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    router.push(`?period_id=${e.target.value}`);
  }

  const downloadHref = (() => {
    if (!selectedId) return '#';
    const qs = new URLSearchParams({ tenantId });
    if (exportFormat) qs.set('format', exportFormat);
    return `/api/payroll/reports/${selectedId}/${exportSuffix}?${qs.toString()}`;
  })();

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <label className="text-sm text-[var(--text-tertiary)]">دوره:</label>
      <select
        value={selectedId}
        onChange={onChange}
        className="h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
      >
        {periods.map((p) => (
          <option key={p.id} value={p.id}>
            {JALALI_MONTHS[p.month_jalali - 1]} {toFa(p.year_jalali)} ({p.period_no})
          </option>
        ))}
      </select>
      <a href={downloadHref} download>
        <Button variant="outline" iconStart={<Download size={13} />}>
          {exportLabel}
        </Button>
      </a>
      <PrintButton filename={exportSuffix} />
    </div>
  );
}
