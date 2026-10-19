import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { PartyForm } from '@/features/store/parties/PartyForm';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

export const metadata = { title: 'طرف حساب جدید' };

export default async function NewPartyPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const fy = await getActiveFiscalYearAction(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">طرف حساب جدید</h1>
      <PartyForm tenantId={tenantId} fiscalYear={fy.status === 'success' ? fy.data : null} />
    </TenantModulePageContainer>
  );
}
