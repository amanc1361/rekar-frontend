'use client';

import { useState, useTransition } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import {
  Alert, Button, FormField, Input, Card, CardContent,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { profitLossAction } from '@/features/accounting/actions';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, PnLReport, PnLItem } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function ProfitLossClient({ tenantId, fiscalYears, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  // پیش‌فرض: یک ماه گذشته
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);
  const [fromDate, setFromDate] = useState<string>(monthAgo.toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(today);
  const [includeNonFinal, setIncludeNonFinal] = useState(false);

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PnLReport | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await profitLossAction(tenantId, fyId, fromDate, toDate, includeNonFinal);
      if (result.status === 'success') {
        setReport(result.data);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === fyId);
  const periodText = `${selectedFiscalYear?.name ?? ''} - از ${formatIsoJalali(fromDate)} تا ${formatIsoJalali(toDate)}`;
  const download = () => {
    exportPersianExcel({
      fileName: `صورت سود و زیان ${selectedFiscalYear?.name ?? ''}`,
      sheetName: 'سود و زیان',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'صورت سود و زیان'],
        ['دوره مالی', periodText],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [
        { title: 'درآمدها', headers: ['کد حساب', 'نام حساب', 'مبلغ'], rows: flattenPnlItems(report?.revenues ?? []).map((item) => [item.account_code, item.account_name, Number(item.amount)]) },
        { title: 'هزینه‌ها', headers: ['کد حساب', 'نام حساب', 'مبلغ'], rows: flattenPnlItems(report?.expenses ?? []).map((item) => [item.account_code, item.account_name, Number(item.amount)]) },
        { title: 'جمع‌ها', headers: ['عنوان', 'مبلغ'], rows: report ? [
          ['جمع درآمدها', Number(report.total_revenue)],
          ['جمع هزینه‌ها', Number(report.total_expense)],
          ['سود یا زیان خالص دوره', Number(report.net_income)],
        ] : [] },
      ],
    });
  };

  const netIncome = report ? Number(report.net_income) : 0;
  const isProfit = netIncome >= 0;

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <FormField label="سال مالی" required htmlFor="pl_fy">
            <select
              id="pl_fy"
              value={fyId}
              onChange={(e) => setFyId(e.target.value)}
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
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
          <input type="checkbox" checked={includeNonFinal} onChange={(e) => setIncludeNonFinal(e.target.checked)} className="w-4 h-4" />
          شامل اسناد موقت
        </label>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
        <ReportToolbar onExport={download} exportDisabled={!report} />
        <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="صورت سود و زیان" periodText={periodText}>
        <ReportSheet
          tenantName={tenantName}
          tenantSubtitle={tenantSubtitle}
          reportTitle="صورت سود و زیان"
          periodText={periodText}
          metadata={[{ label: 'وضعیت اسناد', value: includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی' }]}
        >
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Revenues */}
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border-primary)]">
                درآمدها
              </h2>
              <ul className="space-y-1">
                {report.revenues.length === 0 ? (
                  <li className="text-xs text-[var(--text-tertiary)]">درآمدی ثبت نشده</li>
                ) : report.revenues.map((item) => (
                  <PnLItemRow key={item.account_code} item={item} depth={0} />
                ))}
              </ul>
              <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium">
                <span className="text-sm text-[var(--text-secondary)]">جمع درآمدها</span>
                <span className="tabular-nums text-[var(--success)]">{formatNumber(report.total_revenue)}</span>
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
                  <PnLItemRow key={item.account_code} item={item} depth={0} />
                ))}
              </ul>
              <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium">
                <span className="text-sm text-[var(--text-secondary)]">جمع هزینه‌ها</span>
                <span className="tabular-nums text-[var(--danger)]">({formatNumber(report.total_expense)})</span>
              </div>
            </div>

            {/* Net Income */}
            <div className="pt-4 border-t-2 border-[var(--border-primary)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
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
                  'text-xl font-bold tabular-nums',
                  isProfit ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                )}>
                  {formatNumber(Math.abs(netIncome))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        </ReportSheet>
        </PrintableReportShell>
        </>
      )}
    </div>
  );
}

function flattenPnlItems(items: PnLItem[]): PnLItem[] {
  return items.flatMap((item) => [item, ...flattenPnlItems(item.children)]);
}

function PnLItemRow({ item, depth }: { item: PnLItem; depth: number }) {
  const amount = Number(item.amount);
  if (amount === 0 && item.children.length === 0) return null;

  return (
    <>
      <li className="flex items-center justify-between text-sm py-1" style={{ paddingInlineStart: depth * 12 }}>
        <span className={cn(
          item.children.length > 0 ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
        )}>
          {item.account_name}
        </span>
        <span className="tabular-nums text-[var(--text-secondary)]">
          {formatNumber(item.amount)}
        </span>
      </li>
      {item.children.map((c) => (
        <PnLItemRow key={c.account_code} item={c} depth={depth + 1} />
      ))}
    </>
  );
}
