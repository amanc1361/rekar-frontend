import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listProjectsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ProjectsClient } from './ProjectsClient';
import type { ProjectStatus } from '@/features/accounting/api';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ status?: ProjectStatus }>;
};

export const metadata = { title: 'پروژه‌ها' };

export default async function ProjectsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const r = await listProjectsAction(tenantId, { status: sp.status, perPage: 100 });

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <ProjectsClient tenantId={tenantId} initial={r.data.items} statusFilter={sp.status} />
      )}
    </TenantModulePageContainer>
  );
}
