import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getPartyAction } from '@/features/store/parties/actions';
import { PartyForm } from '@/features/store/parties/PartyForm';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

export const metadata = { title: 'طرف حساب' };

export default async function PartyPage({ params }: { params: Promise<{ tenantId: string; partyId: string }> }) {
  const { tenantId, partyId } = await params;
  const [r, fy] = await Promise.all([getPartyAction(tenantId, partyId), getActiveFiscalYearAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-6 mt-1 text-2xl font-bold text-[var(--text-primary)]">{r.status === 'success' ? r.data.name : 'طرف حساب'}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <PartyForm tenantId={tenantId} existing={r.data} fiscalYear={fy.status === 'success' ? fy.data : null} />}
    </TenantModulePageContainer>
  );
}
