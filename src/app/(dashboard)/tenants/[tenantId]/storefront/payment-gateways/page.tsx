import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listPaymentGatewaysAction } from '@/features/storefront/actions';
import { PaymentGatewaysManager } from '@/features/storefront/components/PaymentGatewaysManager';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'درگاه‌های پرداخت' };

export default async function PaymentGatewaysPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listPaymentGatewaysAction(tenantId);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        درگاه‌های پرداخت
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        تنظیم درگاه‌های پرداخت آنلاین (مثل زرین‌پال) برای فروشگاه آنلاین.
      </p>

      {result.status === 'error' ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <PaymentGatewaysManager tenantId={tenantId} initial={result.data} />
      )}
    </TenantModulePageContainer>
  );
}
