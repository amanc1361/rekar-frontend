'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Filter, Printer } from 'lucide-react';
import {
  Alert, Button, Input, Card, CardContent,
} from '@/components/ui';
import {
  ReportFilterActions, ReportFilterCheck, ReportFilterField, ReportFilterShell, reportSelectClass,
} from '@/features/accounting/components/ReportFilterBar';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import { balanceSheetAction } from '@/features/accounting/actions';
import { balanceSheetXlsxUrl } from '@/features/accounting/api';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';
import type {
  FiscalYearAccounting, BalanceSheetReport, BSItem, Tenant, User,
} from '@/types/api';
import { BalanceSheetPrintView } from './BalanceSheetPrintView';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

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
  const [compare, setCompare] = useState(false); // مقایسه با پایان سال قبل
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
    void downloadReportXlsx(balanceSheetXlsxUrl(fyId, asOfDate, includeNonFinal, includeFinal), tenantId).catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'));
  };

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را دریافت کنید');
      return;
    }

    setPrintDateTime(formatDateTime(new Date()));
    window.dispatchEvent(new Event('rekar:print-request')); // قالب واحد چاپ
  };

  return (
    <div className="space-y-4">
      <ReportFilterShell>
        <ReportFilterField label="دوره مالی" required htmlFor="bs_fy" className="w-28">
          <select
            id="bs_fy"
            value={fyId}
            onChange={(e) => {
              const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
              setFyId(e.target.value);
              setAsOfDate(fiscalYear?.end_date.slice(0, 10) ?? '');
            }}
            className={reportSelectClass}
          >
            {fiscalYears.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </ReportFilterField>
        <ReportFilterField label="به تاریخ" required htmlFor="bs_asof" className="w-32">
          <JalaliDateInput id="bs_asof" value={asOfDate} onChange={(isoDate) => setAsOfDate(isoDate)} />
        </ReportFilterField>
        <ReportFilterField label="وضعیت اسناد">
          <div className="h-8 flex items-center gap-2">
            <ReportFilterCheck checked={includeNonFinal} onChange={setIncludeNonFinal}>موقت</ReportFilterCheck>
            <ReportFilterCheck checked={includeFinal} onChange={setIncludeFinal}>دائم</ReportFilterCheck>
          </div>
        </ReportFilterField>
        <ReportFilterActions>
          <Button variant="primary" iconStart={<Filter size={13} />} onClick={apply} loading={pending} disabled={!fyId}>
            اعمال
          </Button>
          <Button variant="outline" className="rf-icon" title="خروجی اکسل" aria-label="خروجی اکسل" onClick={download} disabled={!report}><FileSpreadsheet size={15} /></Button>
          <Button variant="outline" className="rf-icon" title="چاپ" aria-label="چاپ" onClick={print} disabled={!report}><Printer size={15} /></Button>
        </ReportFilterActions>
      </ReportFilterShell>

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
