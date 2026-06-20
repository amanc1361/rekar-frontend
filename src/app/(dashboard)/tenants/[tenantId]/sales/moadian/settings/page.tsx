import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Alert } from '@/components/ui';
import { getMoadianConfigAction } from '@/features/moadian/actions';
import { ConfigForm } from './ConfigForm';
import { requirePermission } from '@/features/rbac/server/guard';

type Params = { tenantId: string };

export default async function MoadianSettingsPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'moadian:config:update', `/tenants/${tenantId}/sales/moadian`);
  const result = await getMoadianConfigAction(tenantId);
  if (result.status === 'error') {
    redirect(`/tenants/${tenantId}/sales?error=${encodeURIComponent(result.message)}`);
  }

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold">سامانه مؤدیان مالیاتی</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          تنظیمات اتصال به سازمان امور مالیاتی برای ارسال خودکار صورتحساب‌ها
        </p>
      </div>

      <Alert variant="info">
        برای فعال‌سازی، اطلاعات هویتی شرکت در پنل مؤدیان (
        <a href="https://my.tax.gov.ir" target="_blank" rel="noopener" className="text-[var(--brand-primary)] underline">
          my.tax.gov.ir
        </a>
        ) را وارد کنید. کلید خصوصی همان کلیدی است که در پنل برای امضای پکت‌ها ساخته‌اید.
      </Alert>

      <Card>
        <CardContent className="p-6">
          <ConfigForm tenantId={tenantId} initial={result.data} />
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
