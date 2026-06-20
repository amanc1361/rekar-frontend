'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Printer, TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { Card, CardContent, Badge } from '@/components/ui';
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

      {/* فیلتر */}
      <div className="flex items-center gap-1.5">
        <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
          همه ({toFa(txs.length)})
        </FilterButton>
        <FilterButton active={filter === 'in'} onClick={() => setFilter('in')} color="var(--success)">
          فقط دریافت
        </FilterButton>
        <FilterButton active={filter === 'out'} onClick={() => setFilter('out')} color="var(--danger)">
          فقط پرداخت
        </FilterButton>
      </div>

      {/* جدول */}
      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--text-tertiary)]">
              {filter === 'in' ? 'دریافتی ثبت نشده' : filter === 'out' ? 'پرداختی ثبت نشده' : 'تراکنشی نیست'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">نوع</th>
                    <th className="px-3 py-2 text-start">حساب</th>
                    <th className="px-3 py-2 text-start">طرف‌حساب</th>
                    <th className="px-3 py-2 text-start">روش</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-start">شرح</th>
                    <th className="px-3 py-2 text-center">وضعیت</th>
                    <th className="px-3 py-2 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs">#{toFa(t.transaction_number)}</td>
                      <td className="px-3 py-2 text-xs">{t.transaction_date}</td>
                      <td className="px-3 py-2">
                        <Badge variant={t.direction === 'in' ? 'success' : 'danger'} size="sm">
                          {treasuryDirectionLabel(t.direction)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs">{treasuryAccountTypeLabel(t.account_type)}</td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)] max-w-[160px] truncate">{t.counterparty_name || '—'}</td>
                      <td className="px-3 py-2 text-xs">{treasuryMethodLabel(t.method)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        <span className={t.direction === 'in' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>
                          {formatNumber(t.amount)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)] max-w-xs truncate">{t.description || '—'}</td>
                      <td className="px-3 py-2 text-center">
                        {t.is_voided ? (
                          <Badge variant="danger" size="sm">ابطال</Badge>
                        ) : t.is_reconciled ? (
                          <Badge variant="success" size="sm">تطبیق‌شده</Badge>
                        ) : (
                          <Badge variant="default" size="sm">ثبت‌شده</Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Link
                          href={`/tenants/${tenantId}/treasury/transactions/${t.id}/print`}
                          target="_blank"
                          className="inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                          title="چاپ رسید"
                        >
                          <Printer size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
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
