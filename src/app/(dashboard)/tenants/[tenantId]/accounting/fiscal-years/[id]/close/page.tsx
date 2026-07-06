import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getFiscalYearAction, listFiscalYearsAction,
  getClosingChecklistAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { CloseYearWizard } from './CloseYearWizard';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'بستن دوره مالی' };

export default async function CloseFiscalYearPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [fyR, listR, checklistR] = await Promise.all([
    getFiscalYearAction(tenantId, id),
    listFiscalYearsAction(tenantId),
    getClosingChecklistAction(tenantId, id),
  ]);

  if (fyR.status === 'error') {
    if (fyR.message?.includes('not found')) notFound();
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const allYears = listR.status === 'success' ? listR.data : [];
  const checklist = checklistR.status === 'success' ? checklistR.data : null;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs
        tenantId={tenantId}
        labels={{ [id]: `بستن: ${fyR.data.name}` }}
      />
      <CloseYearWizard
        tenantId={tenantId}
        fy={fyR.data}
        allYears={allYears}
        initialChecklist={checklist}
      />
    </TenantModulePageContainer>
  );
}
