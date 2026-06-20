import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { PriceListFormClient } from './PriceListFormClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'لیست قیمت جدید' };

export default async function NewPriceListPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <PriceListFormClient tenantId={tenantId} mode="create" />
    </TenantModulePageContainer>
  );
}
