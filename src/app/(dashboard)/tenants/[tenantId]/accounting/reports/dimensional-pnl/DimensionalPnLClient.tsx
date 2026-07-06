'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition } from 'react';
import {
  TrendingUp, TrendingDown, BarChart3, Calendar, Search,
  ChevronDown, ChevronRight,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { dimensionalPnLAction } from '@/features/accounting/actions';
import type { FiscalYearAccounting, DimensionType } from '@/types/api';
import type { DimensionPnLReport, DimensionPnLLine } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  dimensionTypes: DimensionType[];
};

export function DimensionalPnLClient({ tenantId, fiscalYears, dimensionTypes }: Props) {
  const defaultFy = fiscalYears.find((y) => y.status === 'open') || fiscalYears[0];
  const defaultDim = dimensionTypes.find((d) => d.code === 'project') || dimensionTypes[0];

  const [fyId, setFyId] = useState(defaultFy?.id || '');
  const [dimTypeId, setDimTypeId] = useState(defaultDim?.id || '');
  const [fromDate, setFromDate] = useState(defaultFy?.start_date || '');
  const [toDate, setToDate] = useState(defaultFy?.end_date || '');
  const [report, setReport] = useState<DimensionPnLReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [expandedSubs, setExpandedSubs] = useState<Set<string>>(new Set());

  const handleRun = () => {
    if (!fyId || !dimTypeId || !fromDate || !toDate) {
      setError('لطفاً همه فیلدها را پر کنید');
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await dimensionalPnLAction(tenantId, fyId, dimTypeId, fromDate, toDate);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setReport(r.data);
    });
  };

  const toggleExpand = (subId: string) => {
    setExpandedSubs((cur) => {
      const next = new Set(cur);
      if (next.has(subId)) next.delete(subId); else next.add(subId);
      return next;
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="dimensional-pnl" />
      </div>
      <PrintHeader title="سود و زیان به‌تفکیک" />
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          سود و زیان به‌تفکیک
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          گزارش مالی به‌تفکیک پروژه‌ها یا مراکز هزینه
        </p>
      </div>

      {/* فیلترها */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
              <select
                value={fyId}
                onChange={(e) => {
                  setFyId(e.target.value);
                  const fy = fiscalYears.find((y) => y.id === e.target.value);
                  if (fy) {
                    setFromDate(fy.start_date);
                    setToDate(fy.end_date);
                  }
                }}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {fiscalYears.map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">بُعد</label>
              <select
                value={dimTypeId}
                onChange={(e) => setDimTypeId(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {dimensionTypes.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">از تاریخ</label>
              <JalaliDateInput value={fromDate} onChange={(value) => setFromDate(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تا تاریخ</label>
              <JalaliDateInput value={toDate} onChange={(value) => setToDate(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="primary"
                onClick={handleRun}
                loading={pending}
                iconStart={<Search size={14} />}
                className="w-full"
              >
                نمایش گزارش
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* خلاصه */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SummaryCard
            label="کل درآمد"
            value={formatNumber(report.grand_revenue)}
            icon={<TrendingUp size={18} />}
            color="success"
          />
          <SummaryCard
            label="کل هزینه"
            value={formatNumber(report.grand_expense)}
            icon={<TrendingDown size={18} />}
            color="danger"
          />
          <SummaryCard
            label={parseFloat(report.grand_net_income) >= 0 ? 'سود خالص' : 'زیان خالص'}
            value={formatNumber(report.grand_net_income)}
            icon={<BarChart3 size={18} />}
            color={parseFloat(report.grand_net_income) >= 0 ? 'success' : 'danger'}
          />
          <SummaryCard
            label="تعداد ابعاد"
            value={toFa(report.lines.length)}
            icon={<Calendar size={18} />}
            color="default"
          />
        </div>
      )}

      {/* جدول */}
      {report && (
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-[var(--border-primary)] flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-semibold text-[var(--text-primary)]">
                جزئیات به‌تفکیک {report.dimension_type_name}
              </h3>
              <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
                {formatIsoJalali(report.from_date)} → {formatIsoJalali(report.to_date)}
              </span>
            </div>

            {report.lines.length === 0 ? (
              <div className="p-12 text-center">
                <BarChart3 size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
                <h3 className="font-semibold text-[var(--text-primary)] mb-1">داده‌ای یافت نشد</h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  در این بازه، هیچ سند با {report.dimension_type_name} تخصیص داده‌شده ثبت نشده است
                </p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-4 py-2 text-start w-8"></th>
                    <th className="px-4 py-2 text-start">{report.dimension_type_name}</th>
                    <th className="px-4 py-2 text-end w-36">درآمد</th>
                    <th className="px-4 py-2 text-end w-36">هزینه</th>
                    <th className="px-4 py-2 text-end w-36">سود/زیان</th>
                    <th className="px-4 py-2 text-end w-20">حاشیه</th>
                  </tr>
                </thead>
                <tbody>
                  {report.lines.map((line) => {
                    const isExpanded = expandedSubs.has(line.sub_id);
                    const revenue = parseFloat(line.total_revenue) || 0;
                    const expense = parseFloat(line.total_expense) || 0;
                    const net = parseFloat(line.net_income) || 0;
                    const margin = revenue > 0 ? ((net / revenue) * 100).toFixed(1) : '—';
                    const isProfitable = net >= 0;

                    return (
                      <>
                        <tr key={line.sub_id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => toggleExpand(line.sub_id)}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--interactive-hover)]"
                            >
                              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums ml-2">
                              {line.sub_code}
                            </span>
                            <span className="font-medium">{line.sub_name}</span>
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-[var(--success)]">
                            {formatNumber(line.total_revenue)}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-[var(--danger)]">
                            {formatNumber(line.total_expense)}
                          </td>
                          <td className={`px-4 py-2.5 text-end tabular-nums font-semibold ${isProfitable ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                            {formatNumber(line.net_income)}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-xs">
                            {margin !== '—' ? `${toFa(margin)}%` : '—'}
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[var(--bg-secondary)]/30">
                            <td colSpan={6} className="px-4 py-3">
                              <ExpandedDetails line={line} />
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
                <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                  <tr>
                    <td colSpan={2} className="px-4 py-2.5">جمع کل</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-[var(--success)]">
                      {formatNumber(report.grand_revenue)}
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-[var(--danger)]">
                      {formatNumber(report.grand_expense)}
                    </td>
                    <td className={`px-4 py-2.5 text-end tabular-nums ${parseFloat(report.grand_net_income) >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                      {formatNumber(report.grand_net_income)}
                    </td>
                    <td className="px-4 py-2.5"></td>
                  </tr>
                </tfoot>
              </table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ExpandedDetails({ line }: { line: DimensionPnLLine }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <div>
        <h4 className="font-semibold text-[var(--success)] mb-2 flex items-center gap-1">
          <TrendingUp size={12} /> درآمدها
        </h4>
        {line.revenue_lines.length === 0 ? (
          <p className="text-[var(--text-tertiary)]">—</p>
        ) : (
          <ul className="space-y-1">
            {line.revenue_lines.map((r) => (
              <li key={r.account_id} className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  <span className="font-mono text-[var(--text-tertiary)]">{r.account_code}</span>{' '}
                  {r.account_name}
                </span>
                <span className="tabular-nums">{formatNumber(r.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h4 className="font-semibold text-[var(--danger)] mb-2 flex items-center gap-1">
          <TrendingDown size={12} /> هزینه‌ها
        </h4>
        {line.expense_lines.length === 0 ? (
          <p className="text-[var(--text-tertiary)]">—</p>
        ) : (
          <ul className="space-y-1">
            {line.expense_lines.map((r) => (
              <li key={r.account_id} className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  <span className="font-mono text-[var(--text-tertiary)]">{r.account_code}</span>{' '}
                  {r.account_name}
                </span>
                <span className="tabular-nums">{formatNumber(r.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  label, value, icon, color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: 'default' | 'success' | 'danger' | 'warning';
}) {
  const colorMap: Record<string, string> = {
    default: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    success: 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]',
    danger:  'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]',
    warning: 'bg-[var(--warning-bg,#fef3c7)] text-[var(--warning,#92400e)]',
  };
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg shrink-0 ${colorMap[color]}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-[var(--text-tertiary)] truncate">{label}</div>
            <div className="text-lg font-bold tabular-nums mt-0.5">{value}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
