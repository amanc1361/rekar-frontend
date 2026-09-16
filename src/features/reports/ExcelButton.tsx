'use client';

import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui';

type Props = {
  /** آدرس خروجی xlsx — از xlsxUrls.ts */
  url: string;
  /** غیرفعال وقتی گزارشی برای خروجی نیست */
  disabled?: boolean;
  label?: string;
};

/**
 * ExcelButton — دکمه‌ی خروجی Excel گزارش‌ها.
 * فایل مستقیم از سرور می‌آید؛ کافی است آدرس را در تب جدید باز کنیم.
 */
export function ExcelButton({ url, disabled, label = 'خروجی Excel' }: Props) {
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={disabled}
      iconStart={<FileSpreadsheet size={14} />}
      onClick={() => window.open(url, '_blank')}
    >
      {label}
    </Button>
  );
}
