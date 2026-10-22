import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { ShiftsReport } from '@/features/pos/ShiftsReport';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export const metadata = { title: 'شیفت‌ها | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const { tenant } = await requireRetailArea(tenantId, 'shifts');
  const registers = await listRegistersAction(tenantId);
  return <><RetailPageHeader title="شیفت‌ها و بستن دخل" description="فروش، وجه دریافتی و کسری یا اضافه هر شیفت را بررسی و گزارش پایان شیفت را چاپ کنید." />
    {registers.status === 'error' ? <Alert variant="danger">{registers.message}</Alert> : <ShiftsReport tenantId={tenantId} registers={registers.data} company={tenant.legal_name || tenant.name} />}
  </>;
}
