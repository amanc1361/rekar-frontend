import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { getVoucherAction } from '@/features/treasury/core/actions';
import { VOUCHER_LABEL, type VoucherKind } from '@/features/treasury/core/types';
import { VoucherView } from '@/features/treasury/vouchers/VoucherView';

export const metadata = { title: 'قبض' };

export default async function VoucherPage({ params }: { params: Promise<{ tenantId: string; kind: string; id: string }> }) {
  const { tenantId, kind, id } = await params;
  if (kind !== 'receipt' && kind !== 'payment') notFound();
  await requirePermission(tenantId, 'treasury:read');
  const [ctx, r] = await Promise.all([loadPermissions(tenantId), getVoucherAction(kind as VoucherKind, tenantId, id)]);
  const t = ctx.tenantDetails?.tenant;
  const company = t ? t.legal_name || t.name : '';
  return (
    <TenantModulePageContainer>
      <div className="print:hidden"><RouteBreadcrumbs tenantId={tenantId} /></div>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)] print:hidden">{VOUCHER_LABEL[kind as VoucherKind]}</h1>
      {r.status === 'error'
        ? <Alert variant="danger">{r.message}</Alert>
        : <VoucherView tenantId={tenantId} voucher={r.data} company={company} canCancel={hasPermission(ctx, 'treasury:voucher:cancel')} canEdit={hasPermission(ctx, 'treasury:voucher:update')} />}
    </TenantModulePageContainer>
  );
}
