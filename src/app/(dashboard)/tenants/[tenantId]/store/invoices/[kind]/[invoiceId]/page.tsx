import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { InvoiceView } from '@/features/store/invoices/InvoiceView';
import { invoiceKind } from '@/features/store/invoices/kind';
import { KIND } from '@/features/store/invoices/types';

export const metadata = { title: 'فاکتور' };

export default async function InvoiceViewPage({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind: k, invoiceId } = await params;
  const kind = invoiceKind(k);
  const r = await getInvoiceAction(kind, tenantId, invoiceId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">
        {KIND[kind].title}{r.status === 'success' ? ` ${r.data.invoice_number.toLocaleString('fa-IR')}` : ''}
      </h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <InvoiceView kind={kind} tenantId={tenantId} inv={r.data} />}
    </TenantModulePageContainer>
  );
}
