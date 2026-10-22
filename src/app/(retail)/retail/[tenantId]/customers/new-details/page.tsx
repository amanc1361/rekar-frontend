import { getRetailFiscalYearAction } from '@/features/retail/fiscal-year';
import { RetailStoreContainer } from '@/features/retail/RetailStoreContainer';
import { requireRetailOperation } from '@/features/retail/server';
import { PartyForm } from '@/features/store/parties/PartyForm';

export const metadata = { title: 'مشتری یا فروشنده جدید' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailOperation(tenantId, 'createCustomer');
  const fiscalYear = await getRetailFiscalYearAction(tenantId);
  return <RetailStoreContainer>
    <h1 className="text-2xl font-bold">تعریف کامل مشتری یا فروشنده</h1>
    <p className="text-sm text-[var(--text-secondary)]">مشخصات تماس، نشانی، نوع همکاری و مانده اولیه را در صورت نیاز وارد کنید.</p>
    <PartyForm tenantId={tenantId} fiscalYear={fiscalYear.status === 'success' ? fiscalYear.data : null} />
  </RetailStoreContainer>;
}
