import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { TenantModulePageContainer } from '@/components/layout';
import { PrintButton, PrintLayout } from '@/components/print';
import { Alert } from '@/components/ui';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { InvoiceDocument } from '@/features/store/invoices/InvoiceDocument';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';

export const metadata = { title: 'چاپ فاکتور' };

export default async function InvoicePrintPage({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind: k, invoiceId } = await params;
  const kind = invoiceKind(k);
  const r = await getInvoiceAction(kind, tenantId, invoiceId);
  if (r.status === 'error') return <TenantModulePageContainer><Alert variant="danger">{r.message}</Alert></TenantModulePageContainer>;
  const inv = r.data;
  return (
    <TenantModulePageContainer>
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href={`/tenants/${tenantId}/store/invoices/${kind}/${inv.id}`} className="flex items-center gap-1 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowRight size={14} /> بازگشت
        </Link>
        <PrintButton filename={`${KIND[kind].title}-${inv.invoice_number}`} />
      </div>
      <PrintLayout title={`${KIND[kind].title} شماره ${inv.invoice_number.toLocaleString('fa-IR')}`}>
        <InvoiceDocument kind={kind} inv={inv} />
      </PrintLayout>
    </TenantModulePageContainer>
  );
}
