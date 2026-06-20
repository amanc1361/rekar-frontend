import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listAccountsAction } from '@/features/accounting/actions';
import { listWarehousesAction } from '@/features/inventory/actions';
import { getPurchasesSettingsAction } from '@/features/purchases/actions';
import { SettingsClient } from './SettingsClient';
import { requirePermission } from '@/features/rbac/server/guard';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تنظیمات خرید' };

export default async function PurchasesSettingsPage({ params }: Props) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'purchases:settings:read', `/tenants/${tenantId}/purchases`);

  const [settingsResult, accResult, whResult] = await Promise.all([
    getPurchasesSettingsAction(tenantId),
    listAccountsAction(tenantId),
    listWarehousesAction(tenantId),
  ]);

  if (settingsResult.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{settingsResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases`}>
        ← خرید
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6 tracking-tight">تنظیمات خرید</h1>

      <SettingsClient
        tenantId={tenantId}
        initialSettings={settingsResult.data}
        accounts={accResult.status === 'success' ? accResult.data : []}
        warehouses={whResult.status === 'success' ? whResult.data : []}
      />
    </TenantModulePageContainer>
  );
}
