import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { PartiesList } from '@/features/store/parties/PartiesList';

export const metadata = { title: 'طرف حساب‌ها' };

export default async function PartiesPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">طرف حساب‌ها</h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">خریدار / فروشنده، بازاریاب و کارکن؛ هر طرف حساب یک تفصیلی حسابداری دارد.</p>
      <PartiesList tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
