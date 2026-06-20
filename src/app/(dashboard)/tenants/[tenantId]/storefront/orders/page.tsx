import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listStorefrontOrdersAction } from '@/features/storefront/actions';
import { StorefrontOrdersList } from '@/features/storefront/components/StorefrontOrdersList';
import type { CustomerOrderStatus } from '@/types/api';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ status?: string; phone?: string }>;
};

export const metadata = { title: 'سفارش‌های آنلاین' };

const VALID_STATUSES: CustomerOrderStatus[] = [
  'pending_payment', 'paid', 'preparing',
  'shipped', 'delivered', 'cancelled', 'refunded',
];

export default async function StorefrontOrdersPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const status = sp.status && VALID_STATUSES.includes(sp.status as CustomerOrderStatus)
    ? (sp.status as CustomerOrderStatus)
    : undefined;

  const result = await listStorefrontOrdersAction(tenantId, {
    status,
    phone: sp.phone,
    limit: 50,
  });

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        سفارش‌های آنلاین
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        سفارش‌های ثبت‌شده از فروشگاه آنلاین — وضعیت را به‌روز کنید، آماده‌سازی و ارسال را پیگیری کنید.
      </p>

      {result.status === 'error' ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <StorefrontOrdersList tenantId={tenantId} orders={result.data} />
      )}
    </TenantModulePageContainer>
  );
}
