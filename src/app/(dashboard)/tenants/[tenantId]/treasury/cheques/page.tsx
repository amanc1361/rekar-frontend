import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listChequesAction, getChequeStatsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ChequesListClient } from './ChequesListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{
    direction?: 'received' | 'issued';
    status?: string;
    search?: string;
  }>;
};

export const metadata = { title: 'مدیریت چک' };

export default async function ChequesPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [listR, statsR] = await Promise.all([
    listChequesAction(tenantId, {
      direction: sp.direction,
      status: sp.status as any,
      search: sp.search,
    }),
    getChequeStatsAction(tenantId),
  ]);

  if (listR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{listR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <ChequesListClient
        tenantId={tenantId}
        initialCheques={listR.data}
        stats={statsR.status === 'success' ? statsR.data : null}
        initialFilters={{
          direction: sp.direction,
          status: sp.status as any,
          search: sp.search,
        }}
      />
    </TenantModulePageContainer>
  );
}
