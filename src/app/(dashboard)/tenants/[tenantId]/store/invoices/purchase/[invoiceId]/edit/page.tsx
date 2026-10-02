import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getPurchaseInvoiceAction } from '@/features/store/purchase/actions';
import { loadPurchaseFormData } from '@/features/store/purchase/formData';
import { PurchaseInvoiceForm } from '@/features/store/purchase/PurchaseInvoiceForm';

export const metadata = { title: 'ویرایش فاکتور خرید' };

export default async function EditPurchasePage({ params }: { params: Promise<{ tenantId: string; invoiceId: string }> }) {
  const { tenantId, invoiceId } = await params;
  const [data, r] = await Promise.all([loadPurchaseFormData(tenantId), getPurchaseInvoiceAction(tenantId, invoiceId)]);
  const final = r.status === 'success' && r.data.voucher?.status === 'final';
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {r.status === 'success' ? `ویرایش فاکتور خرید ${r.data.invoice_number.toLocaleString('fa-IR')}` : 'ویرایش فاکتور خرید'}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : final ? <Alert variant="warning">سند حسابداری این فاکتور قطعی است و فاکتور قابل ویرایش نیست.</Alert>
        : <PurchaseInvoiceForm tenantId={tenantId} {...data} existing={r.data} />}
    </TenantModulePageContainer>
  );
}
