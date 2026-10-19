import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { getTransferAction } from '@/features/treasury/core/actions';
import { TransferView } from '@/features/treasury/transfers/TransferView';

export const metadata = { title: 'انتقال وجه داخلی' };

export default async function TransferPage({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  await requirePermission(tenantId, 'treasury:read');
  const [ctx, r] = await Promise.all([loadPermissions(tenantId), getTransferAction(tenantId, id)]);
  const t = ctx.tenantDetails?.tenant;
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"><RouteBreadcrumbs tenantId={tenantId} /></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">انتقال وجه داخلی</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : <TransferView tenantId={tenantId} transfer={r.data} company={t ? t.legal_name || t.name : ''} canCancel={hasPermission(ctx, 'treasury:voucher:cancel')} />}
    </TenantModulePageContainer>
  );
}
