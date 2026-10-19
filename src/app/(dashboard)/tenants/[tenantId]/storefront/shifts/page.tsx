import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { ShiftsReport } from '@/features/pos/ShiftsReport';
import { getTenantAction } from '@/features/tenant/actions/tenant';

export const metadata = { title: 'گزارش شیفت‌ها' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [regs, tenant] = await Promise.all([listRegistersAction(tenantId), getTenantAction(tenantId)]);
  const company = tenant.status === 'success' ? tenant.data.tenant.legal_name || tenant.data.tenant.name : '';
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-5 mt-1 text-2xl font-bold">گزارش شیفت‌ها</h1>
      {regs.status === 'error' ? <Alert variant="danger">{regs.message}</Alert> : <ShiftsReport tenantId={tenantId} registers={regs.data} company={company} />}
    </TenantModulePageContainer>
  );
}
