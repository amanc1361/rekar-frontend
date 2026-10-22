import { requireRetailOperation } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getServiceAction } from '@/features/store/services/actions';
import { ServiceForm } from '@/features/store/services/ServiceForm';

export const metadata = { title: 'خدمت' };

export default async function ServicePage({ params }: { params: Promise<{ tenantId: string; serviceId: string }> }) {
  const { tenantId, serviceId } = await params;
  await requireRetailOperation(tenantId, 'updateService');
  const r = await getServiceAction(tenantId, serviceId);
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">{r.status === 'success' ? r.data.description : 'خدمت'}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <ServiceForm tenantId={tenantId} existing={r.data} />}
    </TenantModulePageContainer>
  );
}
