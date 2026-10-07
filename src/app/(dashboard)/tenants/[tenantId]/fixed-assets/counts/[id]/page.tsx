import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getCountAction } from '@/features/fixedassets/actions';
import { CountSheet } from '@/features/fixedassets/components/Counts';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'شمارش فیزیکی' };

export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  const [base, c] = await Promise.all([loadBase(tenantId), getCountAction(tenantId, id)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {c.status === 'error' ? <Alert variant="danger">{c.message}</Alert> : (
        <>
          <h1 className="mb-3 mt-1 text-2xl font-bold">شمارش {c.data.count_no}</h1>
          <CountSheet tenantId={tenantId} count={c.data} locations={base.locations} canManage={base.can.counts} />
        </>
      )}
    </TenantModulePageContainer>
  );
}
