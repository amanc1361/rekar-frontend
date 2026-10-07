import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getAssetAction } from '@/features/fixedassets/actions';
import { AssetForm } from '@/features/fixedassets/components/AssetForm';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'ویرایش دارایی' };

export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  const [base, asset] = await Promise.all([loadBase(tenantId), getAssetAction(tenantId, id)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-5 mt-1 text-2xl font-bold">ویرایش کارت دارایی</h1>
      {asset.status === 'error' ? <Alert variant="danger">{asset.message}</Alert> : (
        <AssetForm tenantId={tenantId} categories={base.categories} locations={base.locations} custodians={base.custodians} asset={asset.data} />
      )}
    </TenantModulePageContainer>
  );
}
