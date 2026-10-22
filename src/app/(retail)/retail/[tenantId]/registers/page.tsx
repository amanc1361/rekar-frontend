import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { RegistersManager } from '@/features/pos/RegistersManager';
import { ScaleSettingsCard } from '@/features/pos/ScaleSettingsCard';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listPriceListsAction } from '@/features/inventory/catalog/actions';
import { listAccountsAction } from '@/features/treasury/core/actions';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export const metadata = { title: 'صندوق‌ها | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'registers');
  const [regs, warehouses, accounts, prices] = await Promise.all([listRegistersAction(tenantId), listWarehousesAction(tenantId), listAccountsAction(tenantId, undefined, true), listPriceListsAction(tenantId)]);
  const error = [regs, warehouses, accounts, prices].find((r) => r.status === 'error');
  if (error?.status === 'error') return <Alert variant="danger">{error.message}</Alert>;
  return <><RetailPageHeader title="صندوق‌های فروش" description="برای هر صندوق، انبار کالا، حساب دریافت پول، قیمت‌ها و تنظیمات چاپ را انتخاب کنید." />
    {regs.status === 'success' && warehouses.status === 'success' && accounts.status === 'success' && prices.status === 'success' &&
      <RegistersManager tenantId={tenantId} registers={regs.data} warehouses={warehouses.data.filter((w) => w.is_active).map((w) => ({ id: w.id, title: w.name }))}
        accounts={accounts.data} priceLists={prices.data.filter((p) => p.is_active).map((p) => ({ id: p.id, title: p.title }))} />}
    <div className="mt-6"><ScaleSettingsCard tenantId={tenantId} canEdit /></div>
  </>;
}
