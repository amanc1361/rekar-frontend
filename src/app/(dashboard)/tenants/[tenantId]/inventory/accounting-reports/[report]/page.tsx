import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCategoriesAction } from '@/features/inventory/actions/catalog';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { KardexReport, StockCardReport } from '@/features/inventory/accounting-reports/Reports';
import { REPORTS } from '@/features/inventory/accounting-reports/types';
import { listTransactionTypesAction } from '@/features/inventory/transactions/actions';
import { loadPermissions, requirePermission } from '@/features/rbac/server/guard';

export default async function InventoryAccountingReportPage({ params, searchParams }: {
  params: Promise<{ tenantId: string; report: string }>; searchParams: Promise<{ variant?: string; from?: string; to?: string }>;
}) {
  const { tenantId, report } = await params;
  const q = await searchParams;
  const meta = REPORTS.find((r) => r.key === report);
  if (!meta) notFound();
  await requirePermission(tenantId, 'inv:accounting_report:read');
  const [ctx, wh, cats, types] = await Promise.all([loadPermissions(tenantId), listWarehousesAction(tenantId), listCategoriesAction(tenantId), listTransactionTypesAction(tenantId)]);
  const t = ctx.tenantDetails?.tenant;
  const common = {
    tenantId, method: meta.method, title: meta.title, company: t ? t.legal_name || t.name : '',
    warehouses: wh.status === 'success' ? wh.data.map((w) => ({ id: w.id, name: w.name })) : [],
    categories: cats.status === 'success' ? cats.data.map((c) => ({ id: c.id, name: c.name })) : [],
    types: types.status === 'success' ? types.data.map((x) => ({ id: x.id, name: x.title, group: x.direction })) : [],
  };
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"><RouteBreadcrumbs tenantId={tenantId} /></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">{meta.title}</h1>
      {meta.kind === 'stock-card' ? <StockCardReport {...common} />
        : <KardexReport {...common} initial={q.variant ? { variant_id: q.variant, from: q.from ?? '', to: q.to ?? '' } : undefined} />}
    </TenantModulePageContainer>
  );
}
