'use client';

import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Wallet, Landmark, Banknote } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { LineChart } from '@/app/(dashboard)/tenants/[tenantId]/accounting/dashboard/LineChart';
import { formatNumber, toFa } from '@/lib/utils';
import type { TreasuryDashboard } from '@/features/treasury/api';

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقد',
  transfer: 'انتقال',
  card: 'کارت',
  pos: 'POS',
  online: 'آنلاین',
  cheque: 'چک',
  other: 'سایر',
};

const MONTH_NAMES = ['', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

// تبدیل ماه میلادی به نام تقریبی فصل/ماه برای محور — چون داده‌ی jalali ماه را نداریم،
// از شماره ماه میلادی به‌صورت کوتاه استفاده می‌کنیم
function gregorianMonthLabel(year: number, month: number): string {
  return `${toFa(month)}/${toFa(String(year).slice(2))}`;
}

export function TreasuryDashboard({ data }: { data: TreasuryDashboard }) {
  const totalCash = Number(data.total_cash);
  const totalBank = Number(data.total_bank);
  const totalLiquidity = Number(data.total_liquidity);

  const totalInflow = useMemo(
    () => data.monthly_cash_flow.reduce((s, p) => s + Number(p.inflow), 0),
    [data.monthly_cash_flow],
  );
  const totalOutflow = useMemo(
    () => data.monthly_cash_flow.reduce((s, p) => s + Number(p.outflow), 0),
    [data.monthly_cash_flow],
  );

  const chartLabels = data.monthly_cash_flow.map((p) => gregorianMonthLabel(p.year, p.month));
  const chartSeries = [
    {
      label: 'دریافت',
      color: 'var(--color-success-500, #22c55e)',
      values: data.monthly_cash_flow.map((p) => Number(p.inflow)),
    },
    {
      label: 'پرداخت',
      color: 'var(--color-danger-500, #ef4444)',
      values: data.monthly_cash_flow.map((p) => Number(p.outflow)),
    },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Banknote size={18} />}
          label="کل نقدینگی"
          value={totalLiquidity}
          accent="var(--color-brand-500)"
          highlight
        />
        <SummaryCard icon={<Wallet size={18} />} label="موجودی صندوق" value={totalCash} accent="var(--text-secondary)" />
        <SummaryCard icon={<Landmark size={18} />} label="موجودی بانک" value={totalBank} accent="var(--text-secondary)" />
        <SummaryCard
          icon={totalInflow >= totalOutflow ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          label="خالص جریان (دوره)"
          value={totalInflow - totalOutflow}
          accent={totalInflow >= totalOutflow ? 'var(--success)' : 'var(--danger)'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* نمودار جریان نقدی */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">جریان نقدی ماهانه</h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--color-success-500, #22c55e)' }} />دریافت</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--color-danger-500, #ef4444)' }} />پرداخت</span>
              </div>
            </div>
            {data.monthly_cash_flow.length > 0 ? (
              <LineChart labels={chartLabels} series={chartSeries} height={220} formatY={(n) => formatNumber(n)} />
            ) : (
              <div className="h-[220px] flex items-center justify-center text-sm text-[var(--text-tertiary)]">
                هنوز تراکنشی ثبت نشده است
              </div>
            )}
          </CardContent>
        </Card>

        {/* موجودی هر صندوق/بانک */}
        <Card>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">موجودی حساب‌ها</h3>
            <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
              {[...data.cash_boxes, ...data.bank_accounts].length === 0 && (
                <p className="text-sm text-[var(--text-tertiary)]">صندوق یا بانکی تعریف نشده است</p>
              )}
              {data.cash_boxes.map((cb) => (
                <BalanceRow key={cb.id} icon={<Wallet size={14} />} name={cb.name} balance={Number(cb.balance)} />
              ))}
              {data.bank_accounts.map((b) => (
                <BalanceRow key={b.id} icon={<Landmark size={14} />} name={b.name} balance={Number(b.balance)} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* تفکیک روش دریافت/پرداخت */}
      {(data.inflow_by_method.length > 0 || data.outflow_by_method.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <MethodCard title="دریافت‌ها به‌تفکیک روش" points={data.inflow_by_method} color="var(--success)" />
          <MethodCard title="پرداخت‌ها به‌تفکیک روش" points={data.outflow_by_method} color="var(--danger)" />
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value, accent, highlight }: {
  icon: React.ReactNode; label: string; value: number; accent: string; highlight?: boolean;
}) {
  return (
    <Card className={highlight ? 'border-[var(--color-brand-300)]' : ''}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2 text-[var(--text-tertiary)]" style={{ color: accent }}>
          {icon}
          <span className="text-xs">{label}</span>
        </div>
        <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
          {formatNumber(value)} <span className="text-xs font-normal text-[var(--text-tertiary)]">ریال</span>
        </div>
      </CardContent>
    </Card>
  );
}

function BalanceRow({ icon, name, balance }: { icon: React.ReactNode; name: string; balance: number }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--border-primary)] last:border-0">
      <span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <span className="text-[var(--text-tertiary)]">{icon}</span>
        {name}
      </span>
      <span className="text-sm font-medium tabular-nums text-[var(--text-primary)]">{formatNumber(balance)}</span>
    </div>
  );
}

function MethodCard({ title, points, color }: {
  title: string; points: { method: string; amount: string; count: number }[]; color: string;
}) {
  const total = points.reduce((s, p) => s + Number(p.amount), 0) || 1;
  return (
    <Card>
      <CardContent className="p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">{title}</h3>
        <div className="space-y-2.5">
          {points.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">موردی ثبت نشده</p>}
          {points.map((p) => {
            const pct = (Number(p.amount) / total) * 100;
            return (
              <div key={p.method}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">{METHOD_LABELS[p.method] ?? p.method} ({toFa(p.count)})</span>
                  <span className="tabular-nums text-[var(--text-primary)]">{formatNumber(Number(p.amount))}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
