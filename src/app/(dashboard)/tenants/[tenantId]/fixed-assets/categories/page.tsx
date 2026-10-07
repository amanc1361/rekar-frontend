import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { CategoriesManager } from '@/features/fixedassets/components/Catalogs';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'گروه‌های دارایی' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const base = await loadBase(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">گروه‌های دارایی</h1>
      <p className="mb-5 text-sm text-[var(--text-tertiary)]">پیش‌فرض‌های عمر مفید و روش استهلاک؛ هر گروه تفصیلی حسابداری خودش را دارد</p>
      <CategoriesManager tenantId={tenantId} items={base.categories} canEdit={base.can.categories} />
    </TenantModulePageContainer>
  );
}
