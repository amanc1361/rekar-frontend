import { AlertTriangle, Boxes, TrendingUp, Users } from 'lucide-react';
import Link from 'next/link';
import { moduleStatsAction } from '@/features/platform-admin/actions';

const fa = (v: number | string) => Number(v || 0).toLocaleString('fa-IR');
/** ریال ذخیره‌شده → تومان برای نمایش */
const toman = (rial: number | string) => Math.floor(Number(rial || 0) / 10).toLocaleString('fa-IR');

/**
 * ModuleStatsCards — تصویر فروش بر اساس ماژول.
 *
 * MRR مهم‌ترین عدد یک کسب‌وکار اشتراکی است: درآمد قطعی ماه آینده.
 * کنارش سه عدد که تصمیم‌ساز هستند — چند مشتری پولی، چند در آزمایش
 * (یعنی فرصت فروش)، و چند نفر نزدیک انقضا (یعنی خطر ریزش).
 */
export async function ModuleStatsCards() {
  const r = await moduleStatsAction();
  if (r.status === 'error') return null;
  const d = r.data;

  const cards = [
    {
      label: 'درآمد ماهانه‌ی تکرارشونده',
      value: toman(d.mrr),
      unit: 'تومان',
      icon: TrendingUp,
      tone: 'var(--success)',
      hint: 'اشتراک‌های دوره‌ای فعال — دائمی‌ها شمرده نمی‌شوند',
    },
    {
      label: 'شرکت‌های پولی',
      value: fa(d.paying_tenants),
      icon: Users,
      tone: 'var(--color-brand-600)',
    },
    {
      label: 'در دوره‌ی آزمایشی',
      value: fa(d.trial_tenants),
      icon: Boxes,
      tone: 'var(--warning)',
      hint: 'فرصت تبدیل به مشتری',
    },
    {
      label: 'نزدیک انقضا',
      value: fa(d.expiring_soon),
      icon: AlertTriangle,
      tone: d.expiring_soon > 0 ? 'var(--danger)' : 'var(--text-tertiary)',
      hint: 'تا ۱۴ روز آینده',
      href: '/platform-admin/unpaid-renewals',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const body = (
            <div className="h-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center gap-2">
                <Icon size={15} style={{ color: c.tone }} />
                <span className="text-xs text-[var(--text-tertiary)]">{c.label}</span>
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums" style={{ color: c.tone }}>
                {c.value}
                {c.unit && <span className="ms-1 text-xs font-normal text-[var(--text-tertiary)]">{c.unit}</span>}
              </div>
              {c.hint && <p className="mt-1 text-[10px] text-[var(--text-tertiary)]">{c.hint}</p>}
            </div>
          );
          return c.href ? (
            <Link key={c.label} href={c.href}>{body}</Link>
          ) : (
            <div key={c.label}>{body}</div>
          );
        })}
      </div>

      {d.top_modules.length > 0 && (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
            ماژول‌های پرفروش
          </h3>
          <div className="space-y-2">
            {d.top_modules.map((m) => {
              const max = d.top_modules[0]?.tenant_count || 1;
              const pct = Math.round((m.tenant_count / max) * 100);
              return (
                <div key={m.code} className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 truncate text-[var(--text-secondary)]">{m.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand-600)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-end tabular-nums text-[var(--text-tertiary)]">
                    {fa(m.tenant_count)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
