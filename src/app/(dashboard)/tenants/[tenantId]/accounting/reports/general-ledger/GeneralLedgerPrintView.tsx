'use client';

// چاپ دفتر کل روی قالب واحد (PrintSheet): مانده‌ی اول دوره، انتقال جمع و مانده بین صفحه‌ها
import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { ledgerColumns, ledgerOpening, reportMeta, usePrintRequest } from '@/features/accounting/print/reportSheet';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting, GLReport, GLRow, LedgerAccount, Tenant, User } from '@/types/api';

type Props = {
  report: GLReport; account: LedgerAccount; filter: ReportFilterValue; fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null; user: User | null; printDateTime?: string;
};

export function GeneralLedgerPrintView({ report, filter, fiscalYears, tenant, user }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  return (
    <PrintSheet<GLRow> title="دفتر کل" onDone={done} preparedBy={user?.full_name}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={reportMeta(<>حساب: <b>{toFa(report.account_code)} — {report.account_name}</b></>, filter, fiscalYears)}
      columns={ledgerColumns<GLRow>()} rows={report.rows} opening={ledgerOpening(report.opening_balance)} totalLabel="جمع گردش دوره" />
  );
}
