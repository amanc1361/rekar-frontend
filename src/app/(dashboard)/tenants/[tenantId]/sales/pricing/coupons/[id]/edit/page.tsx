import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getCouponAction } from '@/features/pricing/actions';
import { Alert } from '@/components/ui';
import { CouponFormClient } from '../../new/CouponFormClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'ویرایش کوپن' };

export default async function EditCouponPage({ params }: Props) {
  const { tenantId, id } = await params;
  const r = await getCouponAction(tenantId, id);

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
      <CouponFormClient tenantId={tenantId} mode="edit" initialCoupon={r.data} />
    </TenantModulePageContainer>
  );
}
