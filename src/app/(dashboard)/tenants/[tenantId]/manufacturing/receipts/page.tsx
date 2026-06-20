import Link from 'next/link';
import { PackageCheck } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listReceiptsAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import type { ProductionReceiptStatus } from '@/features/manufacturing/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'رسیدهای تولید' };

function StatusBadge({ status }: { status: ProductionReceiptStatus }) {
  const labels: Record<ProductionReceiptStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
    draft:     { label: 'پیش‌نویس', variant: 'default' },
    posted:    { label: 'ثبت‌شده',   variant: 'success' },
    cancelled: { label: 'لغو شده',   variant: 'danger' },
  };
  const { label, variant } = labels[status];
  return <Badge variant={variant} size="sm">{label}</Badge>;
}

export default async function ReceiptsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listReceiptsAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">رسیدهای تولید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        فهرست همه‌ی رسیدهای تولید — برای ایجاد رسید جدید، از صفحه‌ی سفارش تولید وارد شوید
      </p>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <PackageCheck size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز رسیدی ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              رسیدهای تولید در صفحه‌ی هر سفارش تولید قابل ایجاد‌اند.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره رسید</th>
                <th className="text-right font-medium px-4 py-3">سفارش</th>
                <th className="text-right font-medium px-4 py-3">محصول</th>
                <th className="text-right font-medium px-4 py-3">تاریخ</th>
                <th className="text-end font-medium px-4 py-3">تعداد</th>
                <th className="text-end font-medium px-4 py-3">بهای واحد</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/receipts/${r.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {r.receipt_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/orders/${r.production_order_id}`}
                      className="text-[var(--text-secondary)] hover:underline"
                    >
                      {r.order_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.product_name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.product_code}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(r.receipt_date)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {formatNumber(r.quantity)}
                    {Number(r.wasted_quantity) > 0 && (
                      <span className="text-xs text-[var(--brand-danger)] ms-1">
                        + {formatNumber(r.wasted_quantity)} ضایعات
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {Number(r.unit_cost) > 0 ? formatNumber(r.unit_cost) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
