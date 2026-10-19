'use client';

// چاپ کارت حساب تفصیلی روی قالب واحد (PrintSheet)
import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { ledgerColumns, ledgerOpening, reportMeta, usePrintRequest } from '@/features/accounting/print/reportSheet';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting, FSLReport, FSLRow, Tenant } from '@/types/api';

type Props = { report: FSLReport; filter: ReportFilterValue; fiscalYears: FiscalYearAccounting[]; tenant: Tenant | null; printDateTime?: string };

export function FloatingSubLedgerPrintView({ report, filter, fiscalYears, tenant }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  return (
    <PrintSheet<FSLRow> title="کارت حساب تفصیلی" onDone={done}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={reportMeta(<>تفصیلی: <b>{toFa(report.sub_code)} — {report.sub_name}</b>{report.dimension_type ? ` (${report.dimension_type})` : ''}</>, filter, fiscalYears)}
      columns={ledgerColumns<FSLRow>({ account: true })} rows={report.rows} opening={ledgerOpening(report.opening_balance)} totalLabel="جمع گردش دوره" />
  );
}
