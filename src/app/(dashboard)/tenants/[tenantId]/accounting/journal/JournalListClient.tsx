'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, FileText, Layers, Printer } from 'lucide-react';
import {
  Badge, Button, Input,
} from '@/components/ui';
import { amountToPersianWords, cn, formatNumber, toFa } from '@/lib/utils';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';
import { AggregationDialog } from '@/features/accounting/components/AggregationDialog';
import type { JournalEntry, FiscalYearAccounting, Tenant } from '@/types/api';

type Props = {
  tenantId: string;
  initialEntries: JournalEntry[];
  fiscalYears: FiscalYearAccounting[];
  tenant?: Tenant | null;
  initialFilters: { status: string; q: string; fy: string };
};

const statusLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'default' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  temp: { label: 'موقت', variant: 'warning' },
  final: { label: 'قطعی', variant: 'success' },
  voided: { label: 'باطل', variant: 'danger' },
};

export function JournalListClient({
  tenantId, initialEntries, fiscalYears, tenant = null, initialFilters,
}: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(initialFilters.q);
  const [status, setStatus] = useState(initialFilters.status);
  const [fy, setFy] = useState(initialFilters.fy);
  const [showAggregationDialog, setShowAggregationDialog] = useState(false);
  const [printDate, setPrintDate] = useState('');
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantOfficialName = tenant?.legal_name?.trim() || 'نام رسمی ثبت نشده';
  const printTotal = initialEntries.reduce((sum, entry) => sum + (Number(entry.total_debit) || 0), 0);

  const formatJalaliDate = (isoDate: string): string => {
    const jalaliDate = isoToJalali(isoDate);
    return jalaliDate ? formatJalali(jalaliDate) : toFa(isoDate);
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (status) params.set('status', status);
    if (fy) params.set('fy', fy);
    router.push(`/tenants/${tenantId}/accounting/journal?${params.toString()}`);
  };

  const handlePrint = () => {
    setPrintDate(new Date().toLocaleDateString('fa-IR'));
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <>
    <style>{`
      .journal-list-print { display: none; }
      @media print {
        body * { visibility: hidden !important; }
        .journal-list-print, .journal-list-print * { visibility: visible !important; }
        @page { size: A4; margin: 0; }
        body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .journal-list-print {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #2451a8; --soft: #f7f9fc;
          display: block !important; position: absolute; inset: 0; background: #fff;
          color: var(--ink); direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif;
        }
        .journal-list-sheet { width: 210mm; min-height: 297mm; margin: 0; padding: 14mm 12mm 12mm; display: flex; flex-direction: column; background: #fff; }
        .journal-list-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
        .journal-list-brand { display: flex; align-items: center; gap: 12px; }
        .journal-list-logo { width: 44px; height: 44px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .journal-list-brand-name { font-size: 18px; font-weight: 800; color: var(--ink); }
        .journal-list-brand-sub { font-size: 10.5px; color: var(--ink3); margin-top: 3px; font-weight: 500; }
        .journal-list-title { text-align: center; padding: 4px 18px; }
        .journal-list-title h1 { font-size: 22px; font-weight: 800; color: var(--ink); line-height: 1.1; margin: 0; }
        .journal-list-meta { margin-top: 16px; display: grid; grid-template-columns: repeat(3, 1fr); }
        .journal-list-meta-cell { padding: 8px 14px; border-left: 1px solid var(--line); }
        .journal-list-meta-cell:last-child { border-left: none; padding-left: 0; }
        .journal-list-meta-cell:first-child { padding-right: 0; }
        .journal-list-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 600; margin-bottom: 4px; }
        .journal-list-meta-cell .v { font-size: 13px; font-weight: 700; color: var(--ink); }
        .journal-list-table { margin-top: 14px; width: 100%; border-collapse: collapse; font-size: 12px; }
        .journal-list-table thead { display: table-header-group; }
        .journal-list-table tr { page-break-inside: avoid; break-inside: avoid; }
        .journal-list-table th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 11px; padding: 9px 8px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
        .journal-list-table td { padding: 10px 8px; border-bottom: 1px solid var(--line2); vertical-align: middle; color: var(--ink); }
        .journal-list-table .num { text-align: center; color: var(--ink3); font-weight: 600; }
        .journal-list-table .amount { text-align: left; font-weight: 700; font-feature-settings: "tnum"; }
        .journal-list-table tfoot td { border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); background: var(--soft); padding: 11px 8px; font-weight: 800; font-size: 13px; }
        .journal-list-words { margin-top: 14px; display: flex; gap: 12px; align-items: baseline; padding: 8px 0; }
        .journal-list-words .k { font-size: 11px; font-weight: 700; color: var(--ink3); flex-shrink: 0; }
        .journal-list-words .v { font-size: 13.5px; font-weight: 700; color: var(--ink); padding: 4px 14px; border: 1px dashed var(--ink2); border-radius: 6px; flex: 1; }
        .journal-list-spacer { flex: 1; min-height: 24px; }
        .journal-list-foot { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
      }
    `}</style>
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          iconStart={<Search size={16} />}
          placeholder="جستجو در شرح یا شماره عطف..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          className="max-w-xs"
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={cn(
            'h-10 rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
            'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
          )}
        >
          <option value="">همه وضعیت‌ها</option>
          <option value="draft">پیش‌نویس</option>
          <option value="temp">موقت</option>
          <option value="final">قطعی</option>
          <option value="voided">باطل</option>
        </select>

        {fiscalYears.length > 1 && (
          <select
            value={fy}
            onChange={(e) => setFy(e.target.value)}
            className={cn(
              'h-10 rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
              'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
            )}
          >
            <option value="">همه سال‌ها</option>
            {fiscalYears.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        )}

        <Button variant="outline" size="sm" onClick={applyFilters}>
          اعمال فیلتر
        </Button>

        <Button
          variant="outline"
          size="sm"
          iconStart={<Printer size={14} />}
          onClick={handlePrint}
          disabled={initialEntries.length === 0}
        >
          چاپ
        </Button>

        <Button
          variant="outline"
          size="sm"
          iconStart={<Layers size={14} />}
          onClick={() => setShowAggregationDialog(true)}
          disabled={fiscalYears.length === 0}
          className="ms-auto"
        >
          ادغام اسناد
        </Button>
      </div>

      {showAggregationDialog && (
        <AggregationDialog
          tenantId={tenantId}
          fiscalYears={fiscalYears}
          onClose={() => setShowAggregationDialog(false)}
        />
      )}

      {initialEntries.length === 0 ? (
        <div className="text-center py-16 rounded-lg border border-dashed border-[var(--border-primary)]">
          <FileText size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هیچ سندی یافت نشد
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">شماره</th>
                <th className="px-3 py-2 text-start w-28">تاریخ</th>
                <th className="px-3 py-2 text-start">شرح</th>
                <th className="px-3 py-2 text-start w-20">وضعیت</th>
                <th className="px-3 py-2 text-end w-32">جمع</th>
              </tr>
            </thead>
            <tbody>
              {initialEntries.map((e) => {
                const s = statusLabels[e.status] ?? statusLabels.draft;
                return (
                  <tr
                    key={e.id}
                    className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)] cursor-pointer"
                  >
                    <td colSpan={5} className="p-0">
                      <Link
                        href={`/tenants/${tenantId}/accounting/journal/${e.id}`}
                        className="grid grid-cols-[80px_112px_1fr_80px_128px] items-center gap-0 p-0"
                      >
                        <span className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                          #{toFa(e.document_number)}
                          {e.journal_number && (
                            <span className="block text-[var(--text-tertiary)]">
                              ر:{toFa(e.journal_number)}
                            </span>
                          )}
                        </span>
                        <span className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums" dir="ltr">
                          {formatJalaliDate(e.entry_date)}
                        </span>
                        <span className="px-3 py-2 text-[var(--text-primary)] truncate">
                          {e.description}
                        </span>
                        <span className="px-3 py-2">
                          <Badge variant={s.variant}>{s.label}</Badge>
                        </span>
                        <span className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                          {formatNumber(e.total_debit)}
                        </span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-[var(--text-tertiary)]">
        {toFa(initialEntries.length)} سند
      </p>
    </div>
    <section className="journal-list-print" aria-hidden="true">
      <div className="journal-list-sheet">
        <div className="journal-list-head">
          <div className="journal-list-brand">
            <div className="journal-list-logo">ر</div>
            <div>
              <div className="journal-list-brand-name">{tenantName}</div>
              <div className="journal-list-brand-sub">{tenantOfficialName}</div>
            </div>
          </div>
          <div className="journal-list-title">
            <h1>فهرست اسناد حسابداری</h1>
          </div>
          <div />
        </div>

        <div className="journal-list-meta">
          <div className="journal-list-meta-cell">
            <div className="k">تاریخ چاپ</div>
            <div className="v">{toFa(printDate || '—')}</div>
          </div>
          <div className="journal-list-meta-cell">
            <div className="k">تعداد اسناد</div>
            <div className="v">{toFa(initialEntries.length)}</div>
          </div>
          <div className="journal-list-meta-cell">
            <div className="k">جمع بدهکار</div>
            <div className="v">{formatNumber(printTotal)}</div>
          </div>
        </div>

        <table className="journal-list-table">
          <thead>
            <tr>
              <th>شماره</th>
              <th>تاریخ</th>
              <th>شرح</th>
              <th>وضعیت</th>
              <th>جمع بدهکار</th>
            </tr>
          </thead>
          <tbody>
            {initialEntries.map((entry) => {
              const entryStatus = statusLabels[entry.status] ?? statusLabels.draft;
              return (
                <tr key={entry.id}>
                  <td className="num">#{toFa(entry.document_number)}</td>
                  <td className="num">{formatJalaliDate(entry.entry_date)}</td>
                  <td>{entry.description || '—'}</td>
                  <td className="num">{entryStatus.label}</td>
                  <td className="amount">{formatNumber(entry.total_debit)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4}>جمع کل</td>
              <td className="amount">{formatNumber(printTotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="journal-list-words">
          <span className="k">جمع به حروف:</span>
          <span className="v">{amountToPersianWords(printTotal)}</span>
        </div>

        <div className="journal-list-spacer" />
        <div className="journal-list-foot">
          <span>ریکار · نرم افزار جامع حسابداری</span>
          <span>{toFa(initialEntries.length)} سند</span>
        </div>
      </div>
    </section>
    </>
  );
}
