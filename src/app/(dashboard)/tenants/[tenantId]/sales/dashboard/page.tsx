import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from 'next/link';
import {
  TrendingUp, FileText, Wallet, AlertTriangle,
  Users, Package, ChevronLeft, Calendar,
} from 'lucide-react';
import {
  salesSummaryAction,
  salesByPeriodAction,
  topProductsAction,
  topCustomersAction,
} from '@/features/sales/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { SalesTrendChart } from './SalesTrendChart';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'پیشخوان فروش' };

export default async function SalesDashboardPage({ params }: Props) {
  const { tenantId } = await params;

  // یافتن دوره مالی فعال
  const fyResult = await getActiveFiscalYearAction(tenantId);
  const activeFY = fyResult.status === 'success' ? fyResult.data : null;

  if (!activeFY) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mb-4">پیشخوان فروش</h1>
        <Alert variant="info">
          ابتدا یک دوره مالی فعال تنظیم کنید تا گزارش‌های فروش نمایش داده شود.
        </Alert>
      </TenantModulePageContainer>
    );
  }

  // فراخوانی موازی ۴ گزارش
  const [summaryRes, periodRes, topProductsRes, topCustomersRes] = await Promise.all([
    salesSummaryAction(tenantId, { fiscal_year_id: activeFY.id }),
    salesByPeriodAction(tenantId, { fiscal_year_id: activeFY.id }),
    topProductsAction(tenantId, { fiscal_year_id: activeFY.id, limit: 5 }),
    topCustomersAction(tenantId, { fiscal_year_id: activeFY.id, limit: 5 }),
  ]);

  const summary = summaryRes.status === 'success' ? summaryRes.data : null;
  const periodRows = periodRes.status === 'success' ? periodRes.data : [];
  const topProducts = topProductsRes.status === 'success' ? topProductsRes.data : [];
  const topCustomers = topCustomersRes.status === 'success' ? topCustomersRes.data : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-baseline justify-between mb-1">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پیشخوان فروش</h1>
        <span className="text-xs text-[var(--text-tertiary)] flex items-center gap-1.5">
          <Calendar size={12} />
          دوره مالی {activeFY.name}
        </span>
      </div>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        نمای کلی فروش، روند ماهانه، و گزارش‌های کلیدی در یک نگاه
      </p>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard
          icon={TrendingUp}
          label="جمع فروش"
          value={summary ? `${formatNumber(Number(summary.total_sales))}` : '۰'}
          suffix="تومان"
          accent="green"
        />
        <KPICard
          icon={FileText}
          label="تعداد فاکتور"
          value={summary ? toFa(summary.total_invoice_count) : '۰'}
          suffix="فاکتور"
          accent="blue"
        />
        <KPICard
          icon={Wallet}
          label="مانده مطالبات"
          value={summary ? formatNumber(Number(summary.total_receivable)) : '۰'}
          suffix="تومان"
          accent="amber"
        />
        <KPICard
          icon={AlertTriangle}
          label="مطالبات معوق"
          value={summary ? formatNumber(Number(summary.overdue_amount)) : '۰'}
          suffix="تومان"
          accent="red"
          sub={summary ? `${toFa(summary.overdue_count)} فاکتور` : undefined}
        />
      </div>

      {/* Sales Trend Chart */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 mb-6">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="font-bold text-[var(--text-primary)]">روند فروش ماهانه</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">مقایسه فروش، تخفیف و مالیات در ماه‌های دوره مالی</p>
          </div>
          <Link
            href={`/tenants/${tenantId}/sales/reports/by-period`}
            className="text-xs text-[var(--brand-600)] hover:underline flex items-center gap-1"
          >
            جزئیات کامل
            <ChevronLeft size={12} />
          </Link>
        </div>

        {periodRows.length === 0 ? (
          <div className="text-center py-12 text-sm text-[var(--text-tertiary)]">
            هنوز فاکتوری ثبت نشده است
          </div>
        ) : (
          <SalesTrendChart rows={periodRows} />
        )}
      </div>

      {/* Top Products + Top Customers side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-6">
        {/* Top Products */}
        <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-baseline justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package size={16} className="text-[var(--text-tertiary)]" />
              <h2 className="font-bold text-[var(--text-primary)]">۵ کالای پرفروش</h2>
            </div>
            <Link
              href={`/tenants/${tenantId}/sales/reports/top-products`}
              className="text-xs text-[var(--brand-600)] hover:underline flex items-center gap-1"
            >
              همه
              <ChevronLeft size={12} />
            </Link>
          </div>

          {topProducts.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] py-6 text-center">
              داده‌ای موجود نیست
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="text-right font-normal py-1.5">کالا</th>
                  <th className="text-left font-normal py-1.5">مبلغ فروش</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={p.product_id} className="border-t border-[var(--border-soft)]">
                    <td className="py-2 truncate max-w-[200px]">
                      <span className="text-[var(--text-tertiary)] ms-1.5">{toFa(i + 1)}.</span>
                      <span className="font-medium">{p.product_name}</span>
                    </td>
                    <td className="text-left tabular py-2 text-[var(--text-secondary)]">
                      {formatNumber(Number(p.revenue))}
                      <span className="text-[10px] text-[var(--text-tertiary)] ms-1">تومان</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Top Customers */}
        <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-baseline justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-[var(--text-tertiary)]" />
              <h2 className="font-bold text-[var(--text-primary)]">۵ مشتری برتر</h2>
            </div>
            <Link
              href={`/tenants/${tenantId}/sales/reports/top-customers`}
              className="text-xs text-[var(--brand-600)] hover:underline flex items-center gap-1"
            >
              همه
              <ChevronLeft size={12} />
            </Link>
          </div>

          {topCustomers.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] py-6 text-center">
              داده‌ای موجود نیست
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="text-right font-normal py-1.5">مشتری</th>
                  <th className="text-left font-normal py-1.5">جمع خرید</th>
                </tr>
              </thead>
              <tbody>
                {topCustomers.map((c, i) => (
                  <tr key={c.customer_id} className="border-t border-[var(--border-soft)]">
                    <td className="py-2 truncate max-w-[200px]">
                      <span className="text-[var(--text-tertiary)] ms-1.5">{toFa(i + 1)}.</span>
                      <span className="font-medium">{c.customer_name}</span>
                    </td>
                    <td className="text-left tabular py-2 text-[var(--text-secondary)]">
                      {formatNumber(Number(c.total_amount))}
                      <span className="text-[10px] text-[var(--text-tertiary)] ms-1">تومان</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Quick links to detailed reports */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
        <h2 className="font-bold text-[var(--text-primary)] mb-3">گزارش‌های تفصیلی</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <ReportLink href={`/tenants/${tenantId}/sales/reports/by-period`} label="فروش ماهیانه" />
          <ReportLink href={`/tenants/${tenantId}/sales/reports/top-customers`} label="مشتریان برتر" />
          <ReportLink href={`/tenants/${tenantId}/sales/reports/top-products`} label="کالاهای پرفروش" />
          <ReportLink href={`/tenants/${tenantId}/sales/reports/aging`} label="تحلیل سنی دریافتنی‌ها" />
        </div>
      </div>
    </TenantModulePageContainer>
  );
}

// ─── KPI Card ──────────────────────────────────────────────────────

function KPICard({
  icon: Icon, label, value, suffix, accent, sub,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  suffix?: string;
  accent: 'green' | 'blue' | 'amber' | 'red';
  sub?: string;
}) {
  const accentColors: Record<typeof accent, { bg: string; fg: string }> = {
    green: {
      bg: 'color-mix(in oklch, var(--chart-green) 12%, transparent)',
      fg: 'var(--chart-green)',
    },
    blue: {
      bg: 'color-mix(in oklch, var(--chart-blue) 12%, transparent)',
      fg: 'var(--chart-blue)',
    },
    amber: {
      bg: 'color-mix(in oklch, var(--chart-orange) 12%, transparent)',
      fg: 'var(--chart-orange)',
    },
    red: {
      bg: 'color-mix(in oklch, var(--chart-red) 12%, transparent)',
      fg: 'var(--chart-red)',
    },
  };
  const c = accentColors[accent];

  return (
    <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs text-[var(--text-tertiary)]">{label}</span>
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center"
          style={{ background: c.bg, color: c.fg }}
        >
          <Icon size={14} />
        </div>
      </div>
      <div className="text-xl font-bold text-[var(--text-primary)] tabular">{value}</div>
      {suffix && (
        <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{suffix}</div>
      )}
      {sub && (
        <div className="text-[11px] text-[var(--text-tertiary)] mt-1">{sub}</div>
      )}
    </div>
  );
}

function ReportLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between px-3 py-2.5 rounded-md border border-[var(--border-soft)] hover:bg-[var(--bg-secondary)] transition-colors text-sm"
    >
      <span className="text-[var(--text-primary)]">{label}</span>
      <ChevronLeft size={14} className="text-[var(--text-tertiary)]" />
    </Link>
  );
}
