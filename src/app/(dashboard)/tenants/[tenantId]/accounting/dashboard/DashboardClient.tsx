'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard, TrendingUp, TrendingDown, DollarSign, Wallet,
  ArrowUpRight, ArrowDownRight, Calendar, ChevronDown, RefreshCw,
  Users, Building2, Banknote, FileText, AlertCircle, AlertTriangle,
  CheckCircle2, Info, Target, Activity, PieChart as PieIcon,
  BarChart3,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { getDashboardAction } from '@/features/accounting/actions';
import type {
  DashboardSnapshot, DashboardKPIs, MonthlyDataPoint,
  DistributionItem, EntityBalance, DashboardAlert,
} from '@/features/accounting/api';
import type { FiscalYearAccounting } from '@/types/api';
import { LineChart } from './LineChart';
import { DonutChart } from './DonutChart';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  selectedFyId: string;
  initialSnapshot: DashboardSnapshot | null;
  initialError: string | null;
};

const MONTH_LABELS = [
  'فر', 'ار', 'خر', 'تی', 'مر', 'شه',
  'مه', 'آب', 'آذ', 'دی', 'به', 'اس',
];

// رنگ‌های ثابت برای charts
const CHART_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16',
];

export function DashboardClient({
  tenantId, fiscalYears, selectedFyId, initialSnapshot, initialError,
}: Props) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [error, setError] = useState(initialError);
  const [pending, startTransition] = useTransition();

  const handleFyChange = (fyId: string) => {
    router.push(`/tenants/${tenantId}/accounting/dashboard?fy=${fyId}`);
  };

  const handleRefresh = () => {
    setError(null);
    startTransition(async () => {
      const r = await getDashboardAction(tenantId, selectedFyId);
      if (r.status === 'error') { setError(r.message); return; }
      setSnapshot(r.data);
    });
  };

  if (!snapshot) {
    return (
      <div className="space-y-4 mt-1">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <LayoutDashboard size={22} />
          داشبورد مدیریتی
        </h1>
        {error && <Alert variant="danger">{error}</Alert>}
        <Card>
          <CardContent className="p-12 text-center">
            <LayoutDashboard size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <p className="text-sm text-[var(--text-secondary)]">داده‌ای برای نمایش وجود ندارد</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <LayoutDashboard size={22} />
            داشبورد مدیریتی
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {snapshot.fiscal_year_name}
            {' • '}
            تا تاریخ <span className="tabular-nums" dir="ltr">{formatIsoJalali(snapshot.as_of_date)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedFyId} onChange={(e) => handleFyChange(e.target.value)}
            className="h-9 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none"
          >
            {fiscalYears.map((y) => (
              <option key={y.id} value={y.id}>{y.name}</option>
            ))}
          </select>
          <Button variant="ghost" iconStart={<RefreshCw size={14} />} onClick={handleRefresh} loading={pending}>
            بازخوانی
          </Button>
          <PrintButton filename="dashboard" />
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Alerts */}
      {(snapshot.alerts?.length ?? 0) > 0 && (
        <AlertsBar tenantId={tenantId} alerts={snapshot.alerts ?? []} />
      )}

      {/* KPI Cards Row 1 — درآمد و هزینه */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="درآمد YTD"
          value={snapshot.kpis.total_revenue_ytd}
          growth={snapshot.kpis.revenue_growth_pct}
          icon={<TrendingUp size={18} />}
          color="success"
        />
        <KPICard
          label="هزینه YTD"
          value={snapshot.kpis.total_expense_ytd}
          growth={snapshot.kpis.expense_growth_pct}
          icon={<TrendingDown size={18} />}
          color="danger"
          invertGrowth={true}
        />
        <KPICard
          label="سود خالص"
          value={snapshot.kpis.net_profit_ytd}
          subValue={
            parseFloat(snapshot.kpis.profit_margin) !== 0
              ? `حاشیه سود: ${toFa(parseFloat(snapshot.kpis.profit_margin).toFixed(1))}%`
              : undefined
          }
          icon={<DollarSign size={18} />}
          color={parseFloat(snapshot.kpis.net_profit_ytd) >= 0 ? 'success' : 'danger'}
        />
        <KPICard
          label="نقد و بانک"
          value={snapshot.kpis.cash_and_bank_balance}
          icon={<Wallet size={18} />}
          color="default"
        />
      </div>

      {/* KPI Row 2 — مطالبات/بدهی/نسبت‌ها */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        <SmallKPICard label="مطالبات" value={snapshot.kpis.total_receivables} icon={<Users size={14} />} />
        <SmallKPICard label="پرداختنی‌ها" value={snapshot.kpis.total_payables} icon={<Building2 size={14} />} />
        <SmallKPICard
          label="نسبت جاری"
          value={toFa(parseFloat(snapshot.kpis.current_ratio).toFixed(2))}
          icon={<Activity size={14} />}
          variant="ratio"
        />
        <SmallKPICard
          label="نسبت آنی"
          value={toFa(parseFloat(snapshot.kpis.quick_ratio).toFixed(2))}
          icon={<Activity size={14} />}
          variant="ratio"
        />
        <SmallKPICard
          label="بدهی/دارایی"
          value={`${toFa(parseFloat(snapshot.kpis.debt_to_asset_ratio).toFixed(1))}%`}
          icon={<Target size={14} />}
          variant="ratio"
        />
        <SmallKPICard
          label="کل حساب‌ها"
          value={toFa(snapshot.kpis.total_accounts_count)}
          icon={<FileText size={14} />}
          variant="ratio"
        />
      </div>

      {/* Charts Row 1 — Revenue/Expense trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-3">
              <BarChart3 size={16} />
              روند درآمد و هزینه ماهانه
            </h3>
            <MonthlyRevenueExpenseChart data={snapshot.monthly_revenue_expense} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-3">
              <Banknote size={16} />
              روند مانده نقد و بانک
            </h3>
            <CashBalanceChart data={snapshot.monthly_cash_balance} />
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 — Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-3">
              <PieIcon size={16} />
              توزیع هزینه‌ها
            </h3>
            <DistributionView items={snapshot.expense_distribution} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-3">
              <PieIcon size={16} />
              توزیع درآمدها
            </h3>
            <DistributionView items={snapshot.revenue_distribution} />
          </CardContent>
        </Card>
      </div>

      {/* Top entities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-0">
            <div className="px-4 py-3 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <Users size={16} />
                بیشترین مطالبات (طلب از مشتریان)
              </h3>
            </div>
            <EntityList items={snapshot.top_receivables} variant="receivable" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-0">
            <div className="px-4 py-3 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <Building2 size={16} />
                بیشترین بدهی‌ها (به تامین‌کنندگان)
              </h3>
            </div>
            <EntityList items={snapshot.top_payables} variant="payable" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// KPI Cards
// ════════════════════════════════════════════════════════════════

function KPICard({
  label, value, growth, subValue, icon, color, invertGrowth,
}: {
  label: string;
  value: string;
  growth?: string;
  subValue?: string;
  icon: React.ReactNode;
  color: 'success' | 'danger' | 'default';
  invertGrowth?: boolean;
}) {
  const colorClasses = {
    success: 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]',
    danger:  'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]',
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
  };

  const growthNum = growth ? parseFloat(growth) : 0;
  const isGrowthUp = growthNum > 0;
  // برای expense، رشد مثبت = منفی (بد)
  const isFavorable = invertGrowth ? !isGrowthUp : isGrowthUp;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
            {icon}
          </div>
          {growth !== undefined && growthNum !== 0 && (
            <div className={`flex items-center gap-0.5 text-xs font-medium ${
              isFavorable ? 'text-[var(--success)]' : 'text-[var(--danger)]'
            }`}>
              {isGrowthUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              <span className="tabular-nums">{toFa(Math.abs(growthNum).toFixed(1))}%</span>
            </div>
          )}
        </div>
        <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
        <div className="text-xl font-bold tabular-nums mt-0.5">{formatNumber(value)}</div>
        {subValue && (
          <div className="text-xs text-[var(--text-tertiary)] mt-1">{subValue}</div>
        )}
      </CardContent>
    </Card>
  );
}

function SmallKPICard({
  label, value, icon, variant,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  variant?: 'ratio';
}) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
          {icon}
          <span>{label}</span>
        </div>
        <div className="text-base font-bold tabular-nums">
          {variant === 'ratio' ? value : formatNumber(value)}
        </div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// Charts
// ════════════════════════════════════════════════════════════════

function MonthlyRevenueExpenseChart({ data }: { data: MonthlyDataPoint[] | null | undefined }) {
  const safeData = data ?? [];
  if (safeData.length === 0) {
    return <div className="text-center text-sm text-[var(--text-tertiary)] py-8">داده‌ای موجود نیست</div>;
  }

  // پر کردن ۱۲ ماه
  const filled = useMemo(() => {
    const map = new Map<number, MonthlyDataPoint>();
    safeData.forEach((p) => map.set(p.month_no, p));
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      return map.get(m) || { month_no: m, year: 0, revenue: '0', expense: '0', net_flow: '0', balance: '0' };
    });
  }, [safeData]);

  return (
    <LineChart
      labels={MONTH_LABELS}
      series={[
        {
          label: 'درآمد',
          color: '#10b981',
          values: filled.map((p) => parseFloat(p.revenue) || 0),
        },
        {
          label: 'هزینه',
          color: '#ef4444',
          values: filled.map((p) => parseFloat(p.expense) || 0),
        },
      ]}
      height={240}
    />
  );
}

function CashBalanceChart({ data }: { data: MonthlyDataPoint[] | null | undefined }) {
  const safeData = data ?? [];
  if (safeData.length === 0) {
    return <div className="text-center text-sm text-[var(--text-tertiary)] py-8">داده‌ای موجود نیست</div>;
  }

  const filled = useMemo(() => {
    const map = new Map<number, MonthlyDataPoint>();
    safeData.forEach((p) => map.set(p.month_no, p));
    let lastBalance = 0;
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const p = map.get(m);
      if (p) { lastBalance = parseFloat(p.balance) || 0; return p; }
      return { month_no: m, year: 0, revenue: '0', expense: '0', net_flow: '0', balance: lastBalance.toString() };
    });
  }, [safeData]);

  return (
    <LineChart
      labels={MONTH_LABELS}
      series={[
        {
          label: 'مانده نقد و بانک',
          color: '#3b82f6',
          values: filled.map((p) => parseFloat(p.balance) || 0),
        },
      ]}
      height={240}
    />
  );
}

function DistributionView({ items }: { items: DistributionItem[] | null | undefined }) {
  const safeItems = items ?? [];
  if (safeItems.length === 0) {
    return <div className="text-center text-sm text-[var(--text-tertiary)] py-8">داده‌ای موجود نیست</div>;
  }
  return (
    <DonutChart
      items={safeItems.map((d, i) => ({
        label: d.account_name,
        value: parseFloat(d.amount) || 0,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }))}
    />
  );
}

// ════════════════════════════════════════════════════════════════
// Entity List (Receivables / Payables)
// ════════════════════════════════════════════════════════════════

function EntityList({
  items, variant,
}: { items: EntityBalance[] | null | undefined; variant: 'receivable' | 'payable' }) {
  const safeItems = items ?? [];
  if (safeItems.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
        داده‌ای یافت نشد
      </div>
    );
  }

  const maxBalance = Math.max(...safeItems.map((i) => parseFloat(i.balance) || 0), 1);

  return (
    <div className="divide-y divide-[var(--border-primary)]">
      {safeItems.map((item) => {
        const bal = parseFloat(item.balance) || 0;
        const pct = (bal / maxBalance) * 100;
        return (
          <div key={item.entity_id} className="p-3 hover:bg-[var(--bg-secondary)]/30">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-medium text-sm truncate">{item.entity_name}</span>
              <span className={`font-bold tabular-nums text-sm whitespace-nowrap ${
                variant === 'receivable' ? 'text-[var(--success)]' : 'text-[var(--danger)]'
              }`}>
                {formatNumber(item.balance)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className={`h-full transition-all ${
                  variant === 'receivable' ? 'bg-[var(--success)]' : 'bg-[var(--danger)]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Alerts Bar
// ════════════════════════════════════════════════════════════════

function AlertsBar({ tenantId, alerts }: { tenantId: string; alerts: DashboardAlert[] | null | undefined }) {
  const safeAlerts = alerts ?? [];
  return (
    <Card>
      <CardContent className="p-0">
        <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center gap-2">
          <AlertCircle size={16} />
          <h3 className="font-semibold">هشدارها و اقدامات</h3>
          <Badge variant="default">{toFa(safeAlerts.length)}</Badge>
        </div>
        <div className="divide-y divide-[var(--border-primary)]">
          {safeAlerts.map((alert, i) => (
            <AlertRow key={i} tenantId={tenantId} alert={alert} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function AlertRow({ tenantId, alert }: { tenantId: string; alert: DashboardAlert }) {
  const meta = {
    info:    { Icon: Info,         color: 'text-[var(--info,#1e40af)]'   },
    warning: { Icon: AlertTriangle, color: 'text-[var(--warning,#a16207)]' },
    danger:  { Icon: AlertCircle,  color: 'text-[var(--danger)]'           },
  }[alert.severity] || { Icon: Info, color: 'text-[var(--text-tertiary)]' };

  const Icon = meta.Icon;
  const url = alert.action_url.startsWith('/')
    ? `/tenants/${tenantId}${alert.action_url}`
    : alert.action_url;

  return (
    <div className="p-3 flex items-center gap-3 hover:bg-[var(--bg-secondary)]/30">
      <Icon size={18} className={`shrink-0 ${meta.color}`} />
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm">{alert.title}</div>
        <div className="text-xs text-[var(--text-tertiary)]">{alert.description}</div>
      </div>
      <Link href={url}>
        <Button variant="ghost" size="sm">رسیدگی</Button>
      </Link>
    </div>
  );
}
