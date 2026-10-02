import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getPurchaseInvoiceAction } from '@/features/store/purchase/actions';
import { loadPurchaseFormData } from '@/features/store/purchase/formData';
import { PurchaseInvoiceForm } from '@/features/store/purchase/PurchaseInvoiceForm';

export const metadata = { title: 'فاکتور خرید جدید' };

export default async function NewPurchasePage({ params, searchParams }: {
  params: Promise<{ tenantId: string }>; searchParams: Promise<{ copy?: string }>;
}) {
  const { tenantId } = await params;
  const { copy } = await searchParams;
  const [data, source] = await Promise.all([loadPurchaseFormData(tenantId), copy ? getPurchaseInvoiceAction(tenantId, copy) : null]);
  // کپی: طرف حساب، تسویه، ردیف‌ها، مالیات، اضافات/کسورات و توضیحات؛ نه شماره‌ی فروشنده و پیوست
  const copyFrom = source?.status === 'success' ? { ...source.data, supplier_invoice_number: '', attachment_name: '' } : undefined;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">{copyFrom ? `فاکتور خرید جدید (کپی از ${copyFrom.invoice_number.toLocaleString('fa-IR')})` : 'فاکتور خرید جدید'}</h1>
      <PurchaseInvoiceForm tenantId={tenantId} {...data} copyFrom={copyFrom} />
    </TenantModulePageContainer>
  );
}
