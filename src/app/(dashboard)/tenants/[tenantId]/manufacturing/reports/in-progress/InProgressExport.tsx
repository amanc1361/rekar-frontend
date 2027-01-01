'use client';

import { inProgressXlsxUrl } from '@/features/reports/xlsxUrls';
import { ReportToolbar } from "@/components/reports";
import type { InProgressRow } from '@/features/manufacturing/types';

export function InProgressExport({ rows, tenantId }: { rows: InProgressRow[]; tenantId: string }) {
  return (
    <ReportToolbar
      paginatedPrint={{
        printClass: 'in-progress-print',
        numericColumns: [3, 4, 5, 6, 9],
        orientation: 'landscape',
      }}
      xlsxUrl={inProgressXlsxUrl()}
      xlsxTenantId={tenantId}
      xlsxDisabled={rows.length === 0}
      printTitle="سفارش‌های در جریان"
      filename="in-progress-orders"
      headers={['شماره', 'کد محصول', 'محصول', 'برنامه‌ریزی', 'تولیدشده', 'ضایعات', 'درصد پیشرفت', 'شروع برنامه', 'پایان برنامه', 'روزهای فعال']}
      rows={rows.map((r) => [
        r.order_no, r.product_code, r.product_name,
        Number(r.planned_qty), Number(r.produced_qty), Number(r.wasted_qty),
        Number(r.progress_pct),
        r.planned_start ?? '', r.planned_end ?? '',
        r.days_in_progress,
      ])}
    />
  );
}
