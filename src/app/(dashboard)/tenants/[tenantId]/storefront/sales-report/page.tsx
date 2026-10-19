import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listRegistersAction } from '@/features/pos/actions';
import { SalesReport } from '@/features/pos/SalesReport';

export const metadata = { title: 'گزارش فروش صندوق' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const regs = await listRegistersAction(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mb-5 mt-1"><h1 className="text-2xl font-bold">گزارش فروش صندوق</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">فروش صندوق‌ها به تفکیک روز، ساعت، صندوقدار و کالا — بر پایه‌ی فاکتورهای ثبت‌شده‌ی صندوق.</p></div>
      <SalesReport tenantId={tenantId} registers={regs.status === 'success' ? regs.data.map((r) => ({ id: r.id, name: r.name })) : []} />
    </TenantModulePageContainer>
  );
}
