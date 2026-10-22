import Link from 'next/link';
import { ShoppingCart, Settings2, Wallet, BarChart3, Clock3, CheckCircle2, Package, Users, Warehouse, Truck, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Alert } from '@/components/ui';
import { loadRetailContext } from '@/features/retail/server';
import { canUseRetailArea, RETAIL_AREAS, retailBase, type RetailArea } from '@/features/retail/access';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { listRegistersAction } from '@/features/pos/actions';

const icons = { invoices: ShoppingCart, services: Settings2, partyReports: Users, salesReports: BarChart3, printTemplates: Settings2, sales: ShoppingCart, registers: Settings2, accounts: Wallet, shifts: Clock3, reports: BarChart3, products: Package, customers: Users, inventory: Warehouse, purchases: Truck, receipts: ArrowDownLeft, payments: ArrowUpRight };
export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ denied?: string }> }) {
  const { tenantId } = await params;
  const { access, tenant } = await loadRetailContext(tenantId);
  const query = await searchParams;
  const canReadRegisters = canUseRetailArea(access, 'sales') || canUseRetailArea(access, 'registers') || canUseRetailArea(access, 'reports');
  const registers = canReadRegisters ? await listRegistersAction(tenantId) : null;
  const active = registers?.status === 'success' ? registers.data.filter((r) => r.is_active) : null;
  const base = retailBase(tenantId);
  return <>
    <RetailPageHeader title={`خوش آمدید به ${tenant.name}`} description="برای فروش روزانه، دریافت وجه و بررسی دخل، از میان‌برهای زیر استفاده کنید." />
    {query.denied && <div className="mb-5"><Alert variant="warning">مجوز لازم برای این بخش را ندارید. برای تغییر دسترسی با مدیر شرکت تماس بگیرید.</Alert></div>}
    {registers?.status === 'error' && <div className="mb-5"><Alert variant="danger">{registers.message}</Alert></div>}
    {active && <div className="mb-6 grid gap-3 sm:grid-cols-3">{[
      ['صندوق فعال', active.length], ['شیفت باز', active.filter((r) => r.open_shift).length], ['آماده شروع شیفت', active.filter((r) => !r.open_shift).length],
    ].map(([label, value]) => <div key={label} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5"><p className="text-xs text-[var(--text-secondary)]">{label}</p><p className="mt-2 text-3xl font-bold">{Number(value).toLocaleString('fa-IR')}</p></div>)}</div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.keys(RETAIL_AREAS) as RetailArea[]).filter((area) => canUseRetailArea(access, area)).map((area) => {
      const item = RETAIL_AREAS[area]; const Icon = icons[area];
      return <Link key={area} href={`${base}/${item.path}`} className={`flex items-center gap-4 rounded-2xl border p-6 transition-shadow hover:shadow-md ${area === 'sales' ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-[var(--border-primary)] bg-[var(--bg-primary)]'}`}><Icon size={27} /><span className="text-lg font-bold">{item.label}</span></Link>;
    })}<Link href={`${base}/setup`} className="flex items-center gap-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-6"><CheckCircle2 size={27} /><span className="text-lg font-bold">آماده‌سازی فروشگاه</span></Link></div>
    {active?.length === 0 && <div className="mt-6"><Alert variant="info">برای شروع فروش، ابتدا حساب دریافت و صندوق فروش را از بخش آماده‌سازی تعریف کنید.</Alert></div>}
  </>;
}
