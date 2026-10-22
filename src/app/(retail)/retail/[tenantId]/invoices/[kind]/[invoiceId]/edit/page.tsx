import { canRunRetailOperation } from '@/features/retail/access';
import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { loadInvoiceFormData } from '@/features/store/invoices/formData';
import { InvoiceForm } from '@/features/store/invoices/InvoiceForm';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';

export const metadata = { title: 'ویرایش فاکتور' };

export default async function EditInvoicePage({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind: k, invoiceId } = await params;
  const { access } = await requireRetailDocument(tenantId, 'invoice', k, 'update');
  const kind = invoiceKind(k);
  const [data, r] = await Promise.all([loadInvoiceFormData(kind, tenantId, true), getInvoiceAction(kind, tenantId, invoiceId)]);
  const blocked = r.status === 'success' && (r.data.converted_sale_id
    ? 'این پیش‌فاکتور به فاکتور فروش تبدیل شده است و فقط قابل مشاهده و چاپ است.'
    : r.data.voucher?.status === 'final'
    ? 'سند حسابداری این فاکتور قطعی است و فاکتور قابل ویرایش نیست.'
    : ['sending', 'submitted', 'accepted'].includes(r.data.tax_status ?? '') ? 'این فاکتور به سامانه مودیان ارسال شده است و ویرایش عادی آن ممکن نیست.' : null);
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        ویرایش {KIND[kind].title}{r.status === 'success' ? ` ${r.data.invoice_number.toLocaleString('fa-IR')}` : ''}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : blocked ? <Alert variant="warning">{blocked}</Alert>
        : <InvoiceForm kind={kind} tenantId={tenantId} canSettle={canRunRetailOperation(access, kind === 'sale' ? 'createReceipt' : 'createPayment')} {...data} existing={r.data} />}
    </TenantModulePageContainer>
  );
}
