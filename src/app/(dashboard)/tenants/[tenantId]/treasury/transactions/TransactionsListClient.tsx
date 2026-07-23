'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Printer, TrendingUp, TrendingDown, Scale } from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  DataTable,
  EmptyState,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { treasuryMethodLabel, treasuryDirectionLabel, treasuryAccountTypeLabel } from '@/features/treasury/helpers';
import type { TreasuryTransaction } from '@/types/api';

type Filter = 'all' | 'in' | 'out';

export function TransactionsListClient({ tenantId, txs }: { tenantId: string; txs: TreasuryTransaction[] }) {
  const [filter, setFilter] = useState<Filter>('all');

  // خلاصه فقط روی تراکنش‌های غیرابطالی
  const { totalIn, totalOut } = useMemo(() => {
    let inSum = 0, outSum = 0;
    for (const t of txs) {
      if (t.is_voided) continue;
      const amt = Number(t.amount);
      if (t.direction === 'in') inSum += amt; else outSum += amt;
    }
    return { totalIn: inSum, totalOut: outSum };
  }, [txs]);

  const net = totalIn - totalOut;

  const filtered = useMemo(() => {
    if (filter === 'all') return txs;
    return txs.filter((t) => t.direction === filter);
  }, [txs, filter]);

  const columns: DataTableColumn<TreasuryTransaction>[] = [
    {
      key: 'number',
      header: 'شماره',
      render: (transaction) => (
        <span className="font-mono text-xs">#{toFa(transaction.transaction_number)}</span>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      render: (transaction) => (
        <span className="text-xs">{transaction.transaction_date}</span>
      ),
    },
    {
      key: 'direction',
      header: 'نوع',
      render: (transaction) => (
        <Badge variant={transaction.direction === 'in' ? 'success' : 'danger'} size="sm">
          {treasuryDirectionLabel(transaction.direction)}
        </Badge>
      ),
    },
    {
      key: 'account',
      header: 'حساب',
      render: (transaction) => (
        <span className="text-xs">{treasuryAccountTypeLabel(transaction.account_type)}</span>
      ),
    },
    {
      key: 'counterparty',
      header: 'طرف‌حساب',
      className: 'max-w-[160px]',
      render: (transaction) => (
        <span className="block truncate text-xs text-[var(--text-secondary)]">
          {transaction.counterparty_name || '—'}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'روش',
      render: (transaction) => (
        <span className="text-xs">{treasuryMethodLabel(transaction.method)}</span>
      ),
    },
    {
      key: 'amount',
      header: 'مبلغ',
      numeric: true,
      render: (transaction) => (
        <span
          className={
            transaction.direction === 'in'
              ? 'text-[var(--success)]'
              : 'text-[var(--danger)]'
          }
        >
          {formatNumber(transaction.amount)}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'شرح',
      className: 'max-w-xs',
      render: (transaction) => (
        <span className="block truncate text-xs text-[var(--text-secondary)]">
          {transaction.description || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      align: 'center',
      render: (transaction) =>
        transaction.is_voided ? (
          <Badge variant="danger" size="sm">ابطال</Badge>
        ) : transaction.is_reconciled ? (
          <Badge variant="success" size="sm">تطبیق‌شده</Badge>
        ) : (
          <Badge variant="default" size="sm">ثبت‌شده</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* خلاصه */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard icon={<TrendingUp size={18} />} label="جمع دریافت‌ها" value={totalIn} accent="var(--success)" />
        <SummaryCard icon={<TrendingDown size={18} />} label="جمع پرداخت‌ها" value={totalOut} accent="var(--danger)" />
        <SummaryCard
          icon={<Scale size={18} />}
          label="خالص (دریافت − پرداخت)"
          value={net}
          accent={net >= 0 ? 'var(--success)' : 'var(--danger)'}
        />
      </div>

      <TableToolbar
        filters={
          <div className="flex items-center gap-1.5">
            <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
              همه ({toFa(txs.length)})
            </FilterButton>
            <FilterButton
              active={filter === 'in'}
              onClick={() => setFilter('in')}
              color="var(--success)"
            >
              فقط دریافت
            </FilterButton>
            <FilterButton
              active={filter === 'out'}
              onClick={() => setFilter('out')}
              color="var(--danger)"
            >
              فقط پرداخت
            </FilterButton>
          </div>
        }
        resultCount={`${toFa(filtered.length)} تراکنش`}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(transaction) => transaction.id}
        minWidth={1100}
        caption="فهرست تراکنش‌های خزانه‌داری"
        rowActionsLabel="چاپ رسید"
        rowActions={(transaction) => (
          <Link
            href={`/tenants/${tenantId}/treasury/transactions/${transaction.id}/print`}
            target="_blank"
            className="inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            title="چاپ رسید"
          >
            <Printer size={14} />
          </Link>
        )}
        empty={
          <EmptyState
            title={
              filter === 'in'
                ? 'دریافتی ثبت نشده'
                : filter === 'out'
                  ? 'پرداختی ثبت نشده'
                  : 'تراکنشی نیست'
            }
          />
        }
      />
    </div>
  );
}

function SummaryCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-1.5 text-xs" style={{ color: accent }}>
          {icon}
          <span>{label}</span>
        </div>
        <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
          {formatNumber(value)} <span className="text-xs font-normal text-[var(--text-tertiary)]">ریال</span>
        </div>
      </CardContent>
    </Card>
  );
}

function FilterButton({ active, onClick, color, children }: {
  active: boolean; onClick: () => void; color?: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-3 h-8 rounded-md border text-xs font-medium transition-all',
        active
          ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold text-[var(--text-primary)]'
          : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)]',
      )}
      style={active && color ? { color } : undefined}
    >
      {children}
    </button>
  );
}
