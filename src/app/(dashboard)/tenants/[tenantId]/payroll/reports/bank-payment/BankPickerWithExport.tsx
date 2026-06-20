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

const FORMAT_OPTIONS = [
  { value: 'generic', label: 'فرمت عمومی' },
  { value: 'mellat',  label: 'بانک ملت' },
  { value: 'tejarat', label: 'بانک تجارت' },
];

type Props = {
  tenantId: string;
  periods: PayrollPeriod[];
  selectedId: string;
  selectedFormat: string;
};

export function BankPickerWithExport({ tenantId, periods, selectedId, selectedFormat }: Props) {
  const router = useRouter();

  function onPeriodChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const qs = new URLSearchParams({ period_id: e.target.value, format: selectedFormat });
    router.push(`?${qs.toString()}`);
  }

  function onFormatChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const qs = new URLSearchParams({ period_id: selectedId, format: e.target.value });
    router.push(`?${qs.toString()}`);
  }

  const downloadHref = (() => {
    if (!selectedId) return '#';
    const qs = new URLSearchParams({ tenantId, format: selectedFormat });
    return `/api/payroll/reports/${selectedId}/bank-payment.csv?${qs.toString()}`;
  })();

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <select
        value={selectedId}
        onChange={onPeriodChange}
        className="h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
      >
        {periods.map((p) => (
          <option key={p.id} value={p.id}>
            {JALALI_MONTHS[p.month_jalali - 1]} {toFa(p.year_jalali)}
          </option>
        ))}
      </select>
      <select
        value={selectedFormat}
        onChange={onFormatChange}
        className="h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
      >
        {FORMAT_OPTIONS.map((f) => (
          <option key={f.value} value={f.value}>{f.label}</option>
        ))}
      </select>
      <a href={downloadHref} download>
        <Button variant="outline" iconStart={<Download size={13} />}>
          دانلود فایل
        </Button>
      </a>
      <PrintButton filename="payroll-bank-payment" />
    </div>
  );
}
