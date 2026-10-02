import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { loadInvoiceFormData } from '@/features/store/invoices/formData';
import { InvoiceForm } from '@/features/store/invoices/InvoiceForm';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';

export const metadata = { title: 'فاکتور جدید' };

export default async function NewInvoicePage({ params, searchParams }: {
  params: Promise<{ tenantId: string; kind: string }>; searchParams: Promise<{ copy?: string }>;
}) {
  const { tenantId, kind: k } = await params;
  const kind = invoiceKind(k);
  const { copy } = await searchParams;
  const [data, source] = await Promise.all([loadInvoiceFormData(kind, tenantId), copy ? getInvoiceAction(kind, tenantId, copy) : null]);
  // کپی: طرف حساب، تسویه، انبار پیش‌فرض، ردیف‌ها، مالیات، اضافات/کسورات و توضیحات؛ نه شماره‌ی فروشنده و پیوست
  const copyFrom = source?.status === 'success' ? { ...source.data, supplier_invoice_number: '', attachment_name: '' } : undefined;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {KIND[kind].title} جدید{copyFrom ? ` (کپی از ${copyFrom.invoice_number.toLocaleString('fa-IR')})` : ''}
      </h1>
      <InvoiceForm kind={kind} tenantId={tenantId} {...data} copyFrom={copyFrom} />
    </TenantModulePageContainer>
  );
}
