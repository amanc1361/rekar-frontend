import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getSettingsAction, listSettingsAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { SettingsClient } from './SettingsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ year?: string }>;
};

export const metadata = { title: 'تنظیمات حقوق و دستمزد' };

export default async function PayrollSettingsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const year = parseInt(sp.year ?? '1404') || 1404;

  const [settingsR, listR] = await Promise.all([
    getSettingsAction(tenantId, year),
    listSettingsAction(tenantId),
  ]);

  if (settingsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{settingsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">تنظیمات حقوق و دستمزد</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        برای هر دوره مالی، نرخ‌های بیمه، پلکان مالیاتی، حداقل حقوق و سرفصل‌های پیش‌فرض را تنظیم کنید
      </p>
      <SettingsClient
        tenantId={tenantId}
        year={year}
        initialSettings={settingsR.data}
        availableYears={listR.status === 'success' ? listR.data.map((s) => s.year_jalali) : []}
      />
    </TenantModulePageContainer>
  );
}
