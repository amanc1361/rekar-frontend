import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/storefront/actions';
import { listCashAccountOptionsAction } from '@/features/treasury/actions';
import { RegistersManager } from '@/features/storefront/components/RegistersManager';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'صندوق‌های فروشگاه' };

export default async function StorefrontRegistersPage({ params }: Props) {
  const { tenantId } = await params;

  const [registersR, cashBoxesR, banksR] = await Promise.all([
    listRegistersAction(tenantId),
    listCashAccountOptionsAction(tenantId, 'cash'),
    listCashAccountOptionsAction(tenantId, 'bank'),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        صندوق‌های فروشگاه
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        هر صندوق فروش را به یک صندوق نقدی و یک حساب بانکی خزانه متصل کنید تا
        دریافت‌های نقدی و کارتی به‌صورت خودکار وارد خزانه شوند.
      </p>

      {registersR.status === 'error' ? (
        <Alert variant="danger">{registersR.message}</Alert>
      ) : (
        <RegistersManager
          tenantId={tenantId}
          registers={registersR.data}
          cashBoxes={cashBoxesR.status === 'success' ? cashBoxesR.data : []}
          bankAccounts={banksR.status === 'success' ? banksR.data : []}
        />
      )}
    </TenantModulePageContainer>
  );
}
