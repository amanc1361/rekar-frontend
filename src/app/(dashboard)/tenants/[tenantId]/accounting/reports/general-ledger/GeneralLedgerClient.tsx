'use client';

import { useState, useTransition, useEffect } from 'react';
import { Alert } from '@/components/ui';
import { defaultReportFilter, ReportFilterBar, ReportFilterField, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { generalLedgerAction, getAccountAction } from '@/features/accounting/actions';
import { generalLedgerXlsxUrl } from '@/features/accounting/api';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';
import { formatDateTime, formatNumber, toFa, cn, formatBalance } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, GLReport, LedgerAccount, Tenant, User } from '@/types/api';
import { GeneralLedgerPrintView } from './GeneralLedgerPrintView';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  initialAccountId: string | null;
  initialFyId: string | null;
  tenant: Tenant | null;
  user: User | null;
};

export function GeneralLedgerClient({
  tenantId, fiscalYears, initialAccountId, initialFyId, tenant, user,
}: Props) {
  const [filter, setFilter] = useState<ReportFilterValue>(() => {
    const initial = defaultReportFilter(fiscalYears);
    const fiscalYear = initialFyId ? fiscalYears.find((fy) => fy.id === initialFyId) : undefined;
    return fiscalYear ? {
      ...initial,
      fiscalYearId: fiscalYear.id,
      fromDate: fiscalYear.start_date.slice(0, 10),
      toDate: fiscalYear.end_date.slice(0, 10),
    } : initial;
  });

  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GLReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<ReportFilterValue | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  // resolve initial account from query string
  useEffect(() => {
    if (initialAccountId && !account) {
      (async () => {
        const result = await getAccountAction(tenantId, initialAccountId);
        if (result.status === 'success') setAccount(result.data);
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
        from_doc: filter.fromDoc ? Number(filter.fromDoc) : undefined,
        to_doc: filter.toDoc ? Number(filter.toDoc) : undefined,
        include_final: filter.includeFinal,
      });
      if (result.status === 'success') {
        setReport(result.data);
        setAppliedFilter({ ...filter });
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const download = () => {
    if (!account) return;
    void downloadReportXlsx(generalLedgerXlsxUrl(account.id, {
      fiscal_year_id: filter.fiscalYearId,
      from_date: filter.fromDate || undefined,
      to_date: filter.toDate || undefined,
    }), tenantId).catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'));
  };

  const print = () => {
    if (!account || !report) {
      setError('ابتدا یک سرفصل را انتخاب و گزارش را بارگذاری کنید.');
      return;
    }

    setPrintDateTime(formatDateTime(new Date()));
    window.dispatchEvent(new Event('rekar:print-request'));
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears} showDocRange
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onDownload={account ? download : undefined}
        onPrint={print}
        printDisabled={!account || !report}
        pending={pending}
      >
        <ReportFilterField label="حساب کل" className="w-56">
          <AccountPicker
            tenantId={tenantId}
            value={account}
            onChange={setAccount}
            postableOnly={false}
            level={1}
            placeholder="جستجوی حساب کل..."
          />
        </ReportFilterField>
      </ReportFilterBar>

      {!account && (
        <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
          ابتدا یک سرفصل انتخاب کنید
        </div>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {account && report && (
        <>
          <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">سرفصل</p>
              <p className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                {report.account_code} — {report.account_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مانده ابتدای دوره</p>
              <p className="tabular-nums text-[var(--text-primary)] mt-0.5">{formatBalance(report.opening_balance, { long: true })}</p>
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
                {formatBalance(report.closing_balance, { long: true })}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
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
                ) : report.rows.map((row, idx) => (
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
                      {formatBalance(row.running_balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {report.rows.length > 0 && (
                <tfoot className="bg-[var(--bg-secondary)] font-medium">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-end text-xs">جمع</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatBalance(report.closing_balance, { long: true })}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <GeneralLedgerPrintView
            report={report}
            account={account}
            filter={appliedFilter ?? filter}
            fiscalYears={fiscalYears}
            tenant={tenant}
            user={user}
            printDateTime={printDateTime}
          />
        </>
      )}
    </div>
  );
}
