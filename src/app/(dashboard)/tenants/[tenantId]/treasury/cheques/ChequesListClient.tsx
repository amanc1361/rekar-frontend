'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileSignature, Plus, Calendar, Settings, Search, AlertCircle, ArrowDownLeft, ArrowUpRight, Banknote, Eye } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  Cheque, ChequeStats, ChequeDirection, ChequeStatus, ChequeUrgency,
} from '@/features/accounting/api';

type Filters = {
  direction?: ChequeDirection;
  status?: ChequeStatus;
  search?: string;
};

type Props = {
  tenantId: string;
  initialCheques: Cheque[];
  stats: ChequeStats | null;
  initialFilters: Filters;
};

export function ChequesListClient({
  tenantId, initialCheques, stats, initialFilters,
}: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(initialFilters.search || '');

  const applyFilter = (next: Partial<Filters>) => {
    const params = new URLSearchParams();
    const merged = { ...initialFilters, ...next, search };
    if (merged.direction) params.set('direction', merged.direction);
    if (merged.status) params.set('status', merged.status);
    if (merged.search) params.set('search', merged.search);
    router.push(`/tenants/${tenantId}/treasury/cheques?${params.toString()}`);
  };

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            مدیریت چک
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            ثبت، پیگیری و عملیات چک‌های دریافتی و پرداختی
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="cheques-list" />
          <Link href={`/tenants/${tenantId}/treasury/cheques/calendar`}>
            <Button variant="ghost" iconStart={<Calendar size={14} />}>تقویم سررسید</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/cheques/settings`}>
            <Button variant="ghost" iconStart={<Settings size={14} />}>تنظیمات</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/cheques/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>چک جدید</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      {stats && <ChequeStatsBar stats={stats} />}

      {/* Filters */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Direction tabs */}
            <div className="flex items-center bg-[var(--bg-secondary)] rounded-md p-0.5">
              <FilterTab
                active={!initialFilters.direction}
                onClick={() => applyFilter({ direction: undefined })}
              >
                همه
              </FilterTab>
              <FilterTab
                active={initialFilters.direction === 'received'}
                onClick={() => applyFilter({ direction: 'received' })}
              >
                <ArrowDownLeft size={12} className="ms-1" />
                دریافتی
              </FilterTab>
              <FilterTab
                active={initialFilters.direction === 'issued'}
                onClick={() => applyFilter({ direction: 'issued' })}
              >
                <ArrowUpRight size={12} className="ms-1" />
                پرداختی
              </FilterTab>
            </div>

            {/* Status select */}
            <select
              value={initialFilters.status || ''}
              onChange={(e) => applyFilter({ status: (e.target.value || undefined) as any })}
              className="h-9 px-3 pr-7 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="in_hand">در دست</option>
              <option value="deposited">نزد بانک</option>
              <option value="issued">صادر شده</option>
              <option value="cleared">وصول/پرداخت شده</option>
              <option value="bounced">برگشتی</option>
              <option value="endorsed">ظهرنویسی شده</option>
              <option value="cancelled">ابطال شده</option>
            </select>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <input
                type="text" value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilter({})}
                onBlur={() => applyFilter({})}
                placeholder="شماره چک یا نام طرف معامله..."
                className="w-full h-9 pr-9 pl-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* List */}
      {initialCheques.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileSignature size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">چکی یافت نشد</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              با این فیلترها چکی وجود ندارد یا هنوز چکی ثبت نشده است
            </p>
            <Link href={`/tenants/${tenantId}/treasury/cheques/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>ثبت اولین چک</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ChequesTable tenantId={tenantId} cheques={initialCheques} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Stats Bar ───────────────────────────────────────────────

function ChequeStatsBar({ stats }: { stats: ChequeStats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <StatCard
        label="در دست (دریافتی)"
        count={stats.received_in_hand}
        amount={stats.received_in_hand_amount}
        icon={<ArrowDownLeft size={16} />}
        color="info"
      />
      <StatCard
        label="نزد بانک"
        count={stats.received_deposited}
        amount={stats.received_deposited_amount}
        icon={<Banknote size={16} />}
        color="default"
      />
      <StatCard
        label="پرداختی فعال"
        count={stats.issued_active}
        amount={stats.issued_active_amount}
        icon={<ArrowUpRight size={16} />}
        color="warning"
      />
      <StatCard
        label="معوق (سررسید گذشته)"
        count={stats.overdue_received + stats.overdue_issued}
        amount={stats.overdue_amount}
        icon={<AlertCircle size={16} />}
        color="danger"
      />
    </div>
  );
}

function StatCard({
  label, count, amount, icon, color,
}: {
  label: string; count: number; amount: string;
  icon: React.ReactNode;
  color: 'info' | 'default' | 'warning' | 'danger';
}) {
  const colors = {
    info:    'bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]',
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    warning: 'bg-[var(--danger-bg,#fef3c7)] text-[var(--warning,#a16207)]',
    danger:  'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]',
  };
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-1">
          <div className={`p-1.5 rounded-md ${colors[color]}`}>{icon}</div>
          <span className="text-2xl font-bold tabular-nums">{toFa(count)}</span>
        </div>
        <div className="text-xs text-[var(--text-tertiary)] mb-0.5">{label}</div>
        <div className="text-xs font-semibold tabular-nums">{formatNumber(amount)}</div>
      </CardContent>
    </Card>
  );
}

function FilterTab({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`px-3 py-1 rounded text-xs flex items-center gap-1 transition-colors ${
        active
          ? 'bg-[var(--bg-primary)] shadow-sm font-semibold'
          : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
      }`}
    >
      {children}
    </button>
  );
}

// ── Cheques Table ───────────────────────────────────────────

function ChequesTable({ tenantId, cheques }: { tenantId: string; cheques: Cheque[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
          <tr>
            <th className="px-3 py-2 text-center w-10"></th>
            <th className="px-3 py-2 text-start">شماره / بانک</th>
            <th className="px-3 py-2 text-start">طرف معامله</th>
            <th className="px-3 py-2 text-end">مبلغ</th>
            <th className="px-3 py-2 text-center w-32">سررسید</th>
            <th className="px-3 py-2 text-center w-28">وضعیت</th>
            <th className="px-3 py-2 text-end w-20"></th>
          </tr>
        </thead>
        <tbody>
          {cheques.map((c) => (
            <ChequeRow key={c.id} tenantId={tenantId} cheque={c} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChequeRow({ tenantId, cheque }: { tenantId: string; cheque: Cheque }) {
  const isReceived = cheque.direction === 'received';
  const urgencyClass = getUrgencyClass(cheque.urgency);

  return (
    <tr className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
      <td className="px-3 py-2.5 text-center">
        <div className={`w-8 h-8 mx-auto flex items-center justify-center rounded-full ${
          isReceived
            ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
            : 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
        }`} title={isReceived ? 'دریافتی' : 'پرداختی'}>
          {isReceived ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="font-mono tabular-nums font-semibold text-sm">
          {toFa(cheque.cheque_number)}
        </div>
        <div className="text-xs text-[var(--text-tertiary)]">{cheque.bank_name}</div>
      </td>
      <td className="px-3 py-2.5">
        <div className="text-sm font-medium">{cheque.counterparty_name}</div>
        {cheque.payer_name && (
          <div className="text-xs text-[var(--text-tertiary)]">صاحب حساب: {cheque.payer_name}</div>
        )}
      </td>
      <td className="px-3 py-2.5 text-end">
        <div className="font-bold tabular-nums">{formatNumber(cheque.amount)}</div>
        {cheque.currency_code !== 'IRR' && (
          <div className="text-xs text-[var(--text-tertiary)]">{cheque.currency_code}</div>
        )}
      </td>
      <td className="px-3 py-2.5 text-center">
        <div className={`text-xs tabular-nums ${urgencyClass}`} dir="ltr">
          {formatIsoJalali(cheque.due_date)}
        </div>
        <div className={`text-xs mt-0.5 ${urgencyClass}`}>
          {formatUrgency(cheque.urgency, cheque.days_until_due)}
        </div>
      </td>
      <td className="px-3 py-2.5 text-center">
        <StatusBadge status={cheque.status} />
      </td>
      <td className="px-3 py-2.5 text-end">
        <Link href={`/tenants/${tenantId}/treasury/cheques/${cheque.id}`}>
          <Button variant="ghost" size="sm" iconStart={<Eye size={11} />}>
            مشاهده
          </Button>
        </Link>
      </td>
    </tr>
  );
}

// ── Urgency helper ──────────────────────────────────────────

function getUrgencyClass(urgency: ChequeUrgency): string {
  switch (urgency) {
    case 'overdue': return 'text-[var(--danger)]';
    case 'urgent':  return 'text-[var(--warning)] font-semibold';
    case 'soon':    return 'text-[var(--warning)]';
    case 'upcoming': return 'text-[var(--text-secondary)]';
    default:        return 'text-[var(--text-tertiary)]';
  }
}

function formatUrgency(urgency: ChequeUrgency, days: number): string {
  if (urgency === 'overdue') {
    return `${toFa(Math.abs(days))} روز معوق`;
  }
  if (days === 0) return 'امروز';
  if (days === 1) return 'فردا';
  if (days <= 7) return `${toFa(days)} روز مانده`;
  if (days <= 30) return `${toFa(days)} روز`;
  return `${toFa(days)} روز`;
}

// ── Status badge ───────────────────────────────────────────

export function StatusBadge({ status }: { status: ChequeStatus }) {
  const meta: Record<ChequeStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
    in_hand:           { label: 'در دست',        variant: 'warning' },
    deposited:         { label: 'نزد بانک',      variant: 'default' },
    issued:            { label: 'صادر شده',      variant: 'warning' },
    cleared:           { label: 'وصول شده',      variant: 'success' },
    bounced:           { label: 'برگشتی',        variant: 'danger'  },
    endorsed:          { label: 'ظهرنویسی',     variant: 'default' },
    returned_to_payer: { label: 'عودت',          variant: 'default' },
    cancelled:         { label: 'ابطال',          variant: 'danger'  },
  };
  const m = meta[status] || { label: status, variant: 'default' as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
