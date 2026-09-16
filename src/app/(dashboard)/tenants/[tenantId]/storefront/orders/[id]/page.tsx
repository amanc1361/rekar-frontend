import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getStorefrontOrderAction } from '@/features/storefront/actions';
import { StagePicker } from '@/features/stages/components/StagePicker';
import { StorefrontOrderDetail } from '@/features/storefront/components/StorefrontOrderDetail';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'جزئیات سفارش' };

export default async function OrderDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const result = await getStorefrontOrderAction(tenantId, id);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-2">
        {result.status === 'error' ? (
          <Alert variant="danger">{result.message}</Alert>
        ) : (
          <>
            <div className="mb-4">
              <StagePicker tenantId={tenantId} refType="customer_order" refId={id} />
            </div>
            <StorefrontOrderDetail tenantId={tenantId} initial={result.data} />
          </>
        )}
      </div>
    </TenantModulePageContainer>
  );
}
