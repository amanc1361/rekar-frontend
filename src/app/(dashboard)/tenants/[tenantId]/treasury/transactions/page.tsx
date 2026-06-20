import Link from 'next/link';
import { Plus, ArrowDownUp } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Alert } from '@/components/ui';
import { listTransactionsAction } from '@/features/treasury/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { QuickTransactionButton } from '@/features/treasury/components/QuickTransactionButton';
import { TransactionsListClient } from './TransactionsListClient';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string>> };

export default async function TransactionsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const result = await listTransactionsAction(tenantId, {
    cash_box_id: sp.cash_box_id,
    bank_account_id: sp.bank_account_id,
    per_page: 100,
  });

  const fyR = await getActiveFiscalYearAction(tenantId);
  const activeFiscalYearId = fyR.status === 'success' && fyR.data ? fyR.data.id : null;

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold mt-1">تراکنش‌ها</h1>
        </div>
        <Alert variant="danger">{result.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const txs = result.data.data;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">تراکنش‌های خزانه</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">دریافت و پرداخت‌های نقدی و بانکی</p>
        </div>
        <Permitted permission="treasury:transaction:create">
          <div className="flex items-center gap-2">
            {activeFiscalYearId && (
              <QuickTransactionButton tenantId={tenantId} fiscalYearId={activeFiscalYearId} />
            )}
            <Link href={`/tenants/${tenantId}/treasury/transactions/new`}>
              <Button variant="secondary" iconStart={<Plus size={14} />}>تراکنش جدید</Button>
            </Link>
          </div>
        </Permitted>
      </div>

      {txs.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <div className="p-12 text-center">
              <ArrowDownUp size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
              <p className="text-sm text-[var(--text-tertiary)] mb-4">هنوز تراکنشی ثبت نشده</p>
              <Permitted permission="treasury:transaction:create">
                <Link href={`/tenants/${tenantId}/treasury/transactions/new`}>
                  <Button variant="primary" iconStart={<Plus size={14} />}>ثبت اولین تراکنش</Button>
                </Link>
              </Permitted>
            </div>
          </CardContent>
        </Card>
      ) : (
        <TransactionsListClient tenantId={tenantId} txs={txs} />
      )}
    </div>
    </TenantModulePageContainer>
  );
}
