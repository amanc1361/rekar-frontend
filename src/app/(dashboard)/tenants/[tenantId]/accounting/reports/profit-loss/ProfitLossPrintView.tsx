'use client';

// چاپ صورت سود و زیان روی قالب واحد (PrintSheet) — ردیف‌های سازنده‌ی موجود
import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import { jdate, statementColumns, statementRows, usePrintRequest, type StatementLine } from '@/features/accounting/print/reportSheet';
import type { FiscalYearAccounting, PnLReport, Tenant, User } from '@/types/api';
import { buildProfitLossPrintRows } from './profitLossPrint';

type Props = {
  report: PnLReport; fiscalYears: FiscalYearAccounting[]; fiscalYearId: string; fromDate: string; toDate: string; includeNonFinal: boolean;
  tenant: Tenant | null; user: User | null; printDateTime?: string;
};

export function ProfitLossPrintView({ report, fiscalYears, fiscalYearId, fromDate, toDate, includeNonFinal, tenant, user }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const fy = fiscalYears.find((f) => f.id === fiscalYearId);
  return (
    <PrintSheet<StatementLine> title="صورت سود و زیان" onDone={done} preparedBy={user?.full_name} totalLabel={false}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={[fy ? `دوره‌ی ${fy.name}` : '', <>از {jdate(fromDate || fy?.start_date)} تا {jdate(toDate || fy?.end_date)}</>, includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد دائم']}
      columns={statementColumns()} rows={statementRows(buildProfitLossPrintRows(report))} />
  );
}
