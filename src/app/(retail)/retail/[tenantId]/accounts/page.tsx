import { AccountsManager } from '@/features/treasury/accounts/AccountsManager';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export const metadata = { title: 'حساب‌های دریافت | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const { access } = await requireRetailArea(tenantId, 'accounts');
  const canManage = access.isOwner || access.permissions.has('*') || access.permissions.has('treasury:account:manage');
  return <><RetailPageHeader title="حساب‌های دریافت" description="حساب نقدی برای وجه داخل کشو و حساب بانکی برای دریافت کارت‌خوان تعریف کنید؛ سپس آن‌ها را به صندوق فروش متصل کنید." />
    <AccountsManager tenantId={tenantId} kind="all" canManage={canManage} />
  </>;
}
