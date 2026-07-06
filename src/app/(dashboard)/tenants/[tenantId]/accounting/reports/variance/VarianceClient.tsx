'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo, useEffect } from 'react';
import { TrendingUp, TrendingDown, Target, Search, ChevronDown, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { getVarianceReportAction } from '@/features/accounting/actions';
import type { VarianceReport, VarianceLine } from '@/features/accounting/api';
import type { FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  defaultFyId: string;
  defaultType?: 'revenue' | 'expense';
};

const MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export function VarianceClient({ tenantId, fiscalYears, defaultFyId, defaultType }: Props) {
  const defaultFiscalYear = fiscalYears.find((fy) => fy.id === defaultFyId);
  const [fyId, setFyId] = useState(defaultFyId);
  const [accountType, setAccountType] = useState<'all' | 'revenue' | 'expense'>(defaultType || 'all');
  const [asOf, setAsOf] = useState(() => defaultFiscalYear?.end_date.slice(0, 10) ?? '');
  const [report, setReport] = useState<VarianceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handleRun = () => {
    if (!fyId) { setError('دوره مالی الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await getVarianceReportAction(
        tenantId, fyId, asOf,
        accountType === 'all' ? undefined : accountType,
      );
      if (r.status === 'error') { setError(r.message); return; }
      setReport(r.data);
    });
  };

  // اجرای خودکار در بارگذاری اول
  useEffect(() => {
    if (defaultFyId) handleRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleRow = (id: string) => {
    setExpandedRows((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="variance" />
      </div>
      <PrintHeader title="گزارش انحراف بودجه" />
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          گزارش انحراف بودجه
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          مقایسه بودجه پیش‌بینی‌شده با عملکرد واقعی
        </p>
      </div>

      {/* فیلترها */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
              <select
                value={fyId} onChange={(e) => {
                  const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
                  setFyId(e.target.value);
                  setAsOf(fiscalYear?.end_date.slice(0, 10) ?? '');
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
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">نوع حساب</label>
              <select
                value={accountType} onChange={(e) => setAccountType(e.target.value as any)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="all">همه</option>
                <option value="revenue">فقط درآمد</option>
                <option value="expense">فقط هزینه</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تا تاریخ</label>
              <JalaliDateInput value={asOf} onChange={(value) => setAsOf(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="primary" onClick={handleRun} loading={pending}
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

      {report && (
        <>
          {/* Summary */}
          <VarianceSummary report={report} accountType={accountType} />

          {/* Table */}
          {report.lines.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Target size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
                <h3 className="font-semibold text-[var(--text-primary)] mb-1">بودجه‌ای یافت نشد</h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  ابتدا برای حساب‌ها بودجه تعریف کنید
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr>
                      <th className="px-2 py-2 w-8"></th>
                      <th className="px-4 py-2 text-start">حساب</th>
                      <th className="px-4 py-2 text-start w-16">نوع</th>
                      <th className="px-4 py-2 text-end w-32">بودجه</th>
                      <th className="px-4 py-2 text-end w-32">عملکرد</th>
                      <th className="px-4 py-2 text-end w-32">انحراف</th>
                      <th className="px-4 py-2 text-start w-32">پیشرفت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.lines.map((line) => {
                      const isExpanded = expandedRows.has(line.account_id);
                      return (
                        <>
                          <VarianceRow
                            key={line.account_id}
                            line={line}
                            isExpanded={isExpanded}
                            onToggle={() => toggleRow(line.account_id)}
                          />
                          {isExpanded && (
                            <tr key={line.account_id + '-detail'} className="bg-[var(--bg-secondary)]/30">
                              <td colSpan={7} className="px-4 py-3">
                                <MonthlyBreakdown line={line} />
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                    <tr>
                      <td></td>
                      <td colSpan={2} className="px-4 py-2.5">جمع کل</td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(report.total_budget)}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(report.total_actual)}</td>
                      <td className={`px-4 py-2.5 text-end tabular-nums ${parseFloat(report.total_variance) >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                        {parseFloat(report.total_variance) >= 0 ? '+' : ''}{formatNumber(report.total_variance)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

// ── Summary ──────────────────────────────────────────────────

function VarianceSummary({ report, accountType }: { report: VarianceReport; accountType: string }) {
  const totalBudget = parseFloat(report.total_budget) || 0;
  const totalActual = parseFloat(report.total_actual) || 0;
  const totalVariance = parseFloat(report.total_variance) || 0;

  // درصد تحقق
  const achievementPercent = totalBudget !== 0 ? (totalActual / totalBudget) * 100 : 0;

  // معنی variance بسته به نوع حساب
  // برای expense: مثبت = بد (بیشتر از بودجه)
  // برای revenue: مثبت = خوب (بیشتر از بودجه)
  const isFavorable = accountType === 'revenue' ? totalVariance > 0 :
                      accountType === 'expense' ? totalVariance < 0 :
                      true; // mix - نمی‌توان قضاوت کرد

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-primary)]">
              <Target size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--text-tertiary)]">کل بودجه</div>
              <div className="text-base font-bold tabular-nums mt-0.5">{formatNumber(totalBudget)}</div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-primary)]">
              <CheckCircle2 size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--text-tertiary)]">عملکرد واقعی</div>
              <div className="text-base font-bold tabular-nums mt-0.5">{formatNumber(totalActual)}</div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              accountType === 'all' ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]' :
              isFavorable ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]' :
              'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
            }`}>
              {totalVariance >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[var(--text-tertiary)]">انحراف</div>
              <div className={`text-base font-bold tabular-nums mt-0.5 ${
                accountType === 'all' ? '' :
                isFavorable ? 'text-[var(--success)]' : 'text-[var(--danger)]'
              }`}>
                {totalVariance >= 0 ? '+' : ''}{formatNumber(totalVariance)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-xs text-[var(--text-tertiary)] mb-1">درصد تحقق بودجه</div>
          <div className="flex items-center gap-2">
            <div className="text-lg font-bold tabular-nums">{toFa(achievementPercent.toFixed(1))}%</div>
          </div>
          <div className="h-2 mt-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
            <div
              className={`h-full transition-all ${
                achievementPercent > 110 ? 'bg-[var(--danger)]' :
                achievementPercent > 90 ? 'bg-[var(--success)]' :
                'bg-[var(--warning)]'
              }`}
              style={{ width: `${Math.min(achievementPercent, 100)}%` }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Single Row ───────────────────────────────────────────────

function VarianceRow({
  line, isExpanded, onToggle,
}: { line: VarianceLine; isExpanded: boolean; onToggle: () => void }) {
  const budget = parseFloat(line.budget_amount) || 0;
  const actual = parseFloat(line.actual_amount) || 0;
  const variance = parseFloat(line.variance_amount) || 0;
  const variancePct = parseFloat(line.variance_percent) || 0;

  // درصد تحقق
  const achievement = budget !== 0 ? (actual / budget) * 100 : 0;

  // عملکرد در مقابل بودجه
  const isFavorable = line.account_type === 'revenue' ? variance > 0 :
                      line.account_type === 'expense' ? variance < 0 :
                      true;

  return (
    <tr className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
      <td className="px-2 py-2.5">
        <button
          type="button" onClick={onToggle}
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--interactive-hover)]"
        >
          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      </td>
      <td className="px-4 py-2.5">
        <span className="font-mono text-xs text-[var(--text-tertiary)] ml-2">{line.account_code}</span>
        <span className="font-medium">{line.account_name}</span>
      </td>
      <td className="px-4 py-2.5">
        {line.account_type === 'revenue' ? (
          <Badge variant="success">درآمد</Badge>
        ) : (
          <Badge variant="danger">هزینه</Badge>
        )}
      </td>
      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(line.budget_amount)}</td>
      <td className="px-4 py-2.5 text-end tabular-nums font-semibold">{formatNumber(line.actual_amount)}</td>
      <td className={`px-4 py-2.5 text-end tabular-nums font-semibold ${isFavorable ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
        {variance >= 0 ? '+' : ''}{formatNumber(line.variance_amount)}
        <div className="text-xs font-normal text-[var(--text-tertiary)]">
          {variancePct >= 0 ? '+' : ''}{toFa(variancePct.toFixed(1))}%
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
            <div
              className={`h-full transition-all ${
                achievement > 110 ? (line.account_type === 'expense' ? 'bg-[var(--danger)]' : 'bg-[var(--success)]') :
                achievement > 90 ? 'bg-[var(--success)]' :
                'bg-[var(--warning)]'
              }`}
              style={{ width: `${Math.min(achievement, 100)}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-[var(--text-tertiary)] w-10 text-end">
            {toFa(Math.round(achievement))}%
          </span>
        </div>
      </td>
    </tr>
  );
}

// ── Monthly Breakdown ────────────────────────────────────────

function MonthlyBreakdown({ line }: { line: VarianceLine }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-[var(--text-tertiary)] mb-2">تفکیک ماهانه</h4>
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1 text-start">ماه</th>
            <th className="px-2 py-1 text-end">بودجه</th>
            <th className="px-2 py-1 text-end">واقعی</th>
            <th className="px-2 py-1 text-end">انحراف</th>
            <th className="px-2 py-1 text-start w-32">پیشرفت</th>
          </tr>
        </thead>
        <tbody>
          {MONTH_NAMES.map((m, i) => {
            const b = parseFloat(line.monthly_budgets[i] || '0');
            const a = parseFloat(line.monthly_actuals[i] || '0');
            const v = a - b;
            const pct = b !== 0 ? (a / b) * 100 : 0;
            const isFav = line.account_type === 'revenue' ? v > 0 : line.account_type === 'expense' ? v < 0 : true;
            return (
              <tr key={i} className="border-t border-[var(--border-primary)]/30">
                <td className="px-2 py-1.5">{m}</td>
                <td className="px-2 py-1.5 text-end tabular-nums">{formatNumber(b)}</td>
                <td className="px-2 py-1.5 text-end tabular-nums">{formatNumber(a)}</td>
                <td className={`px-2 py-1.5 text-end tabular-nums ${a === 0 ? 'text-[var(--text-tertiary)]' : isFav ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                  {a === 0 ? '—' : (v >= 0 ? '+' : '') + formatNumber(v)}
                </td>
                <td className="px-2 py-1.5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                      <div
                        className={`h-full ${
                          pct > 110 ? (line.account_type === 'expense' ? 'bg-[var(--danger)]' : 'bg-[var(--success)]') :
                          pct > 90 ? 'bg-[var(--success)]' : 'bg-[var(--warning)]'
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums w-10 text-end">{toFa(Math.round(pct))}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
