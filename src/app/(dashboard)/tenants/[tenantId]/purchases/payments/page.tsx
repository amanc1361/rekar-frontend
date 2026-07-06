import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { listPurchasePaymentsAction, listSuppliersAction } from '@/features/purchases/actions';
import { listFiscalYearsAction, getActiveFiscalYearAction } from '@/features/accounting/actions';
import { Alert, Button } from '@/components/ui';
import { PurchasePaymentsClient } from './PurchasePaymentsClient';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'پرداخت‌ها' };

export default async function PaymentsPage({ params }: Props) {
  const { tenantId } = await params;

  const [fyResult, activeFYResult, customersResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listSuppliersAction(tenantId, { is_active: true }),
  ]);

  const activeFY = activeFYResult.status === 'success' ? activeFYResult.data : null;
  const fiscalYears = fyResult.status === 'success' ? fyResult.data : [];

  const paymentsResult = activeFY
    ? await listPurchasePaymentsAction(tenantId, { fiscal_year_id: activeFY.id })
    : { status: 'success' as const, data: [] };

  return (
    <TenantModulePageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/purchases`}>← خرید</PageBackLink>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">پرداخت‌ها</h1>
        </div>
        <Permitted permission="purchases:payment:create">
          <Link href={`/tenants/${tenantId}/purchases/payments/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>ثبت پرداخت</Button>
        </Link>
        </Permitted>
      </div>

      {!activeFY ? (
        <Alert variant="warning">ابتدا یک دوره مالی فعال داشته باشید.</Alert>
      ) : paymentsResult.status === 'error' ? (
        <Alert variant="danger">{paymentsResult.message}</Alert>
      ) : (
        <PurchasePaymentsClient
          tenantId={tenantId}
          initialList={paymentsResult.data}
          customers={customersResult.status === 'success' ? customersResult.data : []}
          fiscalYears={fiscalYears}
          initialFyId={activeFY.id}
        />
      )}
    </TenantModulePageContainer>
  );
}
