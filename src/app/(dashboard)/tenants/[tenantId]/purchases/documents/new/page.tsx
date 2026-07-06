import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import {
  listFiscalYearsAction,
} from '@/features/accounting/actions';
import { listWarehousesAction } from '@/features/inventory/actions';
import { getPurchasesSettingsAction } from '@/features/purchases/actions';
import { Alert } from '@/components/ui';
import { PurchaseDocumentForm } from '../PurchaseDocumentForm';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ type?: string }>;
};

export const metadata = { title: 'سند خرید جدید' };

export default async function NewPurchaseDocPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [fyResult, whResult, settingsResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listWarehousesAction(tenantId),
    getPurchasesSettingsAction(tenantId),
  ]);

  if (fyResult.status === 'error') return <Alert variant="danger">{fyResult.message}</Alert>;
  if (whResult.status === 'error') return <Alert variant="danger">{whResult.message}</Alert>;

  const openFYs = fyResult.data.filter((f) => f.status === 'open');
  if (openFYs.length === 0) {
    return (
      <TenantModulePageContainer>
        <Alert variant="warning">برای ثبت سند، ابتدا یک دوره مالی باز کنید.</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/documents`}>
        ← اسناد خرید
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">سند جدید خرید</h1>

      <PurchaseDocumentForm
        tenantId={tenantId} mode="create"
        initialType={(sp.type as 'order' | 'invoice' | 'return' | undefined) ?? 'invoice'}
        fiscalYears={openFYs}
        warehouses={whResult.data}
        settings={settingsResult.status === 'success' ? settingsResult.data : null}
      />
    </TenantModulePageContainer>
  );
}
