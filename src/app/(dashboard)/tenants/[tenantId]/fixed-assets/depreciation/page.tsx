import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listRunsAction } from '@/features/fixedassets/actions';
import { DepreciationWorkbench } from '@/features/fixedassets/components/Depreciation';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'استهلاک دارایی‌ها' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [base, runs] = await Promise.all([loadBase(tenantId), listRunsAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">استهلاک دارایی‌ها</h1>
      <p className="mb-5 text-sm text-[var(--text-tertiary)]">پیش‌نمایش، ثبت گروهی (یک سند حسابداری برای دوره) و ابطال آخرین اجرا</p>
      <DepreciationWorkbench tenantId={tenantId} runs={runs.status === 'success' ? runs.data : []} categories={base.categories}
        locations={base.locations} canPost={base.can.depreciation} />
    </TenantModulePageContainer>
  );
}
