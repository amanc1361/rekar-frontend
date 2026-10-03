import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { ChequeView } from '@/features/treasury/cheques/ChequeView';
import { getChequeAction } from '@/features/treasury/core/actions';
import type { ChequeDirection } from '@/features/treasury/core/types';

export const metadata = { title: 'چک' };

export default async function ChequePage({ params }: { params: Promise<{ tenantId: string; direction: string; id: string }> }) {
  const { tenantId, direction, id } = await params;
  if (direction !== 'received' && direction !== 'issued') notFound();
  await requirePermission(tenantId, 'treasury:read');
  const [ctx, r] = await Promise.all([loadPermissions(tenantId), getChequeAction(direction as ChequeDirection, tenantId, id)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {direction === 'received' ? 'چک دریافتی' : 'چک صادره'}{r.status === 'success' ? ` ${r.data.cheque_number}` : ''}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : <ChequeView tenantId={tenantId} cheque={r.data} canOperate={hasPermission(ctx, 'treasury:cheque:operate')} />}
    </TenantModulePageContainer>
  );
}
