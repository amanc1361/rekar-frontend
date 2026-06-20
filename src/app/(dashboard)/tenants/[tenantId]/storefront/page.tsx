import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getStorefrontSettingsAction } from '@/features/storefront/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { StorefrontSettingsForm } from '@/features/storefront/components/StorefrontSettingsForm';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'فروشگاه آنلاین' };

export default async function StorefrontSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const [settingsResult, tenantResult] = await Promise.all([
    getStorefrontSettingsAction(tenantId),
    getTenantAction(tenantId),
  ]);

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
    </TenantModulePageContainer>
  );
}
