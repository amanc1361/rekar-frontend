import { Alert } from '@/components/ui';
import { listRegistersAction, scaleSettingsAction } from '@/features/pos/actions';
import { RetailHardwareCheck } from '@/features/retail/RetailHardwareCheck';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { requireRetailArea } from '@/features/retail/server';

export const metadata = { title: 'آزمون تجهیزات | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'registers');
  const [registers, scale] = await Promise.all([listRegistersAction(tenantId), scaleSettingsAction(tenantId)]);
  if (registers.status === 'error') return <Alert variant="danger">{registers.message}</Alert>;
  return <><RetailPageHeader title="آزمون تجهیزات فروشگاه" description="این کنترل را روی هر رایانه و مرورگری که به صندوق متصل است انجام دهید." />
    <RetailHardwareCheck tenantId={tenantId} registers={registers.data} scaleEnabled={scale.status === 'success' && scale.data.enabled} />
  </>;
}
