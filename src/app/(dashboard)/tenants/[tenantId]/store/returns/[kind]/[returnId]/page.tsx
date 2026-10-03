import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getReturnAction } from '@/features/store/returns/actions';
import { returnKind } from '@/features/store/returns/kind';
import { ReturnView } from '@/features/store/returns/ReturnView';
import { RETURN_KIND } from '@/features/store/returns/types';

export const metadata = { title: 'برگشت' };

export default async function ReturnViewPage({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind: k, returnId } = await params;
  const kind = returnKind(k);
  const r = await getReturnAction(kind, tenantId, returnId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">{RETURN_KIND[kind].title}{r.status === 'success' ? ` ${r.data.return_number.toLocaleString('fa-IR')}` : ''}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <ReturnView kind={kind} tenantId={tenantId} r={r.data} />}
    </TenantModulePageContainer>
  );
}
