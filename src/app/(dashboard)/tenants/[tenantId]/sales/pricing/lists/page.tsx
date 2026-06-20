import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPriceListsAction } from '@/features/pricing/actions';
import { Alert } from '@/components/ui';
import { PriceListsClient } from './PriceListsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'لیست‌های قیمت' };

export default async function PriceListsPage({ params }: Props) {
  const { tenantId } = await params;
  const r = await listPriceListsAction(tenantId);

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
      <PriceListsClient tenantId={tenantId} initialLists={r.data} />
    </TenantModulePageContainer>
  );
}
