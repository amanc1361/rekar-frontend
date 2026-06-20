import { redirect } from 'next/navigation';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';
import { getTreasurySettingsAction } from '@/features/treasury/actions';
import { SettingsForm } from './SettingsForm';
import { requirePermission } from '@/features/rbac/server/guard';

type Params = { tenantId: string };

export default async function TreasurySettingsPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'treasury:settings:update', `/tenants/${tenantId}/treasury`);
  const result = await getTreasurySettingsAction(tenantId);
  if (result.status === 'error') {
    redirect(`/tenants/${tenantId}/treasury?error=${encodeURIComponent(result.message)}`);
  }

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/treasury`}>← خزانه‌داری</PageBackLink>
          <h1 className="text-2xl font-bold">تنظیمات خزانه‌داری</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            حساب‌های پیش‌فرض برای صدور اسناد مالی خودکار
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <SettingsForm tenantId={tenantId} initial={result.data} />
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
