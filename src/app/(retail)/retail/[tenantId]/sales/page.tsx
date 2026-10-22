import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { PosApp } from '@/features/pos/PosApp';
import { requireRetailArea } from '@/features/retail/server';
import { canUseRetailArea, retailBase } from '@/features/retail/access';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export const metadata = { title: 'فروش جدید | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const { access, tenant, user } = await requireRetailArea(tenantId, 'sales');
  const registers = await listRegistersAction(tenantId);
  return <><RetailPageHeader title="فروش جدید" description="صندوق و شیفت را انتخاب کنید؛ کالاها را اضافه و مبلغ دریافتی را ثبت کنید." />
    {registers.status === 'error' ? <Alert variant="danger">{registers.message}</Alert> :
      <PosApp key={tenantId} tenantId={tenantId} registers={registers.data} company={tenant} userName={user.full_name}
        canManage={canUseRetailArea(access, 'registers')} registersHref={`${retailBase(tenantId)}/registers`} storageKey={`rekar.retail.${tenantId}.register`} />}
  </>;
}
