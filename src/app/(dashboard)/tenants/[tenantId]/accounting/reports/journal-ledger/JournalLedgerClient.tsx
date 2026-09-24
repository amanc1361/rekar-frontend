'use client';

import { useState, useTransition } from 'react';
import { Alert, Badge } from '@/components/ui';
import { defaultReportFilter, ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { journalLedgerAction } from '@/features/accounting/actions';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, JLRow, Tenant, User } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

const statusLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'default' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  temp: { label: 'موقت', variant: 'warning' },
  final: { label: 'دائم', variant: 'success' },
  voided: { label: 'لغوشده', variant: 'danger' },
};

export function JournalLedgerClient({ tenantId, fiscalYears, tenant }: Props) {
  const [filter, setFilter] = useState<ReportFilterValue>(() => defaultReportFilter(fiscalYears));

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<JLRow[] | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<ReportFilterValue | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await journalLedgerAction(tenantId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
        from_doc: filter.fromDoc ? Number(filter.fromDoc) : undefined,
        to_doc: filter.toDoc ? Number(filter.toDoc) : undefined,
        include_final: filter.includeFinal,
      });
      if (result.status === 'success') {
        setEntries(result.data);
        setAppliedFilter({ ...filter });
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  // چاپ به‌صورت PDFِ تولیدشده روی سرور (Headless Chrome).
  // مرورگرِ مشتری هیچ DOM/کار چاپی نمی‌سازد؛ فقط یک فایل PDF باز می‌شود که
  // نمایشگرِ PDF آن را lazy مدیریت می‌کند — پس در هر حجمی هنگ نمی‌کند.
  const print = () => {
    const f = appliedFilter ?? filter;
    if (!f.fiscalYearId) {
      setError('ابتدا سال مالی را انتخاب کنید.');
      return;
    }
    const fy = fiscalYears.find((y) => y.id === f.fiscalYearId);
    const params = new URLSearchParams();
    params.set('tenantId', tenantId);
    params.set('fiscal_year_id', f.fiscalYearId);
    if (f.fromDate) params.set('from_date', f.fromDate);
    if (f.toDate) params.set('to_date', f.toDate);
    params.set('include_non_final', String(f.includeNonFinal));
    params.set('include_final', String(f.includeFinal));
    const company = tenant?.legal_name || tenant?.name;
    if (company) params.set('company', company);
    const period =
      f.fromDate && f.toDate
        ? `از ${formatIsoJalali(f.fromDate)} تا ${formatIsoJalali(f.toDate)}`
        : fy?.name ?? '';
    if (period) params.set('period', period);
    window.open(`/api/accounting/reports/journal-ledger/print-pdf?${params.toString()}`, '_blank');
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears} showDocRange
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onPrint={print}
        printDisabled={!filter.fiscalYearId}
        pending={pending}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {entries && (
        <>
          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(entries.length)} سند
          </p>

          {entries.length === 0 ? (
            <div className="rounded-md border border-dashed border-[var(--border-primary)] p-12 text-center text-sm text-[var(--text-tertiary)]">
              هیچ سندی در این بازه پیدا نشد
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((e) => (
                <div key={e.entry_id} className="rounded-md border border-[var(--border-primary)] overflow-hidden">
                  {/* header */}
                  <div className="bg-[var(--bg-secondary)] px-4 py-2 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                        #{toFa(e.document_number)}
                      </span>
                      {e.journal_number && (
                        <span className="text-xs text-[var(--text-tertiary)]">
                          روزنامه: {toFa(e.journal_number)}
                        </span>
                      )}
                      <Badge variant={statusLabels[e.status]?.variant ?? 'default'}>
                        {statusLabels[e.status]?.label ?? e.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
                      <span dir="ltr" className="tabular-nums">{formatIsoJalali(e.entry_date)}</span>
                      <span className="tabular-nums">{formatNumber(e.total_debit)}</span>
                    </div>
                  </div>
                  <p className="px-4 py-2 text-sm text-[var(--text-primary)] border-b border-[var(--border-primary)]">
                    {e.description}
                  </p>
                  {/* lines */}
                  <table className="w-full text-sm">
                    <thead className="text-xs text-[var(--text-tertiary)]">
                      <tr className="border-b border-[var(--border-primary)]">
                        <th className="px-4 py-1 text-start w-10">#</th>
                        <th className="px-4 py-1 text-start">سرفصل</th>
                        <th className="px-4 py-1 text-start">شرح</th>
                        <th className="px-4 py-1 text-end w-28">بدهکار</th>
                        <th className="px-4 py-1 text-end w-28">بستانکار</th>
                      </tr>
                    </thead>
                    <tbody>
                      {e.lines.map((l, idx) => (
                        <tr key={idx} className="border-b border-[var(--border-primary)] last:border-0">
                          <td className="px-4 py-1.5 text-xs tabular-nums text-[var(--text-tertiary)]">
                            {toFa(l.line_no)}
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
                            {l.description || '—'}
                          </td>
                          <td className="px-4 py-1.5 text-end tabular-nums">
                            {Number(l.debit) > 0 ? formatNumber(l.debit) : '—'}
                          </td>
                          <td className="px-4 py-1.5 text-end tabular-nums">
                            {Number(l.credit) > 0 ? formatNumber(l.credit) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
