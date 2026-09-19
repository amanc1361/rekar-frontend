import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { moduleCatalogAction, getMyEntitlementsAction } from '@/features/subscription/actions';
import { ModuleStore } from '@/features/subscription/components/ModuleStore';

export const metadata = { title: 'خرید ماژول' };

type Props = { params: Promise<{ tenantId: string }> };

export default async function ModuleStorePage({ params }: Props) {
  const { tenantId } = await params;
  const [catalogResult, entitlements] = await Promise.all([
    moduleCatalogAction(tenantId),
    getMyEntitlementsAction(tenantId),
  ]);

  const activeModules =
    entitlements.status === 'success'
      ? entitlements.data.filter((m) => m.enabled).map((m) => m.code)
      : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">خرید ماژول</h1>
      <p className="mb-6 mt-1 text-sm text-[var(--text-secondary)]">
        فقط آنچه لازم دارید بخرید. پیش‌نیازهای هر ماژول خودکار اضافه می‌شوند.
      </p>

      {catalogResult.status === 'error' ? (
        <div className="rounded-lg bg-[var(--danger)]/10 p-4 text-sm text-[var(--danger)]">
          {catalogResult.message}
        </div>
      ) : (
        <ModuleStore
          tenantId={tenantId}
          catalog={catalogResult.data.modules}
          periods={catalogResult.data.periods}
          activeModules={activeModules}
        />
      )}
    </TenantModulePageContainer>
  );
}
