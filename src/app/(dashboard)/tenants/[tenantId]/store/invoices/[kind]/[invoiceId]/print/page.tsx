import { TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getPartyAction } from '@/features/store/parties/actions';
import { getInvoiceAction, invoicePartyInfoAction } from '@/features/store/invoices/actions';
import { InvoicePrint } from '@/features/store/invoices/InvoicePrint';
import { invoiceKind } from '@/features/store/invoices/kind';
import { getTenantAction } from '@/features/tenant/actions/tenant';

export const metadata = { title: 'چاپ فاکتور' };

export default async function InvoicePrintPage({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind: k, invoiceId } = await params;
  const kind = invoiceKind(k);
  const r = await getInvoiceAction(kind, tenantId, invoiceId);
  if (r.status === 'error') return <TenantModulePageContainer><Alert variant="danger">{r.message}</Alert></TenantModulePageContainer>;
  const inv = r.data;
  // شرکت (لوگو و مشخصات)، طرف حساب (مشخصات کامل) و مانده‌ی فعلی از Accounting
  const [tenant, party, info] = await Promise.all([
    getTenantAction(tenantId), getPartyAction(tenantId, inv.party_id), invoicePartyInfoAction(kind, tenantId, inv.party_id),
  ]);
  return (
    <TenantModulePageContainer>
      <InvoicePrint kind={kind} inv={inv}
        company={tenant.status === 'success' ? tenant.data.tenant : null}
        party={party.status === 'success' ? party.data : null}
        currentBalance={info.status === 'success' ? Number(info.data.balance) : null}
        backHref={`/tenants/${tenantId}/store/invoices/${kind}/${inv.id}`} />
    </TenantModulePageContainer>
  );
}
