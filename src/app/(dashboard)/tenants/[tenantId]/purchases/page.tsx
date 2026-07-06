import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import type { ComponentType } from 'react';
import Link from 'next/link';
import {
  BarChart3, ChevronLeft, ClipboardList, CreditCard, ReceiptText, RotateCcw, Settings,
  Truck, AlertCircle, Receipt, Wallet, TrendingDown,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardTitle, Alert } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { purchasesSummaryAction } from '@/features/purchases/actions';
import { getCurrentFiscalYearAction } from '@/features/accounting/actions';
import { loadPermissions, hasPermission } from '@/features/rbac/server/guard';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'خرید' };

export default async function PurchasesHubPage({ params }: Props) {
  const { tenantId } = await params;

  const activeFY = await getCurrentFiscalYearAction(tenantId);
  const fyId = activeFY.status === 'success' && activeFY.data ? activeFY.data.id : undefined;

  const summary = fyId
    ? await purchasesSummaryAction(tenantId, { fiscal_year_id: fyId })
    : { status: 'error' as const, message: 'no FY' };

  const permCtx = await loadPermissions(tenantId);
  const entRes = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(entRes.status === 'success' ? entRes.data : null);
  const sections = [
    { href: `/tenants/${tenantId}/purchases/suppliers`, perm: 'purchases:supplier:read', feat: 'pur.suppliers', icon: Truck, title: 'تأمین‌کنندگان', description: 'مدیریت تأمین‌کنندگان، اطلاعات تماس، مانده پرداختنی' },
    { href: `/tenants/${tenantId}/purchases/documents?type=order`, perm: 'purchases:invoice:read', feat: 'pur.invoices', icon: ClipboardList, title: 'سفارش‌های خرید', description: 'تعهد خرید بدون دریافت — برای پیگیری' },
    { href: `/tenants/${tenantId}/purchases/documents?type=invoice`, perm: 'purchases:invoice:read', feat: 'pur.invoices', icon: ReceiptText, title: 'فاکتورهای خرید', description: 'فاکتور دائم — افزایش موجودی + سند مالی' },
    { href: `/tenants/${tenantId}/purchases/payments`, perm: 'purchases:payment:read', feat: 'pur.payments', icon: CreditCard, title: 'پرداخت‌ها', description: 'پرداخت به تأمین‌کنندگان' },
    { href: `/tenants/${tenantId}/purchases/documents?type=return`, perm: 'purchases:invoice:read', feat: 'pur.invoices', icon: RotateCcw, title: 'برگشت از خرید', description: 'مرجوعی به تأمین‌کننده — کاهش موجودی' },
    { href: `/tenants/${tenantId}/purchases/reports`, perm: 'purchases:report:read', feat: 'pur.reports', icon: BarChart3, title: 'گزارش‌ها', description: 'گزارش‌های خرید، ماهیانه، تأمین‌کنندگان برتر، سنی پرداختنی' },
    { href: `/tenants/${tenantId}/purchases/settings`, perm: 'purchases:settings:read', feat: 'pur.settings', icon: Settings, title: 'تنظیمات', description: 'حساب‌های پیش‌فرض، نرخ مالیات' },
  ].filter((sec) => hasPermission(permCtx, sec.perm) && gate.isFeatureEnabled(sec.feat));

  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">خرید و تأمین</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          مدیریت تأمین‌کنندگان، فاکتور خرید، پرداخت — با اتصال خودکار به انبار و حسابداری
        </p>
      </div>

      {!fyId && (
        <Alert variant="warning" className="mb-6">
          دوره مالی فعالی پیدا نشد — ابتدا یک دوره مالی باز کنید تا بتوانید فاکتور ثبت کنید.
        </Alert>
      )}

      {summary.status === 'success' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard
            label="فاکتورهای خرید"
            value={toFa(summary.data.invoice_count)}
            subtitle={`جمع: ${formatNumber(summary.data.total_purchases)}`}
            icon={Receipt}
          />
          <StatCard
            label="بدهی به تأمین‌کنندگان"
            value={formatNumber(summary.data.total_payable)}
            subtitle="مانده پرداختنی"
            icon={AlertCircle}
          />
          <StatCard
            label="پرداخت‌شده"
            value={formatNumber(summary.data.total_paid)}
            subtitle="کل پرداخت‌های انجام شده"
            icon={Wallet}
          />
          <StatCard
            label="برگشت‌ها"
            value={toFa(summary.data.return_count)}
            subtitle={`جمع: ${formatNumber(summary.data.total_returns)}`}
            icon={TrendingDown}
          />
        </div>
      )}

      {summary.status === 'success' && summary.data.top_supplier_name && (
        <Card className="mb-6">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">برترین تأمین‌کننده</p>
              <p className="mt-1 text-base font-medium text-[var(--text-primary)]">{summary.data.top_supplier_name}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">جمع خرید</p>
              <p className="mt-1 text-base font-bold tabular-nums">
                {formatNumber(summary.data.top_supplier_amount)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href}>
              <Card className="hover:border-[var(--border-secondary)] transition-colors cursor-pointer">
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                    <Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <CardTitle>{s.title}</CardTitle>
                    <CardDescription className="mt-1">{s.description}</CardDescription>
                  </div>
                  <ChevronLeft size={16} className="text-[var(--text-tertiary)] shrink-0 mt-1" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </TenantModulePageContainer>
  );
}

function StatCard({
  label, value, subtitle, icon: Icon,
}: {
  label: string;
  value: string;
  subtitle: string;
  icon: ComponentType<{ size?: number }>;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
          <Icon size={12} />
          <span>{label}</span>
        </div>
        <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">{value}</p>
        <p className="text-xs text-[var(--text-tertiary)] mt-1">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
