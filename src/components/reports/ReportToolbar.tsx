'use client';

import { useState } from 'react';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';

import { ExportButton, type CSVExportConfig } from './ExportButton';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui';
import { PrintHeader } from '@/components/print';
import { PaginatedTablePrint } from '@/components/print/PaginatedTablePrint';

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
  /** شرکت جاری؛ برای دانلود احرازشده‌ی xlsx لازم است */
  xlsxTenantId?: string;
  /** غیرفعال‌کردن دکمه‌ی Excel (مثلاً وقتی گزارشی نیست) */
  xlsxDisabled?: boolean;
  /**
   * چاپ صفحه‌بندی‌شده — اگر داده شود، به‌جای PrintHeader ساده یک نمای چاپ
   * کامل با سربرگ در هر صفحه، شماره‌ی صفحه و شکست دقیق ردیف رندر می‌شود.
   * همان headers/rows/totals خروجی CSV استفاده می‌شوند.
   */
  paginatedPrint?: {
    /** کلاس یکتا برای ایزوله‌کردن استایل چاپ */
    printClass: string;
    /** خطوط توضیحی: بازه، فیلترها */
    meta?: string[];
    /** ستون‌هایی که عددی‌اند (ایندکس) — برای ترازبندی و tabular-nums */
    numericColumns?: number[];
    orientation?: 'portrait' | 'landscape';
  };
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
  xlsxUrl, xlsxTenantId, xlsxDisabled, paginatedPrint,
}: ReportToolbarProps) {
  const [xlsxPending, setXlsxPending] = useState(false);
  const [xlsxError, setXlsxError] = useState<string | null>(null);
  const downloadXlsx = () => {
    if (!xlsxUrl || !xlsxTenantId) return;
    setXlsxError(null);
    setXlsxPending(true);
    downloadReportXlsx(xlsxUrl, xlsxTenantId)
      .catch((e) => setXlsxError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'))
      .finally(() => setXlsxPending(false));
  };
  const numeric = new Set(paginatedPrint?.numericColumns ?? []);

  return (
    <>
      {paginatedPrint && printTitle && (
        <PaginatedTablePrint
          printClass={paginatedPrint.printClass}
          title={printTitle}
          tenantName={printTenantName}
          meta={paginatedPrint.meta ?? [printPeriod, printFiscalYearName].filter(Boolean) as string[]}
          orientation={paginatedPrint.orientation}
          columns={headers.map((h, i) => ({ header: h, numeric: numeric.has(i) }))}
          rows={rows.map((r) => r.map((c) => (c ?? '') as string | number))}
          totals={totals?.[0]?.map((c) => (c ?? '') as string | number)}
        />
      )}
      {!paginatedPrint && printTitle && (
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
            disabled={xlsxDisabled || !xlsxTenantId}
            loading={xlsxPending}
            iconStart={<FileSpreadsheet size={14} />}
            onClick={downloadXlsx}
          >
            خروجی Excel
          </Button>
        )}
        {xlsxError && (
          <span role="alert" className="text-xs text-[var(--danger)]">{xlsxError}</span>
        )}
        <ExportButton filename={filename} headers={headers} rows={rows} totals={totals} />
      </div>
    </>
  );
}
