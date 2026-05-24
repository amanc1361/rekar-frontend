'use client';

import { useState, useTransition, useEffect } from 'react';
import { Alert } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { paginateReportRows } from '@/features/accounting/components/reportPagination';
import { generalLedgerAction, searchAccountsAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, GLReport, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  initialAccountId: string | null;
  initialFyId: string | null;
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function GeneralLedgerClient({ tenantId, fiscalYears, initialAccountId, initialFyId, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: initialFyId ?? activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '',
    toDate: '',
    includeNonFinal: false,
  });

  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GLReport | null>(null);

  // resolve initial account from query string
  useEffect(() => {
    if (initialAccountId && !account) {
      // simplest: search by empty query then filter
      // but we don't have a get-by-id action right now, search by trying to load tree
      // safer: use account search with no query, then find by id
      (async () => {
        const result = await searchAccountsAction(tenantId, '', true);
        if (result.status === 'success') {
          const found = result.data.find((a) => a.id === initialAccountId);
          if (found) setAccount(found);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAccountId]);

  // auto-apply when account changes
  useEffect(() => {
    if (account && filter.fiscalYearId) {
      apply();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  const apply = () => {
    if (!account) return;
    setError(null);
    startTransition(async () => {
      const result = await generalLedgerAction(tenantId, account.id, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
      });
      if (result.status === 'success') {
        setReport(result.data);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === filter.fiscalYearId);
  const periodText = [
    selectedFiscalYear?.name,
    filter.fromDate ? `از ${formatIsoJalali(filter.fromDate)}` : null,
    filter.toDate ? `تا ${formatIsoJalali(filter.toDate)}` : null,
  ].filter(Boolean).join(' - ');
  const rawPages = report ? paginateReportRows(report.rows, 30, (row) => ({
    debit: Number(row.debit),
    credit: Number(row.credit),
  })) : [];
  const pages = rawPages.map((page, index) => {
    const lastRow = page.rows[page.rows.length - 1];
    const previousLastRow = rawPages[index - 1]?.rows.at(-1);
    return {
      ...page,
      pageTotal: { ...page.pageTotal, balance: Number(lastRow?.running_balance ?? 0) },
      previousTotal: { ...page.previousTotal, balance: Number(previousLastRow?.running_balance ?? report?.opening_balance ?? 0) },
      cumulativeTotal: { ...page.cumulativeTotal, balance: Number(lastRow?.running_balance ?? 0) },
    };
  });

  const download = () => {
    exportPersianExcel({
      fileName: `دفتر کل ${report?.account_name ?? ''}`,
      sheetName: 'دفتر کل',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'دفتر کل'],
        ['دوره مالی', periodText],
        ['سرفصل', report ? `${report.account_code} - ${report.account_name}` : ''],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [{
        headers: ['تاریخ', 'سند', 'شرح', 'بدهکار', 'بستانکار', 'مانده'],
        rows: report?.rows.map((row) => [
          formatIsoJalali(row.entry_date),
          toFa(row.document_number),
          [row.entry_description, row.line_description].filter(Boolean).join(' - '),
          Number(row.debit),
          Number(row.credit),
          Number(row.running_balance),
        ]) ?? [],
      }, ...(report ? [{
        title: 'جمع کل',
        headers: ['بدهکار', 'بستانکار', 'مانده پایان دوره'],
        rows: [[Number(report.total_debit), Number(report.total_credit), Number(report.closing_balance)]],
      }] : [])],
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
        <label className="block text-xs text-[var(--text-tertiary)] mb-1.5">سرفصل (قابل ثبت)</label>
        <AccountPicker
          tenantId={tenantId}
          value={account}
          onChange={setAccount}
          postableOnly={true}
          placeholder="جستجو سرفصل..."
        />
      </div>

      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        pending={pending}
      />

      {!account && (
        <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
          ابتدا یک سرفصل انتخاب کنید
        </div>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {account && report && (
        <>
          <ReportToolbar onExport={download} exportDisabled={!report} />

          <div className="print:hidden rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">سرفصل</p>
              <p className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                {report.account_code} — {report.account_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مانده ابتدای دوره</p>
              <p className="tabular-nums text-[var(--text-primary)] mt-0.5">{formatNumber(report.opening_balance)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">جمع گردش</p>
              <p className="tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatNumber(report.total_debit)} / {formatNumber(report.total_credit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مانده پایان دوره</p>
              <p className={cn(
                'tabular-nums font-medium mt-0.5',
                Number(report.closing_balance) > 0 ? 'text-[var(--success)]' :
                Number(report.closing_balance) < 0 ? 'text-[var(--danger)]' :
                'text-[var(--text-primary)]'
              )}>
                {formatNumber(report.closing_balance)}
              </p>
            </div>
          </div>

          <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="دفتر کل" periodText={periodText}>
            {(pages.length > 0 ? pages : [{ rows: report.rows, pageNumber: 1, previousTotal: {}, pageTotal: {}, cumulativeTotal: {} }]).map((page) => (
            <ReportSheet
              key={page.pageNumber}
              tenantName={tenantName}
              tenantSubtitle={tenantSubtitle}
              reportTitle="دفتر کل"
              periodText={periodText}
              pageLabel={`صفحه ${toFa(page.pageNumber)} از ${toFa(Math.max(pages.length, 1))}`}
              metadata={[
                { label: 'سرفصل', value: `${report.account_code} - ${report.account_name}` },
                { label: 'مانده ابتدای دوره', value: formatNumber(report.opening_balance) },
              ]}
            >
          <div className="overflow-hidden">
            <table className="report-table w-full border-collapse text-sm print:text-[11px]">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-28">تاریخ</th>
                  <th className="px-3 py-2 text-start w-20">سند</th>
                  <th className="px-3 py-2 text-start">شرح</th>
                  <th className="px-3 py-2 text-end w-28">بدهکار</th>
                  <th className="px-3 py-2 text-end w-28">بستانکار</th>
                  <th className="px-3 py-2 text-end w-28">مانده</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-sm text-[var(--text-tertiary)]">
                      حرکتی برای این سرفصل ثبت نشده
                    </td>
                  </tr>
                ) : (
                  <>
                  {page.pageNumber > 1 && (
                    <LedgerSummaryRow label="مانده منتقل از صفحه قبل" totals={page.previousTotal} />
                  )}
                  {page.rows.map((row, idx) => (
                  <tr key={idx} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-1.5 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">
                      {formatIsoJalali(row.entry_date)}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                      #{toFa(row.document_number)}
                    </td>
                    <td className="px-3 py-1.5 text-[var(--text-secondary)]">
                      <p className="text-[var(--text-primary)]">{row.entry_description}</p>
                      {row.line_description && (
                        <p className="text-xs text-[var(--text-tertiary)]">{row.line_description}</p>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-end tabular-nums">
                      {Number(row.debit) > 0 ? formatNumber(row.debit) : '—'}
                    </td>
                    <td className="px-3 py-1.5 text-end tabular-nums">
                      {Number(row.credit) > 0 ? formatNumber(row.credit) : '—'}
                    </td>
                    <td className={cn(
                      'px-3 py-1.5 text-end tabular-nums font-medium',
                      Number(row.running_balance) > 0 ? 'text-[var(--success)]' :
                      Number(row.running_balance) < 0 ? 'text-[var(--danger)]' :
                      'text-[var(--text-secondary)]'
                    )}>
                      {formatNumber(row.running_balance)}
                    </td>
                  </tr>
                  ))}
                  <LedgerSummaryRow label="جمع این صفحه" totals={page.pageTotal} />
                  <LedgerSummaryRow label="جمع تا پایان این صفحه" totals={page.cumulativeTotal} />
                  </>
                )}
              </tbody>
              {report.rows.length > 0 && page.pageNumber === pages.length && (
                <tfoot className="bg-[var(--bg-secondary)] font-medium">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-end text-xs">جمع</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.closing_balance)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          </ReportSheet>
          ))}
          </PrintableReportShell>
        </>
      )}
    </div>
  );
}

function LedgerSummaryRow({ label, totals }: { label: string; totals: Record<string, number> }) {
  return (
    <tr className="border-y border-slate-300 bg-slate-50 font-bold">
      <td colSpan={3} className="px-3 py-2 text-end text-xs">{label}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.debit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.credit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.balance ?? 0)}</td>
    </tr>
  );
}
