'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import {
  Alert, Button, FormField, Input, Card, CardContent,
} from '@/components/ui';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import { balanceSheetAction } from '@/features/accounting/actions';
import { balanceSheetXlsxUrl } from '@/features/accounting/api';
import type {
  FiscalYearAccounting, BalanceSheetReport, BSItem, Tenant, User,
} from '@/types/api';
import { BalanceSheetPrintView } from './BalanceSheetPrintView';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

type AppliedBalanceSheetFilter = {
  fiscalYearId: string;
  asOfDate: string;
  includeNonFinal: boolean;
  includeFinal: boolean;
};

export function BalanceSheetClient({
  tenantId, fiscalYears, tenant, user,
}: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [asOfDate, setAsOfDate] = useState<string>(
    (activeFY ?? fiscalYears[0])?.end_date.slice(0, 10) ?? '',
  );
  const [includeNonFinal, setIncludeNonFinal] = useState(true);
  const [includeFinal, setIncludeFinal] = useState(true);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<BalanceSheetReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<AppliedBalanceSheetFilter | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await balanceSheetAction(tenantId, fyId, asOfDate, includeNonFinal, includeFinal);
      if (result.status === 'success') {
        setReport(result.data);
        setAppliedFilter({ fiscalYearId: fyId, asOfDate, includeNonFinal, includeFinal });
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const download = () => {
    window.open(balanceSheetXlsxUrl(fyId, asOfDate, includeNonFinal, includeFinal), '_blank');
  };

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را دریافت کنید');
      return;
    }

    setPrintDateTime(formatDateTime(new Date()));
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <FormField label="دوره مالی" required htmlFor="bs_fy">
            <select
              id="bs_fy"
              value={fyId}
              onChange={(e) => {
                const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
                setFyId(e.target.value);
                setAsOfDate(fiscalYear?.end_date.slice(0, 10) ?? '');
              }}
              className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              {fiscalYears.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="به تاریخ" required htmlFor="bs_asof">
            <Input
              id="bs_asof" type="date" dir="ltr"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
            />
          </FormField>
          <div className="md:col-span-2 flex items-center gap-2 justify-end">
            <Button variant="primary" onClick={apply} loading={pending} disabled={!fyId}>
              اعمال
            </Button>
            <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={download} disabled={!report}>
              اکسل
            </Button>
            <Button variant="outline" iconStart={<Printer size={14} />} onClick={print} disabled={!report}>
              چاپ
            </Button>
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
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
          {!report.is_balanced && (
            <Alert variant="warning">
              <p className="text-sm">
                <strong>هشدار:</strong> ترازنامه موازن نیست. مجموع دارایی‌ها برابر با (بدهی‌ها + حقوق صاحبان + سود/زیان دوره) نیست.
              </p>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Assets */}
            <Card>
              <CardContent className="p-5">
                <h2 className="text-base font-bold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border-primary)]">
                  دارایی‌ها
                </h2>
                <ul className="space-y-1">
                  {report.assets.map((item) => (
                    <BSItemRow key={item.account_code} item={item} depth={0} />
                  ))}
                </ul>
                <div className="mt-4 pt-3 border-t-2 border-[var(--border-primary)] flex items-center justify-between font-bold">
                  <span className="text-sm text-[var(--text-primary)]">جمع کل دارایی‌ها</span>
                  <span className="tabular-nums text-[var(--text-primary)]">{formatNumber(report.total_assets)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Liabilities + Equity */}
            <Card>
              <CardContent className="p-5 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border-primary)]">
                    بدهی‌ها
                  </h2>
                  <ul className="space-y-1">
                    {report.liabilities.length === 0 ? (
                      <li className="text-xs text-[var(--text-tertiary)]">بدهی ندارد</li>
                    ) : report.liabilities.map((item) => (
                      <BSItemRow key={item.account_code} item={item} depth={0} />
                    ))}
                  </ul>
                  <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium">
                    <span className="text-sm text-[var(--text-secondary)]">جمع بدهی‌ها</span>
                    <span className="tabular-nums">{formatNumber(report.total_liabilities)}</span>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] mb-3 pb-2 border-b border-[var(--border-primary)]">
                    حقوق صاحبان سهام
                  </h2>
                  <ul className="space-y-1">
                    {report.equity.map((item) => (
                      <BSItemRow key={item.account_code} item={item} depth={0} />
                    ))}
                    {Number(report.net_income_of_period) !== 0 && (
                      <li className="flex items-center justify-between text-sm py-1">
                        <span className="text-[var(--text-secondary)]">سود (زیان) دوره جاری</span>
                        <span className={cn(
                          'tabular-nums',
                          Number(report.net_income_of_period) > 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                        )}>
                          {formatNumber(report.net_income_of_period)}
                        </span>
                      </li>
                    )}
                  </ul>
                  <div className="mt-3 pt-2 border-t border-[var(--border-primary)] flex items-center justify-between font-medium">
                    <span className="text-sm text-[var(--text-secondary)]">جمع حقوق صاحبان</span>
                    <span className="tabular-nums">
                      {formatNumber(Number(report.total_equity) + Number(report.net_income_of_period))}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t-2 border-[var(--border-primary)] flex items-center justify-between font-bold">
                  <span className="text-sm text-[var(--text-primary)]">جمع بدهی + حقوق صاحبان</span>
                  <span className="tabular-nums text-[var(--text-primary)]">
                    {formatNumber(
                      Number(report.total_liabilities) +
                      Number(report.total_equity) +
                      Number(report.net_income_of_period)
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <BalanceSheetPrintView
            report={report}
            fiscalYears={fiscalYears}
            fiscalYearId={appliedFilter?.fiscalYearId ?? fyId}
            asOfDate={appliedFilter?.asOfDate ?? asOfDate}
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

function BSItemRow({ item, depth }: { item: BSItem; depth: number }) {
  const balance = Number(item.balance);
  if (balance === 0 && item.children.length === 0) return null;

  return (
    <>
      <li className="flex items-center justify-between text-sm py-1" style={{ paddingInlineStart: depth * 12 }}>
        <span className={cn(
          item.children.length > 0 ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
        )}>
          {item.account_name}
        </span>
        <span className="tabular-nums text-[var(--text-secondary)]">
          {formatNumber(item.balance)}
        </span>
      </li>
      {item.children.map((c) => (
        <BSItemRow key={c.account_code} item={c} depth={depth + 1} />
      ))}
    </>
  );
}
