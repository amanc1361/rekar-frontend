'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Filter, Printer, TrendingUp, TrendingDown } from 'lucide-react';
import {
  Alert, Button, Input, Card, CardContent,
} from '@/components/ui';
import {
  ReportFilterActions, ReportFilterCheck, ReportFilterField, ReportFilterShell, reportSelectClass,
} from '@/features/accounting/components/ReportFilterBar';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import { profitLossAction } from '@/features/accounting/actions';
import { profitLossXlsxUrl } from '@/features/accounting/api';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';
import type {
  FiscalYearAccounting, PnLReport, PnLItem, Tenant, User,
} from '@/types/api';
import { ProfitLossPrintView } from './ProfitLossPrintView';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

type AppliedProfitLossFilter = {
  fiscalYearId: string;
  fromDate: string;
  toDate: string;
  includeNonFinal: boolean;
  includeFinal: boolean;
};

export function ProfitLossClient({
  tenantId, fiscalYears, tenant, user,
}: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  // پیش‌فرض: یک ماه گذشته
  const defaultFY = activeFY ?? fiscalYears[0];
  const [fromDate, setFromDate] = useState<string>(defaultFY?.start_date.slice(0, 10) ?? '');
  const [toDate, setToDate] = useState<string>(defaultFY?.end_date.slice(0, 10) ?? '');
  const [includeNonFinal, setIncludeNonFinal] = useState(true);
  const [includeFinal, setIncludeFinal] = useState(true);
  // مقایسه‌ای
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [compareFrom, setCompareFrom] = useState<string>('');
  const [compareTo, setCompareTo] = useState<string>('');

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PnLReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<AppliedProfitLossFilter | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  const apply = () => {
    setError(null);
    if (compareEnabled && (!compareFrom || !compareTo)) {
      setError('برای مقایسه، تاریخ شروع و پایان دوره‌ی مقایسه را وارد کنید');
      return;
    }
    startTransition(async () => {
      const result = await profitLossAction(
        tenantId, fyId, fromDate, toDate, includeNonFinal,
        compareEnabled ? { fromDate: compareFrom, toDate: compareTo } : undefined,
        includeFinal,
      );
      if (result.status === 'success') {
        setReport(result.data);
        setAppliedFilter({
          fiscalYearId: fyId,
          fromDate,
          toDate,
          includeNonFinal,
          includeFinal,
        });
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const download = () => {
    void downloadReportXlsx(profitLossXlsxUrl(fyId, fromDate, toDate, includeNonFinal, includeFinal), tenantId).catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'));
  };

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را دریافت کنید');
      return;
    }

    setPrintDateTime(formatDateTime(new Date()));
    window.dispatchEvent(new Event('rekar:print-request')); // قالب واحد چاپ
  };

  const netIncome = report ? Number(report.net_income) : 0;
  const isProfit = netIncome >= 0;

  return (
    <div className="space-y-4">
      <ReportFilterShell>
        <ReportFilterField label="دوره مالی" required htmlFor="pl_fy" className="w-28">
          <select
            id="pl_fy"
            value={fyId}
            onChange={(e) => {
              const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
              setFyId(e.target.value);
              setFromDate(fiscalYear?.start_date.slice(0, 10) ?? '');
              setToDate(fiscalYear?.end_date.slice(0, 10) ?? '');
            }}
            className={reportSelectClass}
          >
            {fiscalYears.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </ReportFilterField>
        <ReportFilterField label="از تاریخ" required htmlFor="pl_from" className="w-32">
          <JalaliDateInput id="pl_from" value={fromDate} onChange={(isoDate) => setFromDate(isoDate)} />
        </ReportFilterField>
        <ReportFilterField label="تا تاریخ" required htmlFor="pl_to" className="w-32">
          <JalaliDateInput id="pl_to" value={toDate} onChange={(isoDate) => setToDate(isoDate)} />
        </ReportFilterField>
        <ReportFilterField label="وضعیت اسناد">
          <div className="h-8 flex items-center gap-2">
            <ReportFilterCheck checked={includeNonFinal} onChange={setIncludeNonFinal}>موقت</ReportFilterCheck>
            <ReportFilterCheck checked={includeFinal} onChange={setIncludeFinal}>دائم</ReportFilterCheck>
          </div>
        </ReportFilterField>
        {/* مقایسه‌ی دوره‌به‌دوره */}
        <ReportFilterField label="مقایسه">
          <div className="h-8 flex items-center">
            <ReportFilterCheck checked={compareEnabled} onChange={setCompareEnabled}>با دوره‌ی دیگر</ReportFilterCheck>
          </div>
        </ReportFilterField>
        {compareEnabled && (
          <>
            <ReportFilterField label="مقایسه — از" htmlFor="pl_cmp_from" className="w-32">
              <JalaliDateInput id="pl_cmp_from" value={compareFrom} onChange={(isoDate) => setCompareFrom(isoDate)} />
            </ReportFilterField>
            <ReportFilterField label="مقایسه — تا" htmlFor="pl_cmp_to" className="w-32">
              <JalaliDateInput id="pl_cmp_to" value={compareTo} onChange={(isoDate) => setCompareTo(isoDate)} />
            </ReportFilterField>
          </>
        )}
        <ReportFilterActions>
          <Button variant="primary" iconStart={<Filter size={13} />} onClick={apply} loading={pending} disabled={!fyId}>اعمال</Button>
          <Button variant="outline" className="rf-icon" title="خروجی اکسل" aria-label="خروجی اکسل" onClick={download} disabled={!report}><FileSpreadsheet size={15} /></Button>
          <Button variant="outline" className="rf-icon" title="چاپ" aria-label="چاپ" onClick={print} disabled={!report}><Printer size={15} /></Button>
        </ReportFilterActions>
      </ReportFilterShell>

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
          <Card>
            <CardContent className="p-6 space-y-6">
              {/* Revenues */}
              <div>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border-primary)] gap-3">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">درآمدها</h2>
                  {report.is_comparative && (
                    <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)] shrink-0">
                      <span className="w-28 text-end">دوره جاری</span>
                      <span className="w-28 text-end">دوره مقایسه</span>
                      <span className="w-24 text-end">تغییر</span>
                    </div>
                  )}
                </div>
                <ul className="space-y-1">
                  {report.revenues.length === 0 ? (
                    <li className="text-xs text-[var(--text-tertiary)]">درآمدی ثبت نشده</li>
                  ) : report.revenues.map((item) => (
                    <PnLItemRow key={item.account_code} item={item} depth={0} comparative={report.is_comparative} />
                  ))}
                </ul>
                <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium gap-3">
                  <span className="text-sm text-[var(--text-secondary)] flex-1">جمع درآمدها</span>
                  <span className="tabular-nums text-[var(--success)] w-28 text-end shrink-0">{formatNumber(report.total_revenue)}</span>
                  {report.is_comparative && (
                    <>
                      <span className="tabular-nums text-[var(--text-tertiary)] w-28 text-end shrink-0">{formatNumber(report.compare_total_revenue ?? '0')}</span>
                      <span className="w-24 shrink-0" />
                    </>
                  )}
                </div>
              </div>

              {/* Expenses */}
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border-primary)]">
                  هزینه‌ها
                </h2>
                <ul className="space-y-1">
                  {report.expenses.length === 0 ? (
                    <li className="text-xs text-[var(--text-tertiary)]">هزینه‌ای ثبت نشده</li>
                  ) : report.expenses.map((item) => (
                    <PnLItemRow key={item.account_code} item={item} depth={0} comparative={report.is_comparative} />
                  ))}
                </ul>
                <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium gap-3">
                  <span className="text-sm text-[var(--text-secondary)] flex-1">جمع هزینه‌ها</span>
                  <span className="tabular-nums text-[var(--danger)] w-28 text-end shrink-0">({formatNumber(report.total_expense)})</span>
                  {report.is_comparative && (
                    <>
                      <span className="tabular-nums text-[var(--text-tertiary)] w-28 text-end shrink-0">({formatNumber(report.compare_total_expense ?? '0')})</span>
                      <span className="w-24 shrink-0" />
                    </>
                  )}
                </div>
              </div>

              {/* Net Income */}
              <div className="pt-4 border-t-2 border-[var(--border-primary)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {isProfit ? (
                      <TrendingUp size={20} className="text-[var(--success)]" />
                    ) : (
                      <TrendingDown size={20} className="text-[var(--danger)]" />
                    )}
                    <span className="text-base font-bold text-[var(--text-primary)]">
                      {isProfit ? 'سود خالص دوره' : 'زیان خالص دوره'}
                    </span>
                  </div>
                  <span className={cn(
                    'text-xl font-bold tabular-nums w-28 text-end shrink-0',
                    isProfit ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                  )}>
                    {formatNumber(Math.abs(netIncome))}
                  </span>
                  {report.is_comparative && (
                    <>
                      <span className="text-base font-bold tabular-nums text-[var(--text-tertiary)] w-28 text-end shrink-0">
                        {formatNumber(Math.abs(Number(report.compare_net_income ?? 0)))}
                      </span>
                      <span className="w-24 shrink-0" />
                    </>
                  )}
                </div>
                {report.is_comparative && (
                  <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                    دوره‌ی مقایسه: {report.compare_from_date} تا {report.compare_to_date}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <ProfitLossPrintView
            report={report}
            fiscalYears={fiscalYears}
            fiscalYearId={appliedFilter?.fiscalYearId ?? fyId}
            fromDate={appliedFilter?.fromDate ?? fromDate}
            toDate={appliedFilter?.toDate ?? toDate}
            includeNonFinal={appliedFilter?.includeNonFinal ?? includeNonFinal}
            tenant={tenant}
            user={user}
            printDateTime={printDateTime}
          />
        </>
      )}
    </div>
  );
}

function PnLItemRow({ item, depth, comparative }: { item: PnLItem; depth: number; comparative?: boolean }) {
  const amount = Number(item.amount);
  const compareAmount = Number(item.compare_amount ?? 0);
  if (amount === 0 && compareAmount === 0 && item.children.length === 0) return null;

  const variance = Number(item.variance ?? 0);
  const varPositive = variance >= 0;

  return (
    <>
      <li className="flex items-center justify-between text-sm py-1 gap-3" style={{ paddingInlineStart: depth * 12 }}>
        <span className={cn(
          'flex-1 min-w-0 truncate',
          item.children.length > 0 ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
        )}>
          {item.account_name}
        </span>
        <span className="tabular-nums text-[var(--text-secondary)] w-28 text-end shrink-0">
          {formatNumber(item.amount)}
        </span>
        {comparative && (
          <>
            <span className="tabular-nums text-[var(--text-tertiary)] w-28 text-end shrink-0">
              {formatNumber(item.compare_amount ?? '0')}
            </span>
            <span className={cn(
              'tabular-nums w-24 text-end shrink-0 text-xs',
              varPositive ? 'text-[var(--success)]' : 'text-[var(--danger)]',
            )}>
              {varPositive ? '+' : ''}{formatNumber(item.variance ?? '0')}
            </span>
          </>
        )}
      </li>
      {item.children.map((c) => (
        <PnLItemRow key={c.account_code} item={c} depth={depth + 1} comparative={comparative} />
      ))}
    </>
  );
}
