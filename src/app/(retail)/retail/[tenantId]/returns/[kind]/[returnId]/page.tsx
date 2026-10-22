import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getPartyAction } from '@/features/store/parties/actions';
import { getReturnAction } from '@/features/store/returns/actions';
import { returnKind } from '@/features/store/returns/kind';
import { ReturnView } from '@/features/store/returns/ReturnView';
import { RETURN_KIND } from '@/features/store/returns/types';
import { getTenantAction } from '@/features/tenant/actions/tenant';

export const metadata = { title: 'برگشت' };

export default async function ReturnViewPage({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind: k, returnId } = await params;
  await requireRetailDocument(tenantId, 'return', k, 'read');
  const kind = returnKind(k);
  const r = await getReturnAction(kind, tenantId, returnId);
  const [tenant, party] = r.status === 'success' ? await Promise.all([getTenantAction(tenantId), getPartyAction(tenantId, r.data.party_id)]) : [null, null];
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">{RETURN_KIND[kind].title}{r.status === 'success' ? ` ${r.data.return_number.toLocaleString('fa-IR')}` : ''}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <ReturnView kind={kind} tenantId={tenantId} r={r.data}
          company={tenant?.status === 'success' ? tenant.data.tenant : null} party={party?.status === 'success' ? party.data : null} />
      )}
    </TenantModulePageContainer>
  );
}
