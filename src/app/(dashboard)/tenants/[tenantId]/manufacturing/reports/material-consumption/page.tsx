import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { MaterialConsumptionClient } from './MaterialConsumptionClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'مصرف مواد در دوره' };

export default async function Page({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">مصرف مواد در دوره</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        مواد اولیه‌ی مصرف‌شده از طریق حواله‌های قطعی‌شده
      </p>
      <MaterialConsumptionClient tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
