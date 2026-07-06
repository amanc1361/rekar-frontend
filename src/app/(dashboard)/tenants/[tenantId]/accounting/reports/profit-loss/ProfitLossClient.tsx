'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Printer, TrendingUp, TrendingDown } from 'lucide-react';
import {
  Alert, Button, FormField, Input, Card, CardContent,
} from '@/components/ui';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import { profitLossAction } from '@/features/accounting/actions';
import { profitLossXlsxUrl } from '@/features/accounting/api';
import type {
  FiscalYearAccounting, PnLReport, PnLItem, Tenant, User,
} from '@/types/api';
import { ProfitLossPrintView } from './ProfitLossPrintView';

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
    window.open(profitLossXlsxUrl(fyId, fromDate, toDate, includeNonFinal, includeFinal), '_blank');
  };

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را دریافت کنید');
      return;
    }

    setPrintDateTime(formatDateTime(new Date()));
    window.setTimeout(() => window.print(), 0);
  };

  const netIncome = report ? Number(report.net_income) : 0;
  const isProfit = netIncome >= 0;

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <FormField label="دوره مالی" required htmlFor="pl_fy">
            <select
              id="pl_fy"
              value={fyId}
              onChange={(e) => {
                const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
                setFyId(e.target.value);
                setFromDate(fiscalYear?.start_date.slice(0, 10) ?? '');
                setToDate(fiscalYear?.end_date.slice(0, 10) ?? '');
              }}
              className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              {fiscalYears.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="از تاریخ" required htmlFor="pl_from">
            <Input id="pl_from" type="date" dir="ltr" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </FormField>
          <FormField label="تا تاریخ" required htmlFor="pl_to">
            <Input id="pl_to" type="date" dir="ltr" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </FormField>
          <div className="md:col-span-2 flex items-center gap-2 justify-end">
            <Button variant="primary" onClick={apply} loading={pending} disabled={!fyId}>اعمال</Button>
            <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={download} disabled={!report}>اکسل</Button>
            <Button variant="outline" iconStart={<Printer size={14} />} onClick={print} disabled={!report}>چاپ</Button>
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm text-[var(--text-secondary)]">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={includeNonFinal} onChange={(e) => setIncludeNonFinal(e.target.checked)} className="w-4 h-4" />
          موقت
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={includeFinal} onChange={(e) => setIncludeFinal(e.target.checked)} className="w-4 h-4" />
          دائم
        </label>
        </div>

        {/* مقایسه‌ی دوره‌به‌دوره */}
        <div className="pt-3 border-t border-[var(--border-primary)] space-y-3">
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input type="checkbox" checked={compareEnabled} onChange={(e) => setCompareEnabled(e.target.checked)} className="w-4 h-4" />
            مقایسه با دوره‌ی دیگر
          </label>
          {compareEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="مقایسه — از تاریخ" htmlFor="pl_cmp_from">
                <Input id="pl_cmp_from" type="date" dir="ltr" value={compareFrom} onChange={(e) => setCompareFrom(e.target.value)} />
              </FormField>
              <FormField label="مقایسه — تا تاریخ" htmlFor="pl_cmp_to">
                <Input id="pl_cmp_to" type="date" dir="ltr" value={compareTo} onChange={(e) => setCompareTo(e.target.value)} />
              </FormField>
            </div>
          )}
        </div>
      </div>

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
