'use client';

import { useState, useTransition } from 'react';
import {
  Alert, Button, FormField, Input, Card, CardContent,
} from '@/components/ui';
import { cn, formatNumber } from '@/lib/utils';
import { balanceSheetAction } from '@/features/accounting/actions';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, BalanceSheetReport, BSItem } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function BalanceSheetClient({ tenantId, fiscalYears, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [asOfDate, setAsOfDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [includeNonFinal, setIncludeNonFinal] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<BalanceSheetReport | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await balanceSheetAction(tenantId, fyId, asOfDate, includeNonFinal);
      if (result.status === 'success') {
        setReport(result.data);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === fyId);
  const periodText = `${selectedFiscalYear?.name ?? ''} - به تاریخ ${formatIsoJalali(asOfDate)}`;
  const download = () => {
    exportPersianExcel({
      fileName: `ترازنامه ${selectedFiscalYear?.name ?? ''}`,
      sheetName: 'ترازنامه',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'ترازنامه'],
        ['دوره مالی', periodText],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [
        { title: 'دارایی‌ها', headers: ['کد حساب', 'نام حساب', 'مبلغ'], rows: flattenBsItems(report?.assets ?? []).map((item) => [item.account_code, item.account_name, Number(item.balance)]) },
        { title: 'بدهی‌ها', headers: ['کد حساب', 'نام حساب', 'مبلغ'], rows: flattenBsItems(report?.liabilities ?? []).map((item) => [item.account_code, item.account_name, Number(item.balance)]) },
        { title: 'حقوق صاحبان سهام', headers: ['کد حساب', 'نام حساب', 'مبلغ'], rows: flattenBsItems(report?.equity ?? []).map((item) => [item.account_code, item.account_name, Number(item.balance)]) },
        { title: 'جمع‌ها', headers: ['عنوان', 'مبلغ'], rows: report ? [
          ['جمع کل دارایی‌ها', Number(report.total_assets)],
          ['جمع بدهی‌ها', Number(report.total_liabilities)],
          ['جمع حقوق صاحبان سهام', Number(report.total_equity)],
          ['سود یا زیان دوره جاری', Number(report.net_income_of_period)],
        ] : [] },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <FormField label="سال مالی" required htmlFor="bs_fy">
            <select
              id="bs_fy"
              value={fyId}
              onChange={(e) => setFyId(e.target.value)}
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
          {!report.is_balanced && (
            <Alert variant="warning">
              <p className="text-sm">
                <strong>هشدار:</strong> ترازنامه موازن نیست. مجموع دارایی‌ها برابر با (بدهی‌ها + حقوق صاحبان + سود/زیان دوره) نیست.
              </p>
            </Alert>
          )}
          <ReportToolbar onExport={download} exportDisabled={!report} />

          <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="ترازنامه" periodText={periodText}>
          <ReportSheet
            tenantName={tenantName}
            tenantSubtitle={tenantSubtitle}
            reportTitle="ترازنامه"
            periodText={periodText}
            metadata={[{ label: 'وضعیت اسناد', value: includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی' }]}
          >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:grid-cols-2">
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
          </ReportSheet>
          </PrintableReportShell>
        </>
      )}
    </div>
  );
}

function flattenBsItems(items: BSItem[]): BSItem[] {
  return items.flatMap((item) => [item, ...flattenBsItems(item.children)]);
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
