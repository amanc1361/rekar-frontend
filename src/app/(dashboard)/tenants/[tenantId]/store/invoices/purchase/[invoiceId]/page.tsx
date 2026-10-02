import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getPurchaseInvoiceAction } from '@/features/store/purchase/actions';
import { PurchaseInvoiceView } from '@/features/store/purchase/PurchaseInvoiceView';

export const metadata = { title: 'فاکتور خرید' };

export default async function PurchaseViewPage({ params }: { params: Promise<{ tenantId: string; invoiceId: string }> }) {
  const { tenantId, invoiceId } = await params;
  const r = await getPurchaseInvoiceAction(tenantId, invoiceId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {r.status === 'success' ? `فاکتور خرید ${r.data.invoice_number.toLocaleString('fa-IR')}` : 'فاکتور خرید'}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <PurchaseInvoiceView tenantId={tenantId} inv={r.data} />}
    </TenantModulePageContainer>
  );
}
