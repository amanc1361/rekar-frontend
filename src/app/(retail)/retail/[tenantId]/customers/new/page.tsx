import { SimpleCustomerForm } from '@/features/retail/CatalogForms';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { requireRetailOperation } from '@/features/retail/server';

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params; await requireRetailOperation(tenantId, 'createCustomer');
  return <><RetailPageHeader title="تعریف مشتری" description="نام مشتری و در صورت نیاز اطلاعات تماس را وارد کنید." /><SimpleCustomerForm tenantId={tenantId} /></>;
}
