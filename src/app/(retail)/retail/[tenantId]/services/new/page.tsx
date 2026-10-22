import { requireRetailOperation } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { ServiceForm } from '@/features/store/services/ServiceForm';

export const metadata = { title: 'خدمت جدید' };

export default async function NewServicePage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailOperation(tenantId, 'createService');
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">خدمت جدید</h1>
      <ServiceForm tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
