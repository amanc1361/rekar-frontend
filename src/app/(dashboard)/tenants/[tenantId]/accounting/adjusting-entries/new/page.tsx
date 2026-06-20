import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, listAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { NewAdjustingClient } from './NewAdjustingClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'تعدیل جدید' };

export default async function NewAdjustingPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [fyR, accR] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  if (fyR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  if (accR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{accR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NewAdjustingClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        defaultFyId={sp.fy || fyR.data.find((y) => y.status === 'open')?.id || fyR.data[0]?.id || ''}
        accounts={accR.data}
      />
    </TenantModulePageContainer>
  );
}
