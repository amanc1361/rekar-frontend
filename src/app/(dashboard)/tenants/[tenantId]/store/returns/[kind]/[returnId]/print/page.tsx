import { TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getReturnAction } from '@/features/store/returns/actions';
import { returnKind } from '@/features/store/returns/kind';
import { ReturnPrint } from '@/features/store/returns/ReturnPrint';
import { RETURN_KIND } from '@/features/store/returns/types';
import { getTenantAction } from '@/features/tenant/actions/tenant';

export const metadata = { title: 'چاپ برگشت' };

export default async function ReturnPrintPage({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind: k, returnId } = await params;
  const kind = returnKind(k);
  const [r, t] = await Promise.all([getReturnAction(kind, tenantId, returnId), getTenantAction(tenantId)]);
  if (r.status === 'error') return <TenantModulePageContainer><Alert variant="danger">{r.message}</Alert></TenantModulePageContainer>;
  const company = t.status === 'success' ? t.data.tenant : null;
  return (
    <TenantModulePageContainer>
      <ReturnPrint kind={kind} r={r.data} companyName={company?.legal_name || company?.name || ''} logoUrl={company?.logo_url ?? null}
        backHref={`/tenants/${tenantId}/store/returns/${RETURN_KIND[kind].segment}/${r.data.id}`} />
    </TenantModulePageContainer>
  );
}
