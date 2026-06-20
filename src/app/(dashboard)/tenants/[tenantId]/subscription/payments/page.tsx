import Link from 'next/link';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Badge, Alert } from '@/components/ui';
import { listMyPaymentsAction } from '@/features/subscription/actions';
import { paymentStatusLabel, paymentStatusColor, formatPriceTomanFromIRR } from '@/features/subscription/helpers';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';

type Params = { tenantId: string };

export default async function PaymentsHistoryPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  const result = await listMyPaymentsAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return <TenantModulePageContainer><Alert variant="danger">{result.message}</Alert></TenantModulePageContainer>;
  }
  const { data, total } = result.data;

  return (
    <TenantModulePageContainer>
    <div className="max-w-4xl space-y-6">
      <div>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold">تاریخچه پرداخت‌ها ({total})</h1>
      </div>

      <Card>
        <CardContent className="p-0">
          {data.length === 0 ? (
            <p className="p-8 text-center text-[var(--text-secondary)]">پرداختی ثبت نشده است.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-[var(--text-tertiary)] border-b border-[var(--border-primary)]">
                    <th className="text-right py-3 px-4">تاریخ</th>
                    <th className="text-right py-3 px-4">مبلغ</th>
                    <th className="text-right py-3 px-4">وضعیت</th>
                    <th className="text-right py-3 px-4">شماره پیگیری</th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border-secondary)]">
                      <td className="py-3 px-4">
                        {formatIsoDateTimeJalali(p.initiated_at)}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {formatPriceTomanFromIRR(p.amount_irr)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={paymentStatusColor(p.status)} size="sm">
                          {paymentStatusLabel(p.status)}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs" dir="ltr">
                        {p.gateway_ref_id || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/tenants/${tenantId}/subscription/payments/${p.id}`}
                          className="text-sm text-[var(--color-brand-600)] hover:underline"
                        >
                          جزئیات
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
