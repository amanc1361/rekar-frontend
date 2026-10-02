import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { TenantModulePageContainer } from '@/components/layout';
import { PrintButton, PrintLayout } from '@/components/print';
import { Alert } from '@/components/ui';
import { getPurchaseInvoiceAction } from '@/features/store/purchase/actions';
import { PurchaseInvoiceDocument } from '@/features/store/purchase/PurchaseInvoiceDocument';

export const metadata = { title: 'چاپ فاکتور خرید' };

export default async function PurchasePrintPage({ params }: { params: Promise<{ tenantId: string; invoiceId: string }> }) {
  const { tenantId, invoiceId } = await params;
  const r = await getPurchaseInvoiceAction(tenantId, invoiceId);
  if (r.status === 'error') return <TenantModulePageContainer><Alert variant="danger">{r.message}</Alert></TenantModulePageContainer>;
  const inv = r.data;
  return (
    <TenantModulePageContainer>
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href={`/tenants/${tenantId}/store/invoices/purchase/${inv.id}`} className="flex items-center gap-1 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowRight size={14} /> بازگشت
        </Link>
        <PrintButton filename={`فاکتور-خرید-${inv.invoice_number}`} />
      </div>
      <PrintLayout title={`فاکتور خرید شماره ${inv.invoice_number.toLocaleString('fa-IR')}`}>
        <PurchaseInvoiceDocument inv={inv} />
      </PrintLayout>
    </TenantModulePageContainer>
  );
}
