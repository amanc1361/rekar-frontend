import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getStorefrontSettingsAction } from '@/features/storefront/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { StorefrontSettingsForm } from '@/features/storefront/components/StorefrontSettingsForm';
import { CommerceSettings } from '@/features/shop/CommerceSettings';
import { shopSettingsAction } from '@/features/shop/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listPriceListsAction } from '@/features/inventory/catalog/actions';
import { listAccountsAction } from '@/features/treasury/core/actions';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'فروشگاه آنلاین' };

export default async function StorefrontSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const [settingsResult, tenantResult, shop, wh, pls, acc] = await Promise.all([
    getStorefrontSettingsAction(tenantId),
    getTenantAction(tenantId),
    shopSettingsAction(tenantId),
    listWarehousesAction(tenantId),
    listPriceListsAction(tenantId),
    listAccountsAction(tenantId, undefined, true),
  ]);
  const accounts = acc.status === 'success' ? acc.data.filter((a) => a.is_active) : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        فروشگاه آنلاین
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        تنظیمات نمایش، تماس، روش‌های پرداخت و SEO فروشگاه آنلاین شما.
      </p>

      {settingsResult.status === 'error' ? (
        <Alert variant="danger">{settingsResult.message}</Alert>
      ) : (
        <StorefrontSettingsForm
          tenantId={tenantId}
          subdomain={
            tenantResult.status === 'success'
              ? tenantResult.data.tenant.subdomain ?? null
              : null
          }
          initial={settingsResult.data}
        />
      )}
      {shop.status === 'success' && (
        <div className="mt-6">
          <CommerceSettings tenantId={tenantId} initial={shop.data}
            warehouses={wh.status === 'success' ? wh.data.map((w) => ({ id: w.id, title: w.name })) : []}
            priceLists={pls.status === 'success' ? pls.data.filter((p) => p.is_active).map((p) => ({ id: p.id, title: p.title })) : []}
            bankAccounts={accounts.filter((a) => a.kind === 'bank').map((a) => ({ id: a.id, title: a.title }))}
            cashAccounts={accounts.map((a) => ({ id: a.id, title: a.title }))} />
        </div>
      )}
    </TenantModulePageContainer>
  );
}
