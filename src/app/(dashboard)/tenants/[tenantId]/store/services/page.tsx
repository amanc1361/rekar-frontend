import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ServicesList } from '@/features/store/services/ServicesList';

export const metadata = { title: 'فهرست خدمات' };

export default async function ServicesPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">فهرست خدمات</h1>
      <ServicesList tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
