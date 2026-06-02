import Link from 'next/link';
import { Plus, ArrowDownUp, Printer } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { listTransactionsAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { treasuryMethodLabel, treasuryDirectionLabel, treasuryAccountTypeLabel } from '@/features/treasury/helpers';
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
          <Link href={`/tenants/${tenantId}/treasury/transactions/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>تراکنش جدید</Button>
        </Link>
        </Permitted>
      </div>

      <Card>
        <CardContent className="p-0">
          {txs.length === 0 ? (
            <div className="p-12 text-center">
              <ArrowDownUp size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
              <p className="text-sm text-[var(--text-tertiary)] mb-4">هنوز تراکنشی ثبت نشده</p>
              <Permitted permission="treasury:transaction:create">
          <Link href={`/tenants/${tenantId}/treasury/transactions/new`}>
                <Button variant="primary" iconStart={<Plus size={14} />}>ثبت اولین تراکنش</Button>
              </Link>
        </Permitted>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">نوع</th>
                    <th className="px-3 py-2 text-start">حساب</th>
                    <th className="px-3 py-2 text-start">روش</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-start">شرح</th>
                    <th className="px-3 py-2 text-center">وضعیت</th>
                    <th className="px-3 py-2 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs">#{t.transaction_number}</td>
                      <td className="px-3 py-2 text-xs">{t.transaction_date}</td>
                      <td className="px-3 py-2">
                        <Badge variant={t.direction === 'in' ? 'success' : 'danger'} size="sm">
                          {treasuryDirectionLabel(t.direction)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs">{treasuryAccountTypeLabel(t.account_type)}</td>
                      <td className="px-3 py-2 text-xs">{treasuryMethodLabel(t.method)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        <span className={t.direction === 'in' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>
                          {formatNumber(t.amount)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)] max-w-xs truncate">{t.description || '—'}</td>
                      <td className="px-3 py-2 text-center">
                        {t.is_voided ? (
                          <Badge variant="danger" size="sm">ابطال</Badge>
                        ) : t.is_reconciled ? (
                          <Badge variant="success" size="sm">تطبیق‌شده</Badge>
                        ) : (
                          <Badge variant="default" size="sm">ثبت‌شده</Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Link
                          href={`/tenants/${tenantId}/treasury/transactions/${t.id}/print`}
                          target="_blank"
                          className="inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                          title="چاپ رسید"
                        >
                          <Printer size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
