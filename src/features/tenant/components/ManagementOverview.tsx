import Link from 'next/link';
import { getWorkspaceNavigation } from '../workspace-navigation';
import {
  Wallet, TrendingUp, TrendingDown, ArrowUpLeft, ArrowDownLeft,
  AlertTriangle, ChevronLeft, LayoutDashboard,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { getDashboardAction } from '@/features/accounting/actions';
import { formatNumber, toFa } from '@/lib/utils';

type Props = {
  tenantId: string;
  fiscalYearId: string;
};

const SEVERITY_STYLE: Record<string, { bg: string; border: string; text: string }> = {
  danger: { bg: 'bg-[var(--danger-bg,#fef2f2)]', border: 'border-[var(--danger,#dc2626)]', text: 'text-[var(--danger,#dc2626)]' },
  warning: { bg: 'bg-[var(--warning-bg,#fffbeb)]', border: 'border-[var(--warning,#d97706)]', text: 'text-[var(--warning,#d97706)]' },
  info: { bg: 'bg-[var(--info-bg,#eff6ff)]', border: 'border-[var(--info,#2563eb)]', text: 'text-[var(--info,#2563eb)]' },
};

// خلاصه‌ی مدیریتی — یک‌نگاه به سلامت مالی کسب‌وکار، بالای ناوبری ماژول‌ها
export async function ManagementOverview({ tenantId, fiscalYearId }: Props) {
  const [result, navigation] = await Promise.all([getDashboardAction(tenantId, fiscalYearId), getWorkspaceNavigation(tenantId)]);
  const allowed = new Set(navigation.links.map(link => link.href));
  const base = `/tenants/${tenantId}`;
  if (result.status === 'error') {
    return null; // در صورت خطا، صفحه‌ی ناوبری بدون خلاصه نمایش داده می‌شود
  }
  const snap = result.data;
  const k = snap.kpis;

  const netProfit = Number(k.net_profit_ytd);
  const profitPositive = netProfit >= 0;

  const kpis = [
    {
      label: 'نقدینگی (نقد و بانک)',
      href: `${base}/treasury/reports/liquidity`,
      value: formatNumber(k.cash_and_bank_balance),
      icon: Wallet,
      tone: 'text-[var(--brand,#6366f1)]',
    },
    {
      label: 'سود خالص امسال',
      href: `${base}/accounting/reports/profit-loss`,
      value: formatNumber(k.net_profit_ytd),
      icon: profitPositive ? TrendingUp : TrendingDown,
      tone: profitPositive ? 'text-[var(--success,#16a34a)]' : 'text-[var(--danger,#dc2626)]',
      sub: Number(k.profit_margin) !== 0 ? `حاشیه سود ${toFa(Number(k.profit_margin).toFixed(1))}٪` : undefined,
    },
    {
      label: 'مطالبات (طلب از مشتریان)',
      href: `${base}/accounting/reports/aging?direction=receivable`,
      value: formatNumber(k.total_receivables),
      icon: ArrowDownLeft,
      tone: 'text-[var(--success,#16a34a)]',
    },
    {
      label: 'بدهی‌ها (پرداختنی)',
      href: `${base}/accounting/reports/aging?direction=payable`,
      value: formatNumber(k.total_payables),
      icon: ArrowUpLeft,
      tone: 'text-[var(--danger,#dc2626)]',
    },
  ];

  // فقط هشدارهای مهم (danger/warning) را در صفحه‌ی اصلی نشان بده
  const importantAlerts = (snap.alerts ?? []).filter(
    (a) => a.severity === 'danger' || a.severity === 'warning',
  ).slice(0, 4);

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] flex items-center gap-2">
          <LayoutDashboard size={16} /> یک نگاه به کسب‌وکار
        </h2>
        <Link
          href={`/tenants/${tenantId}/accounting/dashboard`}
          className="text-xs text-[var(--brand,#6366f1)] hover:underline flex items-center gap-1"
        >
          پیشخوان کامل <ChevronLeft size={14} />
        </Link>
      </div>

      {/* نوار KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const clickable = allowed.has(kpi.href.split('?')[0]);
          const card = (
            <Card key={kpi.label} variant={clickable ? 'interactive' : 'default'}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <p className="text-xs text-[var(--text-muted)] leading-snug">{kpi.label}</p>
                  <Icon size={16} className={kpi.tone} />
                </div>
                <p className={`text-lg font-bold tabular-nums mt-2 ${kpi.tone}`}>{kpi.value}</p>
                {kpi.sub && <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{kpi.sub}</p>}
              </CardContent>
            </Card>
          );
          return clickable ? <Link key={kpi.label} href={kpi.href}>{card}</Link> : card;
        })}
      </div>

      {/* هشدارهای مهم */}
      {importantAlerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {importantAlerts.map((alert, i) => {
            const style = SEVERITY_STYLE[alert.severity] ?? SEVERITY_STYLE.info;
            const content = (
              <div className={`flex items-center gap-3 p-3 rounded-lg border ${style.bg} ${style.border}`}>
                <AlertTriangle size={16} className={`${style.text} shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {alert.title}
                    {alert.count > 0 && <span className="tabular-nums"> ({toFa(alert.count)})</span>}
                  </p>
                  {alert.description && (
                    <p className="text-xs text-[var(--text-muted)] truncate">{alert.description}</p>
                  )}
                </div>
                {alert.action_url && <ChevronLeft size={16} className="text-[var(--text-muted)] shrink-0" />}
              </div>
            );
            return alert.action_url ? (
              <Link key={i} href={alert.action_url.startsWith('/accounting/') ? `/tenants/${tenantId}${alert.action_url}` : alert.action_url} className="block hover:opacity-80 transition-opacity">
                {content}
              </Link>
            ) : (
              <div key={i}>{content}</div>
            );
          })}
        </div>
      )}
    </section>
  );
}
