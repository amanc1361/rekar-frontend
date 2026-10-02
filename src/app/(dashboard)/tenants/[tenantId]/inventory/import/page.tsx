import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ImportWizard } from '@/features/imports/ImportWizard';

export const metadata = { title: 'ورود از اکسل' };

export default async function InventoryImportPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">ورود از اکسل</h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">کالاها، موجودی اول دوره و اسناد رسید و حواله — اول بررسی بدون ثبت، سپس ورود نهایی.</p>
      <ImportWizard tenantId={tenantId} module="inventory" />
    </TenantModulePageContainer>
  );
}
