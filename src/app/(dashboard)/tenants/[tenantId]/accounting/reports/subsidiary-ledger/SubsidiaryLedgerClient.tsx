'use client';

import { useState, useTransition } from 'react';
import { Alert, FormField } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { paginateReportRows } from '@/features/accounting/components/reportPagination';
import { subsidiaryLedgerAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  FiscalYearAccounting, SLReport, LedgerAccount, DimensionType,
} from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  dimensionTypes: DimensionType[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function SubsidiaryLedgerClient({ tenantId, fiscalYears, dimensionTypes, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '',
    toDate: '',
    includeNonFinal: false,
  });

  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [dimensionTypeId, setDimensionTypeId] = useState<string>(dimensionTypes[0]?.id ?? '');

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SLReport | null>(null);

  const apply = () => {
    if (!account || !dimensionTypeId) return;
    setError(null);
    startTransition(async () => {
      const result = await subsidiaryLedgerAction(tenantId, account.id, dimensionTypeId, {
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

  const download = () => {
    exportPersianExcel({
      fileName: `دفتر معین ${report?.account_name ?? ''}`,
      sheetName: 'دفتر معین',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'دفتر معین'],
        ['دوره مالی', periodText],
        ['سرفصل', report ? `${report.account_code} - ${report.account_name}` : ''],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: report?.groups.map((group) => ({
        title: group.group_label,
        headers: ['تاریخ', 'سند', 'شرح', 'بدهکار', 'بستانکار', 'مانده'],
        rows: group.rows.map((row) => [
          formatIsoJalali(row.entry_date),
          toFa(row.document_number),
          [row.entry_description, row.line_description].filter(Boolean).join(' - '),
          Number(row.debit),
          Number(row.credit),
          Number(row.running_balance),
        ]),
      })) ?? [{ headers: ['شرح'], rows: [] }],
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField label="سرفصل" htmlFor="sl_account">
          <AccountPicker
            tenantId={tenantId}
            value={account}
            onChange={setAccount}
            postableOnly={true}
            placeholder="جستجو سرفصل..."
          />
        </FormField>
        <FormField label="نوع تفصیلی" htmlFor="sl_dim">
          <select
            id="sl_dim"
            value={dimensionTypeId}
            onChange={(e) => setDimensionTypeId(e.target.value)}
            className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
          >
            {dimensionTypes.length === 0 && <option value="">— تفصیلی ندارید —</option>}
            {dimensionTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>{dt.name}</option>
            ))}
          </select>
        </FormField>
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
          ابتدا سرفصل و نوع تفصیلی را انتخاب کنید
        </div>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {account && report && (
        <>
          <ReportToolbar onExport={download} exportDisabled={!report} />
          <p className="text-sm text-[var(--text-secondary)]">
            <span className="font-mono text-xs text-[var(--text-tertiary)]">{report.account_code}</span>{' '}
            <span className="font-medium text-[var(--text-primary)]">{report.account_name}</span>
            {' — '}
            گروه‌بندی بر اساس <span className="text-[var(--text-primary)]">{report.group_by}</span>
            {' — '}
            <span className="tabular-nums">{toFa(report.groups.length)}</span> گروه
          </p>

          {report.groups.length === 0 ? (
            <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
              این سرفصل برای این نوع تفصیلی، حرکتی ندارد
            </div>
          ) : (
            <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="دفتر معین" periodText={periodText}>
              {report.groups.map((group) => (
                paginateReportRows(group.rows, 28, (row) => ({
                  debit: Number(row.debit),
                  credit: Number(row.credit),
                })).map((page, pageIndex, groupPages) => {
                  const lastRow = page.rows[page.rows.length - 1];
                  const previousLastRow = groupPages[pageIndex - 1]?.rows.at(-1);
                  const adjustedPage = {
                    ...page,
                    pageTotal: { ...page.pageTotal, balance: Number(lastRow?.running_balance ?? 0) },
                    previousTotal: { ...page.previousTotal, balance: Number(previousLastRow?.running_balance ?? group.opening_balance) },
                    cumulativeTotal: { ...page.cumulativeTotal, balance: Number(lastRow?.running_balance ?? 0) },
                  };
                  return (
                <ReportSheet
                  key={`${group.group_key}-${adjustedPage.pageNumber}`}
                  tenantName={tenantName}
                  tenantSubtitle={tenantSubtitle}
                  reportTitle="دفتر معین"
                  periodText={periodText}
                  pageLabel={`صفحه ${toFa(adjustedPage.pageNumber)}`}
                  metadata={[
                    { label: 'سرفصل', value: `${report.account_code} - ${report.account_name}` },
                    { label: 'تفصیلی', value: group.group_label },
                    { label: 'مانده ابتدای دوره', value: formatNumber(group.opening_balance) },
                  ]}
                >
                  {/* Group header */}
                  <div className="bg-[var(--bg-secondary)] px-4 py-2 flex items-center justify-between flex-wrap gap-2">
                    <span className="text-sm font-medium text-[var(--text-primary)]">{group.group_label}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-[var(--text-tertiary)]">
                        بدهکار: <span className="text-[var(--text-primary)] tabular-nums">{formatNumber(group.total_debit)}</span>
                      </span>
                      <span className="text-[var(--text-tertiary)]">
                        بستانکار: <span className="text-[var(--text-primary)] tabular-nums">{formatNumber(group.total_credit)}</span>
                      </span>
                      <span className={cn(
                        'tabular-nums font-medium',
                        Number(group.closing_balance) > 0 ? 'text-[var(--success)]' :
                        Number(group.closing_balance) < 0 ? 'text-[var(--danger)]' : ''
                      )}>
                        مانده: {formatNumber(group.closing_balance)}
                      </span>
                    </div>
                  </div>

                  <table className="report-table w-full border-collapse text-sm print:text-[11px]">
                    <thead className="text-xs text-[var(--text-tertiary)] border-b border-[var(--border-primary)]">
                      <tr>
                        <th className="px-4 py-1 text-start w-28">تاریخ</th>
                        <th className="px-4 py-1 text-start w-20">سند</th>
                        <th className="px-4 py-1 text-start">شرح</th>
                        <th className="px-4 py-1 text-end w-28">بدهکار</th>
                        <th className="px-4 py-1 text-end w-28">بستانکار</th>
                        <th className="px-4 py-1 text-end w-28">مانده</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adjustedPage.pageNumber > 1 && <SubLedgerSummaryRow label="مانده منتقل از صفحه قبل" totals={adjustedPage.previousTotal} />}
                      {adjustedPage.rows.map((r, idx) => (
                        <tr key={idx} className="border-b border-[var(--border-primary)] last:border-0">
                          <td className="px-4 py-1 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{formatIsoJalali(r.entry_date)}</td>
                          <td className="px-4 py-1 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                            #{toFa(r.document_number)}
                          </td>
                          <td className="px-4 py-1 text-[var(--text-secondary)]">{r.entry_description}</td>
                          <td className="px-4 py-1 text-end tabular-nums">{Number(r.debit) > 0 ? formatNumber(r.debit) : '—'}</td>
                          <td className="px-4 py-1 text-end tabular-nums">{Number(r.credit) > 0 ? formatNumber(r.credit) : '—'}</td>
                          <td className="px-4 py-1 text-end tabular-nums text-[var(--text-primary)]">
                            {formatNumber(r.running_balance)}
                          </td>
                        </tr>
                      ))}
                      <SubLedgerSummaryRow label="جمع این صفحه" totals={adjustedPage.pageTotal} />
                      <SubLedgerSummaryRow label="جمع تا پایان این صفحه" totals={adjustedPage.cumulativeTotal} />
                    </tbody>
                  </table>
                </ReportSheet>
                  );
                })
              ))}
            </PrintableReportShell>
          )}
        </>
      )}
    </div>
  );
}

function SubLedgerSummaryRow({ label, totals }: { label: string; totals: Record<string, number> }) {
  return (
    <tr className="border-y border-slate-300 bg-slate-50 font-bold">
      <td colSpan={3} className="px-4 py-2 text-end text-xs">{label}</td>
      <td className="px-4 py-2 text-end tabular-nums">{formatNumber(totals.debit ?? 0)}</td>
      <td className="px-4 py-2 text-end tabular-nums">{formatNumber(totals.credit ?? 0)}</td>
      <td className="px-4 py-2 text-end tabular-nums">{formatNumber(totals.balance ?? 0)}</td>
    </tr>
  );
}
