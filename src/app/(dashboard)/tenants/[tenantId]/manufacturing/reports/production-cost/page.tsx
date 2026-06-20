import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ProductionCostClient } from './ProductionCostClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'بهای تمام‌شده محصولات' };

export default async function Page({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">بهای تمام‌شده محصولات</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        میانگین هزینه‌ی تولید هر واحد محصول از روی سفارش‌های تکمیل‌شده در بازه
      </p>
      <ProductionCostClient tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
