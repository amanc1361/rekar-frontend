import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { BalancesReport } from '@/features/store/party-reports/BalancesReport';
import { CustomersReport } from '@/features/store/party-reports/CustomersReport';
import { PARTY_REPORTS } from '@/features/store/party-reports/defs';
import { LastTransactionsReport } from '@/features/store/party-reports/LastTransactionsReport';
import { LedgerReport } from '@/features/store/party-reports/LedgerReport';
import { StatementReport } from '@/features/store/party-reports/StatementReport';

export default async function PartyReportPage({ params, searchParams }: {
  params: Promise<{ tenantId: string; report: string }>; searchParams: Promise<{ party?: string }>;
}) {
  const { tenantId, report } = await params;
  const { party } = await searchParams;
  const meta = PARTY_REPORTS.find((r) => r.key === report);
  if (!meta) notFound();
  const ctx = await loadPermissions(tenantId);
  if (!hasPermission(ctx, meta.perm)) notFound();
  const t = ctx.tenantDetails?.tenant;
  const company = t ? t.legal_name || t.name : '';
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"><RouteBreadcrumbs tenantId={tenantId} /></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">{meta.title}</h1>
      {report === 'debtors' || report === 'creditors' || report === 'zero' ? <BalancesReport tenantId={tenantId} kind={report} />
        : report === 'ledger' ? <LedgerReport tenantId={tenantId} initialParty={party} company={company} />
        : report === 'statement' ? <StatementReport tenantId={tenantId} initialParty={party} company={company} />
        : report === 'last-transactions' ? <LastTransactionsReport tenantId={tenantId} />
        : <CustomersReport tenantId={tenantId} ranking={report === 'ranking'} />}
    </TenantModulePageContainer>
  );
}
