'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { Alert } from '@/components/ui';
import { ExportButton } from '@/components/reports/ExportButton';
import {
  defaultReportFilter,
  ReportFilterBar, ReportFilterField, reportSelectClass,
  type ReportFilterValue,
} from '@/features/accounting/components/ReportFilterBar';
import { floatingSubLedgerAction } from '@/features/accounting/actions';
import { listTafsilisAction } from '@/features/accounting/actions/tafsili';
import { formatDateTime, formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, FSLReport, Tafsili, TafsiliType, Tenant } from '@/types/api';
import { fullTafsiliCode } from '@/types/api';
import { FloatingSubLedgerPrintView } from './FloatingSubLedgerPrintView';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tafsiliTypes: TafsiliType[];
  tenant: Tenant | null;
};

export function FloatingSubLedgerClient({ tenantId, fiscalYears, tafsiliTypes, tenant }: Props) {
  const [filter, setFilter] = useState<ReportFilterValue>(() => defaultReportFilter(fiscalYears));

  const [dimensionTypeId, setDimensionTypeId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [subs, setSubs] = useState<Tafsili[]>([]);
  const [subId, setSubId] = useState('');

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<FSLReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<ReportFilterValue | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  // بارگذاری تفصیلی‌ها بر اساس نوع (خالی = همه) + جستجو (با debounce سبک)
  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await listTafsilisAction(tenantId, {
        tafsiliType: dimensionTypeId === '' ? undefined : Number(dimensionTypeId),
        q: search || undefined,
        limit: 200,
      });
      if (res.status === 'success') setSubs(res.data);
    }, 300);
    return () => clearTimeout(t);
  }, [tenantId, dimensionTypeId, search]);

  const apply = () => {
    if (!subId) {
      setError('ابتدا یک تفصیل را انتخاب کنید.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await floatingSubLedgerAction(tenantId, subId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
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

  const print = () => {
    if (!report) {
      setError('ابتدا گزارش را با دکمه اعمال بارگذاری کنید.');
      return;
    }

    flushSync(() => {
      setPrintDateTime(formatDateTime(new Date()));
    });
    window.dispatchEvent(new Event('rekar:print-request')); // قالب واحد چاپ
  };

  const csv = useMemo(() => {
    if (!report) return null;
    return {
      filename: `کارت-تفصیل-${report.sub_code}`,
      headers: ['ردیف', 'تاریخ', 'شماره سند', 'کد حساب', 'نام حساب', 'شرح', 'بدهکار', 'بستانکار', 'مانده'],
      rows: report.rows.map((r, i) => [
        i + 1,
        formatIsoJalali(r.entry_date),
        r.document_number,
        r.account_code,
        r.account_name,
        r.line_description || r.entry_description,
        r.debit,
        r.credit,
        r.running_balance,
      ]),
      totals: [
        ['', '', '', '', '', 'مانده ابتدای دوره', '', '', report.opening_balance],
        ['', '', '', '', '', 'جمع کل', report.total_debit, report.total_credit, report.closing_balance],
      ],
    };
  }, [report]);

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onPrint={print}
        printDisabled={!report || pending}
        pending={pending}
      >
        <ReportFilterField className="w-28" label="نوع تفصیلی" htmlFor="fsl_dim">
          <select
            id="fsl_dim"
            value={dimensionTypeId}
            onChange={(e) => {
              setDimensionTypeId(e.target.value);
              setSubId('');
            }}
            className={reportSelectClass}
          >
            <option value="">همه‌ی انواع</option>
            {tafsiliTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>{dt.name}</option>
            ))}
          </select>
        </ReportFilterField>

        <ReportFilterField className="w-20" label="جستجو" htmlFor="fsl_search">
          <input
            id="fsl_search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="کد یا نام..."
            className={cn(reportSelectClass, 'px-2')}
          />
        </ReportFilterField>

        <ReportFilterField className="w-44" label="تفصیل" htmlFor="fsl_sub">
          <select
            id="fsl_sub"
            value={subId}
            onChange={(e) => setSubId(e.target.value)}
            className={reportSelectClass}
          >
            <option value="">— انتخاب تفصیل —</option>
            {subs.map((s) => (
              <option key={s.id} value={s.id}>{fullTafsiliCode(s.moen_code, s.code)} — {s.name}</option>
            ))}
          </select>
        </ReportFilterField>
      </ReportFilterBar>

      {error && <Alert variant="danger">{error}</Alert>}

      {!report && (
        <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
          یک تفصیل را انتخاب و دکمه‌ی «اعمال» را بزنید
        </div>
      )}

      {report && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-[var(--text-secondary)]">
              <span className="font-mono text-xs text-[var(--text-tertiary)]">{report.sub_code}</span>{' '}
              <span className="font-medium text-[var(--text-primary)]">{report.sub_name}</span>
              {report.dimension_type && (
                <span className="text-[var(--text-tertiary)]"> ({report.dimension_type})</span>
              )}
              {' — '}
              <span className="tabular-nums">{toFa(report.rows.length)}</span> ردیف
            </p>
            {csv && <ExportButton {...csv} />}
          </div>

          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)] border-b border-[var(--border-primary)]">
                <tr>
                  <th className="px-3 py-2 text-start w-10">#</th>
                  <th className="px-3 py-2 text-start w-28">تاریخ</th>
                  <th className="px-3 py-2 text-start w-20">سند</th>
                  <th className="px-3 py-2 text-start">حساب</th>
                  <th className="px-3 py-2 text-start">شرح</th>
                  <th className="px-3 py-2 text-end w-28">بدهکار</th>
                  <th className="px-3 py-2 text-end w-28">بستانکار</th>
                  <th className="px-3 py-2 text-end w-32">مانده</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
                  <td className="px-3 py-1.5 text-[var(--text-tertiary)]" colSpan={7}>مانده ابتدای دوره</td>
                  <td className="px-3 py-1.5 text-end tabular-nums font-medium">{formatNumber(report.opening_balance)}</td>
                </tr>
                {report.rows.map((r, idx) => (
                  <tr key={idx} className="border-b border-[var(--border-primary)] last:border-0">
                    <td className="px-3 py-1.5 text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(idx + 1)}</td>
                    <td className="px-3 py-1.5 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">{formatIsoJalali(r.entry_date)}</td>
                    <td className="px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">#{toFa(r.document_number)}</td>
                    <td className="px-3 py-1.5">
                      <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] me-2">{r.account_code}</span>
                      <span className="text-[var(--text-primary)]">{r.account_name}</span>
                    </td>
                    <td className="px-3 py-1.5 text-[var(--text-secondary)]">{r.line_description || r.entry_description}</td>
                    <td className="px-3 py-1.5 text-end tabular-nums">{Number(r.debit) > 0 ? formatNumber(r.debit) : '—'}</td>
                    <td className="px-3 py-1.5 text-end tabular-nums">{Number(r.credit) > 0 ? formatNumber(r.credit) : '—'}</td>
                    <td className="px-3 py-1.5 text-end tabular-nums text-[var(--text-primary)]">{formatNumber(r.running_balance)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-medium">
                  <td className="px-3 py-2" colSpan={5}>جمع کل / مانده پایان دوره</td>
                  <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_debit)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_credit)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.closing_balance)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <FloatingSubLedgerPrintView
            report={report}
            filter={appliedFilter ?? filter}
            fiscalYears={fiscalYears}
            tenant={tenant}
            printDateTime={printDateTime}
          />
        </>
      )}
    </div>
  );
}
