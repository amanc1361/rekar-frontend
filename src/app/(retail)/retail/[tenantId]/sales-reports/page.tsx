import { requireRetailArea } from '@/features/retail/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileBarChart } from 'lucide-react';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { listSalesReportsAction } from '@/features/store/sales-reports/actions';

export const metadata = { title: 'گزارش‌های فروش' };

const GROUPS = [
  { key: 'sales', title: 'فروش' },
  { key: 'purchases', title: 'خرید' },
  { key: 'services', title: 'خدمات' },
  { key: 'profit', title: 'سود و زیان' },
] as const;
// ترتیب نمایش (شماره‌های شرح کار)؛ «جزئیات خدمات» فقط از Drill-down
const ORDER = ['sale-invoices', 'sold-products', 'sold-products-detail', 'buyers', 'buyers-detail', 'product-sales-volume',
  'purchase-invoices', 'suppliers', 'suppliers-detail', 'purchased-products', 'purchased-products-detail',
  'services-performed', 'party-services', 'employee-services', 'service-recipients', 'profit-summary', 'profit-detail'];

export default async function SalesReportsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'salesReports');
  const r = await listSalesReportsAction(tenantId);
  const reports = r.status === 'success' ? r.data.filter((x) => ORDER.includes(x.key)).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)) : [];
  if (!reports.length) notFound();
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های فروش</h1>
      <div className="space-y-5">
        {GROUPS.map((g) => {
          const items = reports.filter((x) => x.group === g.key);
          if (!items.length) return null;
          return (
            <section key={g.key}>
              <h2 className="mb-2 text-sm font-semibold text-[var(--text-secondary)]">{g.title}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((x) => (
                  <Link key={x.key} href={`/retail/${tenantId}/sales-reports/${x.key}`}
                    className="flex items-center gap-3 rounded-lg border border-[var(--border-primary)] p-3 transition-colors hover:border-[var(--color-brand-500,#6366f1)]">
                    <FileBarChart size={18} className="shrink-0 text-[var(--text-tertiary)]" /><span className="font-medium">{x.title}</span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </TenantModulePageContainer>
  );
}
