import {
  Users, UserCheck, Building2, CreditCard, Wallet, MessageSquare, TrendingUp, CalendarPlus,
} from 'lucide-react';
import { getAdminDashboardAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { toFa } from '@/lib/utils';

export const metadata = { title: 'داشبورد پلتفرم' };

function formatMoney(irr: number): string {
  // نمایش به تومان
  const toman = Math.round(irr / 10);
  return toFa(toman.toLocaleString('en-US'));
}

export default async function AdminDashboardPage() {
  const r = await getAdminDashboardAction();
  if (r.status === 'error') {
    return <Alert variant="danger">{r.message}</Alert>;
  }
  const s = r.data;

  const cards = [
    { label: 'کل کاربران', value: toFa(s.total_users), icon: Users, color: 'var(--brand-primary)' },
    { label: 'کاربران تأییدشده', value: toFa(s.verified_users), icon: UserCheck, color: 'var(--brand-success)' },
    { label: 'شرکت‌ها', value: toFa(s.total_tenants), icon: Building2, color: 'var(--color-brand-500)' },
    { label: 'اشتراک‌های فعال', value: toFa(s.active_subscriptions), icon: CreditCard, color: 'var(--brand-primary)' },
    { label: 'درآمد کل (تومان)', value: formatMoney(s.total_revenue), icon: Wallet, color: 'var(--brand-success)' },
    { label: 'درآمد این ماه (تومان)', value: formatMoney(s.revenue_this_month), icon: TrendingUp, color: 'var(--color-brand-500)' },
    { label: 'کاربران جدید این ماه', value: toFa(s.users_this_month), icon: CalendarPlus, color: 'var(--brand-primary)' },
    { label: 'پیام‌های جدید', value: toFa(s.new_contact_messages), icon: MessageSquare, color: 'var(--brand-warning)' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">داشبورد</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">نمای کلی وضعیت پلتفرم</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5"
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `color-mix(in oklch, ${c.color} 12%, transparent)`, color: c.color }}
                >
                  <Icon size={20} />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{c.value}</div>
                <div className="text-xs text-[var(--text-tertiary)] mt-1">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
