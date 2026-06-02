'use client';

import { ExportButton, type CSVExportConfig } from './ExportButton';
import { PrintButton, PrintHeader } from '@/components/print';

type ReportToolbarProps = CSVExportConfig & {
  /** نمایش دکمه PDF/print */
  showPdf?: boolean;
  /** نام فایل PDF (در غیر این صورت از filename استفاده می‌شود) */
  pdfFilename?: string;
  /** عنوان گزارش برای header در حالت print (اگر داده شود، PrintHeader هم render می‌شود) */
  printTitle?: string;
  /** نام شرکت برای header print */
  printTenantName?: string;
  /** سال مالی برای header print */
  printFiscalYearName?: string;
  /** دوره برای header print */
  printPeriod?: string;
};

/**
 * ReportToolbar — toolbar یکپارچه برای صفحات گزارش
 *
 * شامل دکمه‌های:
 *   - خروجی اکسل (CSV با BOM)
 *   - خروجی PDF (browser print → Save as PDF)
 *
 * اگر `printTitle` داده شود، یک PrintHeader مخفی هم render می‌شود
 * که در حالت print ظاهر می‌گردد.
 */
export function ReportToolbar({
  filename, headers, rows, totals,
  showPdf = true, pdfFilename,
  printTitle, printTenantName, printFiscalYearName, printPeriod,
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
        <ExportButton filename={filename} headers={headers} rows={rows} totals={totals} />
        {showPdf && (
          <PrintButton filename={pdfFilename || filename} />
        )}
      </div>
    </>
  );
}
