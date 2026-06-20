import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCouponsAction } from '@/features/pricing/actions';
import { Alert } from '@/components/ui';
import { CouponsClient } from './CouponsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'کوپن‌های تخفیف' };

export default async function CouponsPage({ params }: Props) {
  const { tenantId } = await params;
  const r = await listCouponsAction(tenantId);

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
      <CouponsClient tenantId={tenantId} initialCoupons={r.data} />
    </TenantModulePageContainer>
  );
}
