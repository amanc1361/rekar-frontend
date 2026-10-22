import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getInvoiceAction, invoicePartyInfoAction } from '@/features/store/invoices/actions';
import { InvoiceView } from '@/features/store/invoices/InvoiceView';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';
import { getPartyAction } from '@/features/store/parties/actions';
import { getTenantAction } from '@/features/tenant/actions/tenant';

export const metadata = { title: 'فاکتور' };

export default async function InvoiceViewPage({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind: k, invoiceId } = await params;
  await requireRetailDocument(tenantId, 'invoice', k, 'read');
  const kind = invoiceKind(k);
  const r = await getInvoiceAction(kind, tenantId, invoiceId);
  // برای نسخه‌ی چاپی: مشخصات شرکت، مشخصات کامل طرف حساب و مانده‌ی فعلی از Accounting (پیش‌فاکتور اثری بر مانده ندارد)
  const [tenant, party, info] = r.status === 'success'
    ? await Promise.all([getTenantAction(tenantId), getPartyAction(tenantId, r.data.party_id), kind === 'proforma' ? null : invoicePartyInfoAction(kind, tenantId, r.data.party_id)])
    : [null, null, null];
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {KIND[kind].title}{r.status === 'success' ? ` ${r.data.invoice_number.toLocaleString('fa-IR')}` : ''}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <InvoiceView kind={kind} tenantId={tenantId} inv={r.data}
          company={tenant?.status === 'success' ? tenant.data.tenant : null}
          party={party?.status === 'success' ? party.data : null}
          currentBalance={info?.status === 'success' ? Number(info.data.balance) : null} />
      )}
    </TenantModulePageContainer>
  );
}
