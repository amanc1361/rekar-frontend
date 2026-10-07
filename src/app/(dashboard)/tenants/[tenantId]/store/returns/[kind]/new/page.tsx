import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { returnMetaAction } from '@/features/store/returns/actions';
import { returnKind } from '@/features/store/returns/kind';
import { ReturnForm } from '@/features/store/returns/ReturnForm';
import { isModuleEnabledServer } from '@/features/subscription/lib/moduleEnabled.server';
import { RETURN_KIND } from '@/features/store/returns/types';

export const metadata = { title: 'برگشت جدید' };

export default async function NewReturnPage({ params, searchParams }: {
  params: Promise<{ tenantId: string; kind: string }>; searchParams: Promise<{ invoice?: string }>;
}) {
  const { tenantId, kind: k } = await params;
  const kind = returnKind(k);
  const { invoice } = await searchParams;
  const [fy, meta, taxEnabled] = await Promise.all([getActiveFiscalYearAction(tenantId), returnMetaAction(kind, tenantId), isModuleEnabledServer(tenantId, 'MOADIAN')]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">{RETURN_KIND[kind].title} جدید</h1>
      <ReturnForm kind={kind} tenantId={tenantId} taxEnabled={taxEnabled} fiscalYear={fy.status === 'success' ? fy.data : null}
        nextNumber={meta.status === 'success' ? meta.data.next_number : 1} initialInvoiceId={invoice} />
    </TenantModulePageContainer>
  );
}
