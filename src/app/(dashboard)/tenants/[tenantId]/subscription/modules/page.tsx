import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { moduleCatalogAction, moduleStatusAction } from '@/features/subscription/actions';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { ModuleStore } from '@/features/subscription/components/ModuleStore';

export const metadata = { title: 'خرید ماژول' };

type Props = { params: Promise<{ tenantId: string }> };

export default async function ModuleStorePage({ params }: Props) {
  const { tenantId } = await params;
  const [catalogResult, status, perms] = await Promise.all([
    moduleCatalogAction(tenantId),
    moduleStatusAction(tenantId),
    loadPermissions(tenantId),
  ]);
  // ماژول‌های فعال شرکت با پایان طرح فعلی هر کدام (تمدید از همان تاریخ)
  const owned = status.status === 'success' ? status.data.modules ?? [] : [];
  const canBuy = hasPermission(perms, 'subscription:buy');

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">خرید ماژول</h1>
      <p className="mb-6 mt-1 text-sm text-[var(--text-secondary)]">
        فقط آنچه لازم دارید بخرید یا ماژول‌های فعال را پیش از پایان تمدید کنید. پیش‌نیازهای هر ماژول خودکار اضافه می‌شوند.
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
          owned={owned}
          canBuy={canBuy}
          vat={catalogResult.data.vat}
        />
      )}
    </TenantModulePageContainer>
  );
}
