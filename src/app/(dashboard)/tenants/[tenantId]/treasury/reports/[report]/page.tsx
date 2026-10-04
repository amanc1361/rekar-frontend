import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasAny, hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { REPORT_MENU, REPORTS } from '@/features/treasury/reports/defs';
import { LiquidityReport } from '@/features/treasury/reports/LiquidityReport';
import { TabularReport } from '@/features/treasury/reports/TabularReport';
import { TurnoverReport } from '@/features/treasury/reports/TurnoverReport';

export default async function TreasuryReportPage({ params, searchParams }: {
  params: Promise<{ tenantId: string; report: string }>; searchParams: Promise<{ account?: string; party?: string }>;
}) {
  const { tenantId, report } = await params;
  const q = await searchParams;
  const meta = REPORT_MENU.find((r) => r.key === report && !r.href);
  if (!meta) notFound();
  const ctx = await loadPermissions(tenantId);
  // گردش حساب شخص گزارش دفتر حسابداری است: با دسترسی گزارش خزانه یا گزارش حسابداری
  const allowed = report === 'party-turnover' ? hasAny(ctx, ['treasury:report:read', 'acc:report:read']) : hasPermission(ctx, 'treasury:report:read');
  if (!allowed) notFound();
  const t = ctx.tenantDetails?.tenant;
  const company = t ? t.legal_name || t.name : '';
  const def = REPORTS.find((r) => r.key === report);
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"><RouteBreadcrumbs tenantId={tenantId} /></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">{meta.title}</h1>
      {def ? <TabularReport tenantId={tenantId} reportKey={def.key} canMessage={hasPermission(ctx, 'treasury:message:send')} />
        : report === 'liquidity' ? <LiquidityReport tenantId={tenantId} company={company} />
        : <TurnoverReport tenantId={tenantId} kind={report === 'party-turnover' ? 'party' : 'cash-account'} initialId={report === 'party-turnover' ? q.party : q.account} company={company} />}
    </TenantModulePageContainer>
  );
}
