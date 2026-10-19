import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { reportCatalogAction, runReportAction } from '@/features/fixedassets/actions';
import { ReportView } from '@/features/fixedassets/components/ReportView';
import { loadBase } from '@/features/fixedassets/server/load';
import type { PageMeta } from '@/features/fixedassets/types';

export const metadata = { title: 'گزارش دارایی ثابت' };

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string; name: string }>; searchParams: Promise<Record<string, string>> }) {
  const { tenantId, name } = await params;
  const sp = await searchParams;
  const [base, cat] = await Promise.all([loadBase(tenantId), reportCatalogAction(tenantId)]);
  const info = cat.status === 'success' ? cat.data.find((x) => x.name === name) : undefined;
  if (!info) {
    return <TenantModulePageContainer><RouteBreadcrumbs tenantId={tenantId} /><Alert variant="danger">گزارش یافت نشد</Alert></TenantModulePageContainer>;
  }
  // بازه‌ی تاریخ لازم است؛ تا انتخاب کاربر، گزارش اجرا نمی‌شود
  const needsRange = info.filters.includes('range') && name !== 'reconciliation';
  const ready = !needsRange || (sp.from && sp.to);
  const query: Record<string, string> = { per_page: '100' };
  for (const k of ['from', 'to', 'as_of', 'category_id', 'location_id', 'custodian_id', 'cost_center_id', 'asset_id', 'status', 'page']) if (sp[k]) query[k] = sp[k];
  const r = ready && (name !== 'asset_depreciation' || sp.asset_id) ? await runReportAction(tenantId, name, query) : null;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-5 mt-1 text-2xl font-bold">{info.title}</h1>
      <ReportView tenantId={tenantId} info={info} categories={base.categories} locations={base.locations} custodians={base.custodians}
        report={r?.status === 'success' ? r.data.data : null} meta={r?.status === 'success' ? (r.data.meta as PageMeta | undefined) : undefined}
        error={r?.status === 'error' ? r.message : !ready ? 'بازه‌ی تاریخ را انتخاب کنید و «نمایش» را بزنید.' : undefined} />
    </TenantModulePageContainer>
  );
}
