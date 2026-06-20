import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getPriceListAction, listItemsAction } from '@/features/pricing/actions';
import { Alert } from '@/components/ui';
import { PriceListFormClient } from '../../new/PriceListFormClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'ویرایش لیست قیمت' };

export default async function EditPriceListPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [plR, itemsR] = await Promise.all([
    getPriceListAction(tenantId, id),
    listItemsAction(tenantId, id),
  ]);

  if (plR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{plR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <PriceListFormClient
        tenantId={tenantId}
        mode="edit"
        initialList={plR.data}
        initialItems={itemsR.status === 'success' ? itemsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
