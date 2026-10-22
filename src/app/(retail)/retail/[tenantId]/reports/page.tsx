import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { SalesReport } from '@/features/pos/SalesReport';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export const metadata = { title: 'گزارش دخل | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'reports');
  const registers = await listRegistersAction(tenantId);
  return <><RetailPageHeader title="گزارش دخل" description="فروش صندوق‌ها، برگشت، نقد، کارت و نسیه را برای بازه دلخواه بررسی کنید. این گزارش فقط فروش صندوق‌ها را پوشش می‌دهد؛ قبض‌های مستقل خزانه‌داری در آن نیستند. خالص فروش، سود خالص فروشگاه نیست." />
    {registers.status === 'error' ? <Alert variant="danger">{registers.message}</Alert> : <SalesReport tenantId={tenantId} registers={registers.data.map((r) => ({ id: r.id, name: r.name }))} />}
  </>;
}
