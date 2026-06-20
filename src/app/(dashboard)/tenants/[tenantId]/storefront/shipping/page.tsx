import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listShippingMethodsAction } from '@/features/storefront/actions/shipping';
import { ShippingMethodsManager } from '@/features/storefront/components/ShippingMethodsManager';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'روش‌های ارسال' };

export default async function ShippingMethodsPage({ params }: Props) {
  const { tenantId } = await params;
  const methodsR = await listShippingMethodsAction(tenantId);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        روش‌های ارسال
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        روش‌های ارسال فروشگاه آنلاین را تعریف کنید. می‌توانید هزینه‌ی ثابت، ارسال رایگان،
        یا ارسال رایگان بالای یک مبلغ مشخص تعیین کنید. مشتریان هنگام ثبت سفارش یکی از این روش‌ها را انتخاب می‌کنند.
      </p>

      {methodsR.status === 'error' ? (
        <Alert variant="danger">{methodsR.message}</Alert>
      ) : (
        <ShippingMethodsManager tenantId={tenantId} methods={methodsR.data} />
      )}
    </TenantModulePageContainer>
  );
}
