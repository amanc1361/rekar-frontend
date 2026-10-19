'use client';

import { useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { Alert } from '@/components/ui';
import { defaultReportFilter, ReportFilterBar, ReportFilterField, reportSelectClass, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { subsidiaryLedgerAction } from '@/features/accounting/actions';
import { formatDateTime, formatNumber, toFa, cn, formatBalance } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  FiscalYearAccounting, SLReport, LedgerAccount, TafsiliType, Tenant, User,
} from '@/types/api';
import { SubsidiaryLedgerPrintView } from './SubsidiaryLedgerPrintView';

/** نوع تفصیلی: رشته‌ی خالی = همه‌ی انواع */
const typeParam = (v: string) => (v === '' ? null : Number(v));

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tafsiliTypes: TafsiliType[];
  tenant: Tenant | null;
  user: User | null;
};

export function SubsidiaryLedgerClient({ tenantId, fiscalYears, tafsiliTypes, tenant, user }: Props) {
  const [filter, setFilter] = useState<ReportFilterValue>(() => defaultReportFilter(fiscalYears));

  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [dimensionTypeId, setDimensionTypeId] = useState<string>('');

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SLReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<ReportFilterValue | null>(null);
  const [appliedDimensionTypeId, setAppliedDimensionTypeId] = useState('');
  const [printDateTime, setPrintDateTime] = useState('');

  const apply = () => {
    if (!account) return;
    setError(null);
    startTransition(async () => {
      const result = await subsidiaryLedgerAction(tenantId, account.id, typeParam(dimensionTypeId), {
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
        setAppliedDimensionTypeId(dimensionTypeId);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const print = () => {
    if (!account) {
      setError('ابتدا سرفصل و نوع تفصیلی را انتخاب کنید.');
      return;
    }

    if (!report) {
      setError('ابتدا گزارش را با دکمه اعمال بارگذاری کنید.');
      return;
    }

    if (report.groups.length === 0) {
      setError('برای این سرفصل و نوع تفصیلی، ردیفی برای چاپ وجود ندارد.');
      return;
    }

    flushSync(() => {
      setPrintDateTime(formatDateTime(new Date()));
    });
    window.dispatchEvent(new Event('rekar:print-request'));
  };

  const selectedDimensionType = tafsiliTypes.find(
    (dimensionType) => String(dimensionType.id) === (appliedDimensionTypeId || dimensionTypeId)
  ) ?? null;

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears} showDocRange
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onPrint={print}
        printDisabled={pending}
        pending={pending}
      >
        <ReportFilterField className="w-40" label="سرفصل" htmlFor="sl_account">
          <AccountPicker
            tenantId={tenantId}
            value={account}
            onChange={setAccount}
            postableOnly={true}
            placeholder="جستجو سرفصل..."
          />
        </ReportFilterField>
        <ReportFilterField className="w-24" label="نوع تفصیلی" htmlFor="sl_dim">
          <select
            id="sl_dim"
            value={dimensionTypeId}
            onChange={(e) => setDimensionTypeId(e.target.value)}
            className={reportSelectClass}
          >
            {tafsiliTypes.length === 0 && <option value="">— تفصیلی ندارید —</option>}
            {tafsiliTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>{dt.name}</option>
            ))}
          </select>
        </ReportFilterField>
      </ReportFilterBar>

      {!account && (
        <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
          ابتدا سرفصل و نوع تفصیلی را انتخاب کنید
        </div>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {account && report && (
        <>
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
            <div className="space-y-4">
              {report.groups.map((group) => (
                <div key={group.group_key} className="rounded-md border border-[var(--border-primary)] overflow-hidden">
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

                  <table className="w-full text-sm">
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
                      {group.rows.map((r, idx) => (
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
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          {report.groups.length > 0 && (
            <SubsidiaryLedgerPrintView
              report={report}
              account={account}
              dimensionType={selectedDimensionType}
              filter={appliedFilter ?? filter}
              fiscalYears={fiscalYears}
              tenant={tenant}
              user={user}
              printDateTime={printDateTime}
            />
          )}
        </>
      )}
    </div>
  );
}
