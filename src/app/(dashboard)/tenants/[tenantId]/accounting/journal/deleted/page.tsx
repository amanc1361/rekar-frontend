import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDeletedJournalsAction } from '@/features/accounting/actions';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';
import { Alert } from '@/components/ui';
import { DeletedJournalsClient } from './DeletedJournalsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string; page?: string }>;
};

export const metadata = { title: 'اسناد حذف‌شده' };

export default async function DeletedJournalsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const page = sp.page ? parseInt(sp.page, 10) : 1;
  const effectiveFy = await resolveFiscalYearId(tenantId, sp.fy);

  const r = await listDeletedJournalsAction(tenantId, {
    fyId: effectiveFy,
    page,
    perPage: 20,
  });

  return (
    <TenantModulePageContainer wide>
      <RouteBreadcrumbs tenantId={tenantId} />
      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <DeletedJournalsClient
          tenantId={tenantId}
          initial={r.data}
          fyFilter={sp.fy || ''}
        />
      )}
    </TenantModulePageContainer>
  );
}
