import Link from 'next/link';
import { ClipboardList, Loader2, CheckCircle2, XCircle, Package, Wallet, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { manufacturingDashboardAction } from '@/features/manufacturing/actions';
import { formatNumber, toFa } from '@/lib/utils';

type Props = { tenantId: string };

function toToman(irr: string): string {
  const n = Math.round(Number(irr) / 10);
  return toFa(n.toLocaleString('en-US'));
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'پیش‌نویس',
  in_progress: 'در حال انجام',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
};

export async function ProductionDashboardSummary({ tenantId }: Props) {
  const r = await manufacturingDashboardAction(tenantId);
  if (r.status === 'error') return null;
  const d = r.data;

  const statusCards = [
    { label: 'پیش‌نویس', value: d.draft_orders, icon: ClipboardList, color: 'var(--text-tertiary)' },
    { label: 'تأییدشده', value: d.approved_orders, icon: ClipboardList, color: 'var(--accent)' },
    { label: 'آزادشده', value: d.released_orders, icon: Loader2, color: 'var(--accent)' },
    { label: 'متوقف', value: d.on_hold_orders, icon: XCircle, color: 'var(--danger)' },
    { label: 'بسته‌شده', value: d.closed_orders, icon: CheckCircle2, color: 'var(--success)' },
    { label: 'در حال انجام', value: d.in_progress_orders, icon: Loader2, color: 'var(--accent)' },
    { label: 'تکمیل‌شده', value: d.completed_orders, icon: CheckCircle2, color: 'var(--success)' },
    { label: 'لغوشده', value: d.cancelled_orders, icon: XCircle, color: 'var(--danger)' },
  ];

  const statCards = [
    { label: 'تکمیل این ماه', value: toFa(d.completed_this_month), icon: CheckCircle2, color: 'var(--success)' },
    { label: 'تولید این ماه', value: formatNumber(d.produced_this_month), icon: Package, color: 'var(--accent)' },
    ...(d.cost_this_month !== undefined ? [{ label: 'هزینه این ماه (تومان)', value: toToman(d.cost_this_month), icon: Wallet, color: 'var(--accent)' }] : []),
    { label: 'فرمول‌های ساخت', value: toFa(d.total_boms), icon: TrendingUp, color: 'var(--accent)' },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* وضعیت سفارش‌ها */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statusCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg"
                style={{ backgroundColor: `color-mix(in oklch, ${c.color} 12%, transparent)`, color: c.color }}
              >
                <Icon size={18} />
              </span>
              <div className="mt-2.5">
                <div className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">{toFa(c.value)}</div>
                <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* آمار این ماه + کلی */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg"
                style={{ backgroundColor: `color-mix(in oklch, ${c.color} 12%, transparent)`, color: c.color }}
              >
                <Icon size={18} />
              </span>
              <div className="mt-2.5">
                <div className="text-xl font-bold text-[var(--text-primary)] tabular-nums">{c.value}</div>
                <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* سفارش‌های در حال انجام */}
      {d.active_orders && d.active_orders.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-[var(--border-primary)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                سفارش‌های در حال انجام ({toFa(d.active_orders.length)})
              </h3>
            </div>
            <ul className="divide-y divide-[var(--border-primary)]">
              {d.active_orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/tenants/${tenantId}/manufacturing/orders/${o.id}`}
                    className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-[var(--bg-tertiary)] transition-colors"
                  >
                    <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{o.order_no}</span>
                    <span className="flex-1 min-w-0 truncate text-sm text-[var(--text-primary)]">{o.product_name}</span>
                    <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {formatNumber(o.produced_quantity)} / {formatNumber(o.planned_quantity)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
