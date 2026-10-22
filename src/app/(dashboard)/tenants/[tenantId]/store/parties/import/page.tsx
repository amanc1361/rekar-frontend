import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ImportWizard } from '@/features/imports/ImportWizard';

export const metadata = { title: 'ورود طرف حساب‌ها از اکسل' };

export default async function CustomersImportPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">ورود طرف حساب‌ها از اکسل</h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">فایل نمونه را دریافت کنید، اطلاعات نرم‌افزار قبلی را در آن قرار دهید و ابتدا بررسی بدون ثبت را انجام دهید.</p>
      <ImportWizard tenantId={tenantId} module="store" />
    </TenantModulePageContainer>
  );
}
