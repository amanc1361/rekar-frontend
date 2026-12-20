import Link from 'next/link';
import { Plus, ClipboardList } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listOrdersAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import type { ProductionOrderStatus } from '@/features/manufacturing/types';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'سفارش‌های تولید' };

function StatusBadge({ status }: { status: ProductionOrderStatus }) {
  const labels: Record<ProductionOrderStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  approved: { label: 'تأییدشده', variant: 'info' },
  released: { label: 'آزادشده', variant: 'info' },
  on_hold: { label: 'متوقف', variant: 'warning' },
  closed: { label: 'بسته‌شده', variant: 'success' },
    draft:       { label: 'پیش‌نویس',    variant: 'default' },
    in_progress: { label: 'در حال تولید', variant: 'info' },
    completed:   { label: 'تکمیل‌شده',    variant: 'success' },
    cancelled:   { label: 'لغو شده',      variant: 'danger' },
  };
  const { label, variant } = labels[status];
  return <Badge variant={variant} size="sm">{label}</Badge>;
}

export default async function OrdersPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listOrdersAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const orders = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">سفارش‌های تولید</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            برنامه‌ریزی و پیگیری سفارش‌های تولید بر اساس فرمول‌های ساخت
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/manufacturing/orders/new`}>
          <Button iconStart={<Plus size={14} />}>سفارش جدید</Button>
        </Link>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <ClipboardList size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز سفارش تولیدی ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای شروع تولید، یک سفارش تولید بر اساس یک فرمول ساخت ایجاد کنید.
            </p>
            <div className="mt-5">
              <Link href={`/tenants/${tenantId}/manufacturing/orders/new`}>
                <Button iconStart={<Plus size={14} />}>ایجاد اولین سفارش</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره</th>
                <th className="text-right font-medium px-4 py-3">محصول</th>
                <th className="text-end font-medium px-4 py-3">برنامه‌ریزی</th>
                <th className="text-end font-medium px-4 py-3">تولیدشده</th>
                <th className="text-right font-medium px-4 py-3">تاریخ شروع</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/orders/${o.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {o.order_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{o.product_name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{o.product_code}</div>
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(o.planned_quantity)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {formatNumber(o.produced_quantity)}
                    {Number(o.wasted_quantity) > 0 && (
                      <span className="text-xs text-[var(--brand-danger)] ms-1">
                        + {formatNumber(o.wasted_quantity)} ضایعات
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">
                    {o.planned_start_date ? formatDate(o.planned_start_date) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
