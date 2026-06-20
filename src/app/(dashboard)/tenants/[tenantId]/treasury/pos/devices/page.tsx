import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDevicesAction } from '@/features/pos/actions';
import { Alert } from '@/components/ui';
import { DevicesListClient } from './DevicesListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'دستگاه‌های POS' };

export default async function DevicesPage({ params }: Props) {
  const { tenantId } = await params;
  const r = await listDevicesAction(tenantId);

  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{r.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DevicesListClient tenantId={tenantId} initialDevices={r.data} />
    </TenantModulePageContainer>
  );
}
