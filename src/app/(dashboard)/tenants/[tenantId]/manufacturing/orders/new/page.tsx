import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { CreateOrderForm } from './CreateOrderForm';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'سفارش تولید جدید' };

export default async function NewOrderPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">سفارش تولید جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        محصول و فرمول ساخت آن را انتخاب کنید
      </p>
      <CreateOrderForm tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
