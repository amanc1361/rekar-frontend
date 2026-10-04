'use client';

// چاپ صورت‌های مالی (ترازنامه + سود و زیان) در یک کار چاپ روی قالب واحد (PrintBatch) — همان ردیف‌سازهای صورت‌های جدا
import { PrintBatch } from '@/components/print/sheet/PrintSheet';
import { statementColumns, statementRows, usePrintRequest } from '@/features/accounting/print/reportSheet';
import type { BalanceSheetReport, PnLReport, Tenant, User } from '@/types/api';
import { buildBalanceSheetPrintRows } from '../balance-sheet/balanceSheetPrint';
import { buildProfitLossPrintRows } from '../profit-loss/profitLossPrint';

type Props = { balanceSheet: BalanceSheetReport; profitLoss: PnLReport; tenant: Tenant | null; user: User | null; fiscalYearName: string; printDateTime?: string };

export function FinancialStatementsPrintView({ balanceSheet, profitLoss, tenant, user, fiscalYearName }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const company = tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined;
  const meta = [fiscalYearName ? `دوره‌ی ${fiscalYearName}` : '', '', ''];
  const bs = buildBalanceSheetPrintRows(balanceSheet);
  return (
    <PrintBatch onDone={done} docs={[
      { title: 'ترازنامه', company, meta, preparedBy: user?.full_name, totalLabel: false, columns: statementColumns(), rows: statementRows([...bs.assetRows, ...bs.liabilityEquityRows]) },
      { title: 'صورت سود و زیان', company, meta, preparedBy: user?.full_name, totalLabel: false, columns: statementColumns(), rows: statementRows(buildProfitLossPrintRows(profitLoss)) },
    ]} />
  );
}
