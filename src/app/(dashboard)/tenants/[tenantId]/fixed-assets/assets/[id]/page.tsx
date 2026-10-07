import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { assetHistoryAction, getAssetAction, listAttachmentsAction } from '@/features/fixedassets/actions';
import { AssetDetail } from '@/features/fixedassets/components/AssetDetail';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'کارت دارایی' };

export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  const [base, asset, history, atts] = await Promise.all([
    loadBase(tenantId), getAssetAction(tenantId, id), assetHistoryAction(tenantId, id), listAttachmentsAction(tenantId, id),
  ]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {asset.status === 'error' ? <Alert variant="danger">{asset.message}</Alert> : (
        <AssetDetail tenantId={tenantId} asset={asset.data} history={history.status === 'success' ? history.data : { events: [], transfers: [] }}
          attachments={atts.status === 'success' ? atts.data : []} locations={base.locations} custodians={base.custodians} can={base.can} />
      )}
    </TenantModulePageContainer>
  );
}
