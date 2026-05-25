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
};

export function ProfitLossClient({
  tenantId, fiscalYears, tenant, user,
}: Props) {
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
  const [appliedFilter, setAppliedFilter] = useState<AppliedProfitLossFilter | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await profitLossAction(tenantId, fyId, fromDate, toDate, includeNonFinal);
      if (result.status === 'success') {
        setReport(result.data);
        setAppliedFilter({
          fiscalYearId: fyId,
          fromDate,
          toDate,
          includeNonFinal,
        });
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const download = () => {
    window.open(profitLossXlsxUrl(fyId, fromDate, toDate), '_blank');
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
            <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={download} disabled={!report}>Excel</Button>
            <Button variant="outline" iconStart={<Printer size={14} />} onClick={print} disabled={!report}>چاپ</Button>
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
