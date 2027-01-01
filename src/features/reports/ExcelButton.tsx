'use client';

import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui';
import { downloadReportXlsx } from './downloadXlsx';

type Props = {
  /** آدرس خروجی xlsx — از xlsxUrls.ts */
  url: string;
  /** شرکت جاری؛ برای هدر X-Tenant-ID در دانلود احرازشده لازم است */
  tenantId: string;
  /** غیرفعال وقتی گزارشی برای خروجی نیست */
  disabled?: boolean;
  label?: string;
};

/**
 * ExcelButton — دکمه‌ی خروجی Excel گزارش‌ها.
 * دانلود احرازشده با fetch انجام می‌شود (downloadReportXlsx)؛ بازکردن
 * مستقیم آدرس بدون هدر Authorization و شرکت، از بک‌اند ۴۰۱ می‌گرفت.
 */
export function ExcelButton({ url, tenantId, disabled, label = 'خروجی Excel' }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = () => {
    setError(null);
    setPending(true);
    downloadReportXlsx(url, tenantId)
      .catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'))
      .finally(() => setPending(false));
  };

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        loading={pending}
        iconStart={<FileSpreadsheet size={14} />}
        onClick={download}
      >
        {label}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </span>
      )}
    </span>
  );
}
