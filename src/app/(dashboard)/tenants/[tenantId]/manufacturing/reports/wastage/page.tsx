import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { WastageClient } from './WastageClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تحلیل ضایعات' };

export default async function Page({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">تحلیل ضایعات</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        درصد و مقدار ضایعات هر محصول در سفارش‌های دوره
      </p>
      <WastageClient tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
