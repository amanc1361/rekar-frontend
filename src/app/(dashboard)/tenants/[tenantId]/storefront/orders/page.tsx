import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { OrdersList } from '@/features/shop/OrdersList';
import { ReturnRequestsPanel } from '@/features/shop/ReturnRequestsPanel';

export const metadata = { title: 'سفارش‌های آنلاین' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">سفارش‌های آنلاین</h1>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">سفارش‌های فروشگاه آنلاین — آماده‌سازی، ارسال و تحویل را ثبت کنید؛ فاکتور و قبض خودکار صادر می‌شوند.</p>
      <OrdersList tenantId={tenantId} />
      <ReturnRequestsPanel tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
