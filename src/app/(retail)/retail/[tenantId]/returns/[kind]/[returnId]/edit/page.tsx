import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getRetailFiscalYearAction } from '@/features/retail/fiscal-year';
import { getReturnAction } from '@/features/store/returns/actions';
import { returnKind } from '@/features/store/returns/kind';
import { ReturnForm } from '@/features/store/returns/ReturnForm';
import { isModuleEnabledServer } from '@/features/subscription/lib/moduleEnabled.server';
import { RETURN_KIND } from '@/features/store/returns/types';

export const metadata = { title: 'ویرایش برگشت' };

export default async function EditReturnPage({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind: k, returnId } = await params;
  await requireRetailDocument(tenantId, 'return', k, 'update');
  const kind = returnKind(k);
  const [fy, r, taxEnabled] = await Promise.all([getRetailFiscalYearAction(tenantId), getReturnAction(kind, tenantId, returnId), isModuleEnabledServer(tenantId, 'MOADIAN')]);
  const blocked = r.status === 'success' && (r.data.voucher?.status === 'final' ? 'سند حسابداری این برگشت قطعی است و قابل ویرایش نیست.'
    : ['sending', 'submitted', 'accepted'].includes(r.data.tax_status) ? 'این برگشت به سامانه مودیان ارسال شده است و ویرایش عادی آن ممکن نیست.' : null);
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">ویرایش {RETURN_KIND[kind].title}{r.status === 'success' ? ` ${r.data.return_number.toLocaleString('fa-IR')}` : ''}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : blocked ? <Alert variant="warning">{blocked}</Alert>
        : <ReturnForm kind={kind} tenantId={tenantId} taxEnabled={taxEnabled} fiscalYear={fy.status === 'success' ? fy.data : null} nextNumber={0} existing={r.data} />}
    </TenantModulePageContainer>
  );
}
