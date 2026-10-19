import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requirePermission } from '@/features/rbac/server/guard';
import { TransferForm } from '@/features/treasury/transfers/TransferForm';

export const metadata = { title: 'انتقال وجه داخلی جدید' };

export default async function NewTransferPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'treasury:transfer:create');
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">انتقال وجه داخلی جدید</h1>
      <TransferForm tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
