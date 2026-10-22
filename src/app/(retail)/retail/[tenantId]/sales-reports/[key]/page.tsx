import { requireRetailArea } from '@/features/retail/server';
import { notFound } from 'next/navigation';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { listCategoriesAction } from '@/features/inventory/actions/catalog';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { loadPermissions } from '@/features/rbac/server/guard';
import { listSalesReportsAction } from '@/features/store/sales-reports/actions';
import { SalesReport } from '@/features/store/sales-reports/SalesReport';

export default async function SalesReportPage({ params, searchParams }: {
  params: Promise<{ tenantId: string; key: string }>; searchParams: Promise<Record<string, string>>;
}) {
  const { tenantId, key } = await params;
  await requireRetailArea(tenantId, 'salesReports');
  const q = await searchParams;
  // فهرست سرور فقط گزارش‌های مجاز کاربر را دارد؛ گزارش نامجاز ← یافت نشد (API هم ۴۰۳ می‌دهد)
  const [list, ctx] = await Promise.all([listSalesReportsAction(tenantId), loadPermissions(tenantId)]);
  const meta = list.status === 'success' ? list.data.find((r) => r.key === key) : undefined;
  if (!meta) notFound();
  const needsGoods = meta.filters.includes('warehouse_id') || meta.filters.includes('category_id');
  const [wh, cats] = needsGoods ? await Promise.all([listWarehousesAction(tenantId), listCategoriesAction(tenantId)]) : [null, null];
  const t = ctx.tenantDetails?.tenant;
  const initial = Object.fromEntries(Object.entries(q).filter(([k, v]) => typeof v === 'string' && v && (['from', 'to'].includes(k) || meta.filters.includes(k as never))));
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">{meta.title}</h1>
      <SalesReport tenantId={tenantId} meta={meta} company={t ? t.legal_name || t.name : ''} initial={initial}
        warehouses={wh?.status === 'success' ? wh.data.map((w) => ({ id: w.id, name: w.name })) : []}
        categories={cats?.status === 'success' ? cats.data.map((c) => ({ id: c.id, name: c.name })) : []} />
    </TenantModulePageContainer>
  );
}
