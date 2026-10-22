import Link from 'next/link';
import { CheckCircle2, Circle, ArrowLeft, Printer } from 'lucide-react';
import { loadRetailContext } from '@/features/retail/server';
import { canUseRetailArea, retailBase } from '@/features/retail/access';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { listRegistersAction } from '@/features/pos/actions';
import { getRetailFiscalYearAction } from '@/features/retail/fiscal-year';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listPriceListsAction } from '@/features/inventory/catalog/actions';
import { listAccountsAction } from '@/features/treasury/core/actions';
import { todayIsoDate } from '@/lib/utils/jalali';
import { Alert } from '@/components/ui';

export const metadata = { title: 'آماده‌سازی | ریکار فروشگاهی' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const { access } = await loadRetailContext(tenantId);
  if (!access.isOwner && !canUseRetailArea(access, 'registers')) return <Alert variant="info">آماده‌سازی فروشگاه را مدیر انجام می‌دهد. برای تعریف صندوق و حساب دریافت با مدیر تماس بگیرید.</Alert>;
  const [fy, wh, prices, accounts, registers] = await Promise.all([
    getRetailFiscalYearAction(tenantId), listWarehousesAction(tenantId), listPriceListsAction(tenantId),
    canUseRetailArea(access, 'accounts') ? listAccountsAction(tenantId, undefined, true) : null,
    canUseRetailArea(access, 'registers') ? listRegistersAction(tenantId) : null,
  ]);
  const base = retailBase(tenantId); const full = `/tenants/${tenantId}`;
  const steps = [
    { title: 'سال مالی باز', text: 'برای تاریخ امروز باید یک سال مالی باز وجود داشته باشد.', done: fy.status === 'success' && !!fy.data && fy.data.status === 'open' && fy.data.start_date.slice(0, 10) <= todayIsoDate() && fy.data.end_date.slice(0, 10) >= todayIsoDate(), href: `${full}/accounting/fiscal-years`, external: true, error: fy.status === 'error' ? fy.message : '' },
    { title: 'انبار کالا', text: 'کالاهای فروش از انبار انتخابی صندوق برداشت می‌شوند.', done: wh.status === 'success' && wh.data.some((w) => w.is_active), href: `${full}/inventory/warehouses`, external: true, error: wh.status === 'error' ? wh.message : '' },
    { title: 'فهرست قیمت', text: 'وجود فهرست پیش‌فرض بررسی می‌شود. قیمت فعال و موجودی هر کالا را پیش از فروش کنترل کنید.', done: prices.status === 'success' && prices.data.some((p) => p.is_active && p.is_default), href: canUseRetailArea(access, 'products') ? `${base}/products` : `${full}/inventory/products`, external: !canUseRetailArea(access, 'products'), error: prices.status === 'error' ? prices.message : '' },
    { title: 'حساب نقدی و بانکی', text: 'یک حساب نقدی لازم است؛ برای فروش کارتی، حساب بانکی هم تعریف کنید.', done: accounts?.status === 'success' && accounts.data.some((a) => a.kind === 'cash' && a.is_active), href: canUseRetailArea(access, 'accounts') ? `${base}/accounts` : '', external: false, error: accounts?.status === 'error' ? accounts.message : !accounts ? 'مجوز حساب‌های دریافت یا ماژول خزانه‌داری لازم است.' : '' },
    { title: 'صندوق فروش', text: 'انبار، حساب دریافت و کاغذ چاپ را برای صندوق تعیین کنید.', done: registers?.status === 'success' && registers.data.some((r) => r.is_active), href: canUseRetailArea(access, 'registers') ? `${base}/registers` : '', external: false, error: registers?.status === 'error' ? registers.message : !registers ? 'مجوز مدیریت صندوق و ماژول صندوق فروشگاهی لازم است.' : '' },
  ];
  return <><RetailPageHeader title="آماده‌سازی فروشگاه" description="این فهرست، وضعیت آماده‌سازی را نشان می‌دهد. قیمت و موجودی هر کالا و یک فروش آزمایشی را پیش از شروع کار کنترل کنید." />
    <div className="max-w-4xl space-y-3">{steps.map((step, index) => <section key={step.title} className="flex items-start gap-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      {step.done ? <CheckCircle2 className="mt-1 shrink-0 text-emerald-600" /> : <Circle className="mt-1 shrink-0 text-[var(--text-tertiary)]" />}
      <div className="min-w-0 flex-1"><h2 className="font-bold">{(index + 1).toLocaleString('fa-IR')}. {step.title}</h2><p className="mt-1 text-sm leading-7 text-[var(--text-secondary)]">{step.text}</p>
        {step.error && <p className="mt-2 text-sm text-[var(--danger)]">{step.error}</p>}
        {step.href && <Link href={step.href} className="mt-3 inline-flex items-center gap-1 text-sm text-emerald-700 underline">{step.external ? 'بررسی در محیط کامل' : 'بررسی و تنظیم'}<ArrowLeft size={14} /></Link>}
      </div></section>)}
      {canUseRetailArea(access, 'sales') && <Link href={`${base}/sales`} className="mt-3 inline-flex rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white">رفتن به صفحه فروش</Link>}
      {canUseRetailArea(access, 'registers') && <Link href={`${base}/setup/hardware`} className="ms-3 mt-3 inline-flex items-center gap-2 rounded-lg border border-[var(--border-primary)] px-5 py-3 font-bold"><Printer size={17} />آزمون بارکدخوان، چاپگر و ترازو</Link>}
    </div>
  </>;
}
