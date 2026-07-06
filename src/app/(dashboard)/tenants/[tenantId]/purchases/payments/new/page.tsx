import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import {
  getSupplierAction, getPurchaseDocAction, listPurchaseDocsAction, getPurchasesSettingsAction,
} from '@/features/purchases/actions';
import {
  listFiscalYearsAction, getActiveFiscalYearAction, listAccountsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { PurchasePaymentForm } from '../PurchasePaymentForm';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ customer?: string; document?: string }>;
};

export const metadata = { title: 'ثبت پرداخت' };

export default async function NewPaymentPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [fyResult, activeFYResult, accountsResult, settingsResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
    getPurchasesSettingsAction(tenantId),
  ]);

  if (fyResult.status === 'error') return <Alert variant="danger">{fyResult.message}</Alert>;
  const openFYs = fyResult.data.filter((f) => f.status === 'open');
  if (openFYs.length === 0) {
    return (
      <TenantModulePageContainer>
        <Alert variant="warning">برای ثبت پرداخت، ابتدا یک دوره مالی باز کنید.</Alert>
      </TenantModulePageContainer>
    );
  }

  const activeFY = (activeFYResult.status === 'success' ? activeFYResult.data : openFYs[0])!;

  // Preload customer if provided
  let preselectedSupplier = null;
  if (sp.customer) {
    const r = await getSupplierAction(tenantId, sp.customer);
    if (r.status === 'success') preselectedSupplier = r.data;
  }

  // Preload customer's open invoices for picker
  let openInvoices: any[] = [];
  if (sp.customer || sp.document) {
    const r = await listPurchaseDocsAction(tenantId, {
      fiscal_year_id: activeFY.id,
      type: 'invoice',
      status: 'confirmed',
      supplier_id: sp.customer,
    });
    if (r.status === 'success') {
      openInvoices = r.data.filter((d) => Number(d.total_amount) > Number(d.paid_amount));
    }
  }

  let preselectedDoc = null;
  if (sp.document) {
    const r = await getPurchaseDocAction(tenantId, sp.document);
    if (r.status === 'success') preselectedDoc = r.data;
  }

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/payments`}>
        ← پرداخت‌ها
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">ثبت پرداخت</h1>

      <PurchasePaymentForm
        tenantId={tenantId}
        fiscalYears={openFYs}
        initialFyId={activeFY.id}
        accounts={accountsResult.status === 'success' ? accountsResult.data : []}
        preselectedSupplier={preselectedSupplier}
        preselectedDoc={preselectedDoc}
        openInvoices={openInvoices}
        settings={settingsResult.status === 'success' ? settingsResult.data : null}
      />
    </TenantModulePageContainer>
  );
}
