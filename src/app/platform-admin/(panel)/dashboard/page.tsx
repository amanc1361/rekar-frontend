import {
  Users, UserCheck, Building2, CreditCard, Wallet, MessageSquare,
  TrendingUp, CalendarPlus, Clock, AlertTriangle, FlaskConical, XCircle,
} from 'lucide-react';
import { getAdminDashboardAction } from '@/features/platform-admin/actions';
import { ModuleStatsCards } from '@/features/platform-admin/components/ModuleStatsCards';
import { Alert } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { RevenueTrendChart } from '@/features/platform-admin/components/RevenueTrendChart';

export const metadata = { title: 'پیشخوان پلتفرم' };

function formatMoney(irr: number): string {
  const toman = Math.round(irr / 10);
  return toFa(toman.toLocaleString('en-US'));
}

export default async function AdminDashboardPage() {
  const r = await getAdminDashboardAction();
  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }
  const s = r.data;

  // کارت‌های اصلی
  const cards = [
    { label: 'شرکت‌ها', value: toFa(s.total_tenants), icon: Building2, color: 'var(--color-brand-500)' },
    { label: 'شرکت‌های جدید این ماه', value: toFa(s.tenants_this_month), icon: CalendarPlus, color: 'var(--brand-primary)' },
    { label: 'کل کاربران', value: toFa(s.total_users), icon: Users, color: 'var(--brand-primary)' },
    { label: 'کاربران تأییدشده', value: toFa(s.verified_users), icon: UserCheck, color: 'var(--brand-success)' },
    { label: 'درآمد کل (تومان)', value: formatMoney(s.total_revenue), icon: Wallet, color: 'var(--brand-success)' },
    { label: 'درآمد این ماه (تومان)', value: formatMoney(s.revenue_this_month), icon: TrendingUp, color: 'var(--color-brand-500)' },
    { label: 'کاربران جدید این ماه', value: toFa(s.users_this_month), icon: Users, color: 'var(--brand-primary)' },
    { label: 'پیام‌های جدید', value: toFa(s.new_contact_messages), icon: MessageSquare, color: 'var(--brand-warning)' },
  ];

  // کارت‌های وضعیت اشتراک
  const subCards = [
    { label: 'اشتراک فعال', value: toFa(s.active_subscriptions), icon: CreditCard, color: 'var(--brand-success)' },
    { label: 'دوره آزمایشی', value: toFa(s.trial_subscriptions), icon: FlaskConical, color: 'var(--color-brand-500)' },
    { label: 'منقضی‌شده', value: toFa(s.expired_subscriptions), icon: XCircle, color: 'var(--brand-danger)' },
    { label: 'رو به انقضا (۷ روز)', value: toFa(s.expiring_soon), icon: Clock, color: 'var(--brand-warning)', highlight: s.expiring_soon > 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پیشخوان</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">نمای کلی وضعیت پلتفرم</p>
      </div>

      {/* آمار فروش ماژولی — MRR و پذیرش ماژول‌ها */}
      <ModuleStatsCards />

      {/* هشدار تمدید */}
      {s.expiring_soon > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--brand-warning)] bg-[color-mix(in_oklch,var(--brand-warning)_8%,transparent)] px-4 py-3">
          <AlertTriangle size={18} className="text-[var(--brand-warning)]" />
          <span className="text-sm text-[var(--text-primary)]">
            {toFa(s.expiring_soon)} اشتراک در ۷ روز آینده منقضی می‌شود — برای پیگیری تمدید به بخش اشتراک‌ها مراجعه کنید.
          </span>
        </div>
      )}

      {/* وضعیت اشتراک‌ها */}
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] mb-3">وضعیت اشتراک‌ها</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {subCards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-xl border bg-[var(--bg-elevated)] p-5"
                style={{ borderColor: c.highlight ? c.color : 'var(--border-primary)' }}
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `color-mix(in oklch, ${c.color} 12%, transparent)`, color: c.color }}
                >
                  <Icon size={20} />
                </span>
                <div className="mt-3">
                  <div className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{c.value}</div>
                  <div className="text-xs text-[var(--text-tertiary)] mt-1">{c.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* نمودار روند درآمد */}
      <RevenueTrendChart data={s.revenue_trend ?? []} />

      {/* آمار کلی */}
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-secondary)] mb-3">آمار کلی</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `color-mix(in oklch, ${c.color} 12%, transparent)`, color: c.color }}
                >
                  <Icon size={20} />
                </span>
                <div className="mt-3">
                  <div className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{c.value}</div>
                  <div className="text-xs text-[var(--text-tertiary)] mt-1">{c.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
