import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getManufacturingSettingsAction } from '@/features/manufacturing/actions';
import { ManufacturingSettingsClient } from './ManufacturingSettingsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تنظیمات تولید' };

export default async function ManufacturingSettingsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getManufacturingSettingsAction(tenantId);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">تنظیمات تولید</h1>
      <p className="text-sm text-[var(--text-muted)] mb-6">
        نرخ‌های پیش‌فرض سربار و دستمزد که هنگام «اعمال نرخ پیش‌فرض» روی سفارش‌ها استفاده می‌شوند
      </p>
      {result.status === 'error' ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <ManufacturingSettingsClient tenantId={tenantId} initial={result.data} />
      )}
    </TenantModulePageContainer>
  );
}
