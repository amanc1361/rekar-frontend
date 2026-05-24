'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { paginateReportRows } from '@/features/accounting/components/reportPagination';
import { journalLedgerAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, JLRow } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

const statusLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'default' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  temp: { label: 'موقت', variant: 'warning' },
  final: { label: 'قطعی', variant: 'success' },
  voided: { label: 'باطل', variant: 'danger' },
};

export function JournalLedgerClient({ tenantId, fiscalYears, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '',
    toDate: '',
    includeNonFinal: false,
  });

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<JLRow[] | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await journalLedgerAction(tenantId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
      });
      if (result.status === 'success') {
        setEntries(result.data);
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
  const lines = entries?.flatMap((entry) => entry.lines.map((line) => ({ entry, line }))) ?? [];
  const pages = paginateReportRows(lines, 24, ({ line }) => ({
    debit: Number(line.debit),
    credit: Number(line.credit),
  }));

  const download = () => {
    exportPersianExcel({
      fileName: `دفتر روزنامه ${selectedFiscalYear?.name ?? ''}`,
      sheetName: 'دفتر روزنامه',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'دفتر روزنامه'],
        ['دوره مالی', periodText],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [{
        headers: ['تاریخ', 'سند', 'شماره روزنامه', 'وضعیت', 'کد حساب', 'نام حساب', 'شرح', 'بدهکار', 'بستانکار'],
        rows: lines.map(({ entry, line }) => [
          formatIsoJalali(entry.entry_date),
          toFa(entry.document_number),
          entry.journal_number ? toFa(entry.journal_number) : '',
          statusLabels[entry.status]?.label ?? '',
          line.account_code,
          line.account_name,
          line.description || entry.description,
          Number(line.debit),
          Number(line.credit),
        ]),
      }],
    });
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        pending={pending}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {entries && (
        <>
          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(entries.length)} سند
          </p>
          <ReportToolbar onExport={download} exportDisabled={!entries} />

          {entries.length === 0 ? (
            <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
              هیچ سندی در این بازه پیدا نشد
            </div>
          ) : (
            <PrintableReportShell tenantName={tenantName} tenantSubtitle={tenantSubtitle} reportTitle="دفتر روزنامه" periodText={periodText}>
              {pages.map((page) => (
                <ReportSheet
                  key={page.pageNumber}
                  tenantName={tenantName}
                  tenantSubtitle={tenantSubtitle}
                  reportTitle="دفتر روزنامه"
                  periodText={periodText}
                  pageLabel={`صفحه ${toFa(page.pageNumber)} از ${toFa(pages.length)}`}
                >
                  <table className="report-table w-full border-collapse text-sm print:text-[11px]">
                    <thead className="text-xs text-[var(--text-tertiary)]">
                      <tr className="border-b border-[var(--border-primary)]">
                        <th className="px-4 py-1 text-start w-24">تاریخ</th>
                        <th className="px-4 py-1 text-start w-16">سند</th>
                        <th className="px-4 py-1 text-start">سرفصل</th>
                        <th className="px-4 py-1 text-start">شرح</th>
                        <th className="px-4 py-1 text-end w-28">بدهکار</th>
                        <th className="px-4 py-1 text-end w-28">بستانکار</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.pageNumber > 1 && <JournalSummaryRow label="جمع منتقل از صفحه قبل" totals={page.previousTotal} />}
                      {page.rows.map(({ entry: e, line: l }, idx) => (
                        <tr key={`${e.entry_id}-${l.line_no}-${idx}`} className="border-b border-[var(--border-primary)] last:border-0">
                          <td className="px-4 py-1.5 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">
                            {formatIsoJalali(e.entry_date)}
                          </td>
                          <td className="px-4 py-1.5 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                            #{toFa(e.document_number)}
                          </td>
                          <td className="px-4 py-1.5">
                            <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] me-2">{l.account_code}</span>
                            <span className="text-[var(--text-primary)]">{l.account_name}</span>
                            {l.dimensions_label && (
                              <span className="block text-xs text-[var(--text-tertiary)] mt-0.5">
                                {l.dimensions_label}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-1.5 text-[var(--text-secondary)] truncate max-w-xs">
                            {l.description || e.description || '—'}
                          </td>
                          <td className="px-4 py-1.5 text-end tabular-nums">
                            {Number(l.debit) > 0 ? formatNumber(l.debit) : '—'}
                          </td>
                          <td className="px-4 py-1.5 text-end tabular-nums">
                            {Number(l.credit) > 0 ? formatNumber(l.credit) : '—'}
                          </td>
                        </tr>
                      ))}
                      <JournalSummaryRow label="جمع این صفحه" totals={page.pageTotal} />
                      <JournalSummaryRow label="جمع تا پایان این صفحه" totals={page.cumulativeTotal} />
                    </tbody>
                  </table>
                </ReportSheet>
              ))}
            </PrintableReportShell>
          )}
        </>
      )}
    </div>
  );
}

function JournalSummaryRow({ label, totals }: { label: string; totals: Record<string, number> }) {
  return (
    <tr className="border-y border-slate-300 bg-slate-50 font-bold">
      <td colSpan={4} className="px-4 py-2 text-end text-xs">{label}</td>
      <td className="px-4 py-2 text-end tabular-nums">{formatNumber(totals.debit ?? 0)}</td>
      <td className="px-4 py-2 text-end tabular-nums">{formatNumber(totals.credit ?? 0)}</td>
    </tr>
  );
}
