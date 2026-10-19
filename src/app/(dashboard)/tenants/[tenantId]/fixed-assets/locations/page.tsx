import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { LocationsManager } from '@/features/fixedassets/components/Catalogs';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'محل‌ها و تحویل‌گیرندگان' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const base = await loadBase(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-5 mt-1 text-2xl font-bold">محل‌های استقرار و تحویل‌گیرندگان</h1>
      <LocationsManager tenantId={tenantId} locations={base.locations} custodians={base.custodians} canEdit={base.can.locations} />
    </TenantModulePageContainer>
  );
}
