import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { MoadianQueue } from '@/features/tax/moadian/MoadianQueue';

export const metadata = { title: 'سامانه مودیان مالیاتی' };

export default async function MoadianPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">سامانه مودیان مالیاتی</h1>
      <p className="mb-4 text-sm text-[var(--text-tertiary)]">صورتحساب‌های آماده را انتخاب و ارسال کنید؛ ثبت فاکتور به‌تنهایی چیزی ارسال نمی‌کند.</p>
      <MoadianQueue tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
