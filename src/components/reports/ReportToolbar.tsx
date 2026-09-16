'use client';

import { ExportButton, type CSVExportConfig } from './ExportButton';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui';
import { PrintHeader } from '@/components/print';

type ReportToolbarProps = CSVExportConfig & {
  /** عنوان گزارش برای header در حالت print (اگر داده شود، PrintHeader هم render می‌شود) */
  printTitle?: string;
  /** نام شرکت برای header print */
  printTenantName?: string;
  /** دوره مالی برای header print */
  printFiscalYearName?: string;
  /** دوره برای header print */
  printPeriod?: string;
  /**
   * آدرس خروجی Excel واقعی (xlsx) — از features/reports/xlsxUrls.
   * اگر داده شود، کنار خروجی CSV یک دکمه‌ی Excel هم نمایش داده می‌شود.
   * تفاوت با CSV: راست‌به‌چپ، فرمت عددی، عنوان و بازه، فریز هدر.
   */
  xlsxUrl?: string;
  /** غیرفعال‌کردن دکمه‌ی Excel (مثلاً وقتی گزارشی نیست) */
  xlsxDisabled?: boolean;
};

/**
 * ReportToolbar — toolbar یکپارچه برای صفحات گزارش
 *
 * شامل دکمه‌های:
 *   - خروجی Excel واقعی (xlsx) — وقتی xlsxUrl داده شود
 *   - خروجی CSV (با BOM برای فارسی)
 *
 * اگر `printTitle` داده شود، یک PrintHeader مخفی هم render می‌شود
 * که در حالت print ظاهر می‌گردد.
 */
export function ReportToolbar({
  filename, headers, rows, totals,
  printTitle, printTenantName, printFiscalYearName, printPeriod,
  xlsxUrl, xlsxDisabled,
}: ReportToolbarProps) {
  return (
    <>
      {printTitle && (
        <PrintHeader
          title={printTitle}
          tenantName={printTenantName}
          fiscalYearName={printFiscalYearName}
          period={printPeriod}
        />
      )}
      <div className="flex items-center gap-2" data-no-print>
        {xlsxUrl && (
          <Button
            variant="secondary"
            size="sm"
            disabled={xlsxDisabled}
            iconStart={<FileSpreadsheet size={14} />}
            onClick={() => window.open(xlsxUrl, '_blank')}
          >
            خروجی Excel
          </Button>
        )}
        <ExportButton filename={filename} headers={headers} rows={rows} totals={totals} />
      </div>
    </>
  );
}
