import { RouteBreadcrumbs } from '@/components/layout';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { Alert } from '@/components/ui';
import { getTenantAction } from '@/features/tenant/actions';
import { requireUser } from '@/lib/auth/session';
import { FinancialStatementsClient } from './FinancialStatementsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'صورت‌های مالی' };

export default async function FinancialStatementsPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyResult, tenantResult, user] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getTenantAction(tenantId),
    requireUser(),
  ]);

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        صورت‌های مالی
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        مجموعه‌ی ترازنامه و صورت سود و زیان در یک گزارش یکپارچه — مناسب ارائه به سازمان امور مالیاتی
      </p>
      {fyResult.status === 'error' ? (
        <Alert variant="danger">{fyResult.message}</Alert>
      ) : (
        <FinancialStatementsClient
          tenantId={tenantId}
          fiscalYears={fyResult.data}
          tenant={tenantResult.status === 'success' ? tenantResult.data.tenant : null}
          user={user}
        />
      )}
    </AccountingPageContainer>
  );
}
