import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, listAdjustingAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { AdjustingListClient } from './AdjustingListClient';
import type { AdjustmentStatus } from '@/features/accounting/api';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string; status?: AdjustmentStatus }>;
};

export const metadata = { title: 'تعدیلات پایان دوره' };

export default async function AdjustingPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const fyR = await listFiscalYearsAction(tenantId);
  if (fyR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  let selectedFy = await resolveFiscalYearId(tenantId, sp.fy);
  if (!selectedFy) {
    const openFy = fyR.data.find((y) => y.status === 'open');
    selectedFy = openFy?.id || fyR.data[0]?.id;
  }

  let entries: any[] = [];
  if (selectedFy) {
    const r = await listAdjustingAction(tenantId, selectedFy, sp.status);
    if (r.status === 'success') entries = r.data;
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <AdjustingListClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        selectedFyId={selectedFy || ''}
        statusFilter={sp.status}
        entries={entries}
      />
    </TenantModulePageContainer>
  );
}
