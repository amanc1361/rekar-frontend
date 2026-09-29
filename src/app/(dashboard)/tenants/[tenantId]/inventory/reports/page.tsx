import Link from 'next/link';
import { BarChart3, ChevronLeft, FileText, ListChecks, Lock, ShoppingCart, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';

export const metadata = { title: 'گزارش‌های انبار' };

type Props = { params: Promise<{ tenantId: string }> };

type Item = { href: string; title: string; description: string; icon: typeof FileText };

function ReportCard({ title, description, items, accent }: { title: string; description: string; items: Item[]; accent?: boolean }) {
  return (
    <section className={`overflow-hidden rounded-xl border bg-[var(--bg-elevated,var(--bg-primary))] ${accent ? 'border-[var(--color-brand-500)]/30' : 'border-[var(--border-primary)]'}`}>
      <div className="border-b border-[var(--border-primary)] px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
          {accent ? <Lock size={16} className="text-[var(--color-brand-600)]" /> : <BarChart3 size={16} />} {title}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{description}</p>
      </div>
      <div className="divide-y divide-[var(--border-primary)]">
        {items.map((it) => (
          <Link key={it.href} href={it.href} className="group flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-secondary)]/60">
            <it.icon size={18} className="shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--color-brand-600)]" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-[var(--text-primary)]">{it.title}</div>
              <div className="truncate text-xs text-[var(--text-tertiary)]">{it.description}</div>
            </div>
            <ChevronLeft size={16} className="shrink-0 text-[var(--text-tertiary)]" />
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * گزارش‌های انبار: گزارش‌های مقداری برای همه‌ی کاربران انبار، و کارت جدای
 * گزارش‌های حسابداری (ارزش ریالی) فقط برای کاربر با دسترسی حسابداری.
 * سرور هم همین را اعمال می‌کند؛ پنهان کردن کارت فقط برای تجربه‌ی کاربری است.
 */
export default async function InventoryReportsPage({ params }: Props) {
  const { tenantId } = await params;
  const perm = await loadPermissions(tenantId);
  const canSeeAccounting = hasPermission(perm, 'acc:report:read');
  const base = `/tenants/${tenantId}/inventory`;
  const inventory: Item[] = [
    { href: `${base}/stock`, title: 'موجودی کالا', description: 'موجودی هر کالا در هر انبار', icon: ListChecks },
    { href: `${base}/reports/kardex`, title: 'کاردکس کالا', description: 'ورود و خروج یک کالا و مانده‌ی مقداری پس از هر حرکت', icon: FileText },
    { href: `${base}/reports/goods-movement`, title: 'گردش کالا', description: 'اول دوره، ورود، خروج و پایان دوره‌ی کالاها در یک بازه', icon: FileText },
    { href: `${base}/reports/low-stock`, title: 'کالاهای رسیده به نقطه سفارش', description: 'موجودی کمتر یا مساوی نقطه سفارش', icon: TrendingDown },
    { href: `${base}/reports/reorder-suggestions`, title: 'پیشنهاد سفارش خرید', description: 'بر اساس سرعت فروش و نقطه سفارش', icon: ShoppingCart },
  ];
  const accounting: Item[] = [
    { href: `${base}/reports/valuation`, title: 'ارزش موجودی', description: 'ارزش ریالی موجودی هر انبار', icon: TrendingUp },
    { href: `${base}/reports/accounting-kardex`, title: 'کارت حسابداری موجودی کالا', description: 'کاردکس ریالی: مقدار، بها و مانده‌ی ریالی پس از هر حرکت', icon: Wallet },
    { href: `${base}/reports/accounting-movement`, title: 'گردش مقدار و کاردکس کالاها', description: 'اول دوره، ورود، خروج و پایان دوره — مقدار و ریال', icon: Wallet },
  ];
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های انبار</h1>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ReportCard title="گزارش‌های انبار" description="گزارش‌های مقداری — بدون ارزش ریالی" items={inventory} />
        {canSeeAccounting && (
          <ReportCard title="گزارش‌های حسابداری موجودی" description="ارزش ریالی کالا — فقط کاربران با دسترسی حسابداری" items={accounting} accent />
        )}
      </div>
    </TenantModulePageContainer>
  );
}
