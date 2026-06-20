import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { CreateBOMForm } from './CreateBOMForm';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'فرمول ساخت جدید' };

export default async function NewBOMPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">فرمول ساخت جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        ترکیب مواد اولیه و مقدار خروجی این فرمول را مشخص کنید
      </p>
      <CreateBOMForm tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
