import { redirect } from 'next/navigation';
import { TenantModulePageContainer } from '@/components/layout';
import { getStatementAction, suggestStatementMatchesAction } from '@/features/treasury/actions';
import { StatementDetailClient } from './StatementDetailClient';

type Params = { tenantId: string; id: string };

export default async function StatementDetailPage({ params }: { params: Promise<Params> }) {
  const { tenantId, id } = await params;
  const [stmt, suggestions] = await Promise.all([
    getStatementAction(tenantId, id),
    suggestStatementMatchesAction(tenantId, id),
  ]);

  if (stmt.status === 'error') {
    redirect(`/tenants/${tenantId}/treasury/reconciliation?error=${encodeURIComponent(stmt.message)}`);
  }

  return (
    <TenantModulePageContainer>
    <StatementDetailClient
      tenantId={tenantId}
      statement={stmt.data}
      suggestions={suggestions.status === 'success' ? suggestions.data : []}
    />
    </TenantModulePageContainer>
  );
}
