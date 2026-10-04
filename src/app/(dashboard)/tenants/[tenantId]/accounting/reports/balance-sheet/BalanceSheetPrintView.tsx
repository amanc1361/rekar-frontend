'use client';

// چاپ ترازنامه روی قالب واحد (PrintSheet): دارایی‌ها، سپس بدهی‌ها و حقوق صاحبان سهام (ردیف‌های سازنده‌ی موجود)
import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import { jdate, statementColumns, statementRows, usePrintRequest, type StatementLine } from '@/features/accounting/print/reportSheet';
import type { BalanceSheetReport, FiscalYearAccounting, Tenant, User } from '@/types/api';
import { buildBalanceSheetPrintRows } from './balanceSheetPrint';

type Props = {
  report: BalanceSheetReport; fiscalYears: FiscalYearAccounting[]; fiscalYearId: string; asOfDate: string; includeNonFinal: boolean;
  tenant: Tenant | null; user: User | null; printDateTime?: string;
};

export function BalanceSheetPrintView({ report, fiscalYears, fiscalYearId, asOfDate, includeNonFinal, tenant, user }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const { assetRows, liabilityEquityRows } = buildBalanceSheetPrintRows(report);
  const fy = fiscalYears.find((f) => f.id === fiscalYearId);
  return (
    <PrintSheet<StatementLine> title="ترازنامه" onDone={done} preparedBy={user?.full_name} totalLabel={false}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={[<>تا تاریخ: <b>{jdate(asOfDate || fy?.end_date)}</b></>, fy ? `دوره‌ی ${fy.name}` : '', includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد دائم']}
      columns={statementColumns()} rows={statementRows([...assetRows, ...liabilityEquityRows])} />
  );
}
