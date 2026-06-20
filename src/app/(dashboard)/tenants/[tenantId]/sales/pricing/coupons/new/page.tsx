import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { CouponFormClient } from './CouponFormClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'کوپن جدید' };

export default async function NewCouponPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <CouponFormClient tenantId={tenantId} mode="create" />
    </TenantModulePageContainer>
  );
}
