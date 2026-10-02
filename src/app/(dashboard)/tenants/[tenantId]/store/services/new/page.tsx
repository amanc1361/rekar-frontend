import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ServiceForm } from '@/features/store/services/ServiceForm';

export const metadata = { title: 'خدمت جدید' };

export default async function NewServicePage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">خدمت جدید</h1>
      <ServiceForm tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
