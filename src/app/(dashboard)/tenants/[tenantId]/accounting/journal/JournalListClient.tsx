'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Copy, FileText, Layers, Printer, Search, Trash2 } from 'lucide-react';
import {
  Badge, Button, Input,
} from '@/components/ui';
import { amountToPersianWords, cn, formatNumber, toFa } from '@/lib/utils';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';
import { AggregationDialog } from '@/features/accounting/components/AggregationDialog';
import { CopyJournalDialog } from '@/features/accounting/components/CopyJournalDialog';
import { deleteJournalAction, getJournalAction, listAccountsAction } from '@/features/accounting/actions';
import type { JournalEntry, FiscalYearAccounting, LedgerAccount, Tenant } from '@/types/api';

type Props = {
  tenantId: string;
  initialEntries: JournalEntry[];
  fiscalYears: FiscalYearAccounting[];
  tenant?: Tenant | null;
  initialFilters: { status: string; q: string; fy: string; sortBy?: string; sortDir?: string };
};

const statusLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'default' | 'danger' }> = {
  draft: { label: 'پیش نویس', variant: 'default' },
  temp: { label: 'موقت', variant: 'warning' },
  final: { label: 'دائم', variant: 'success' },
  voided: { label: 'لغوشده', variant: 'danger' },
};

type JournalLineWithAccount = JournalEntry['lines'][number] & {
  account_code?: string;
  account_name?: string;
};

function getAccountLabel(
  line: JournalLineWithAccount,
  accountsById: Record<string, LedgerAccount>,
): { code?: string; name: string; fallback: boolean } {
  const account = accountsById[line.account_id];
  const code = line.account_code ?? account?.code;
  const name = line.account_name ?? account?.name;

  if (name) return { code, name, fallback: false };
  return { name: line.account_id, fallback: true };
}

function renderLineDimensionSubtitle(line: JournalLineWithAccount): string {
  if (line.dimensions.length === 0) return '';
  return line.dimensions.map((dimension) => dimension.floating_sub_name).join('، ');
}

export function JournalListClient({
  tenantId, initialEntries, fiscalYears, tenant = null, initialFilters,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialFilters.q);
  const [status, setStatus] = useState(initialFilters.status);
  const [fy, setFy] = useState(initialFilters.fy);
  const sortBy = initialFilters.sortBy || 'document_number';
  const sortDir = initialFilters.sortDir || 'asc';

  const applySort = (col: 'document_number' | 'entry_date') => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (status) params.set('status', status);
    if (fy) params.set('fy', fy);
    params.set('sort_by', col);
    // اگر روی همان ستون کلیک شد، جهت را برعکس کن
    const newDir = sortBy === col && sortDir === 'asc' ? 'desc' : 'asc';
    params.set('sort_dir', newDir);
    router.push(`/tenants/${tenantId}/accounting/journal?${params.toString()}`);
  };

  const sortArrow = (col: string) => {
    if (sortBy !== col) return '↕';
    return sortDir === 'asc' ? '↑' : '↓';
  };
  const [showAggregationDialog, setShowAggregationDialog] = useState(false);
  const [copyEntry, setCopyEntry] = useState<JournalEntry | null>(null);
  const [printEntry, setPrintEntry] = useState<JournalEntry | null>(null);
  const [printAccountsById, setPrintAccountsById] = useState<Record<string, LedgerAccount>>({});
  const [printingEntryId, setPrintingEntryId] = useState<string | null>(null);
  const [printDate, setPrintDate] = useState('');
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || 'نام رسمی ثبت نشده';
  const tenantIdentifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');
  const printEntries = printEntry ? [printEntry] : [];
  const printTotal = printEntries.reduce((sum, entry) => sum + (Number(entry.total_debit) || 0), 0);

  const formatJalaliDate = (isoDate: string): string => {
    const jalaliDate = isoToJalali(isoDate);
    return jalaliDate ? formatJalali(jalaliDate) : toFa(isoDate);
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (status) params.set('status', status);
    if (fy) params.set('fy', fy);
    if (sortBy !== 'document_number') params.set('sort_by', sortBy);
    if (sortDir !== 'asc') params.set('sort_dir', sortDir);
    router.push(`/tenants/${tenantId}/accounting/journal?${params.toString()}`);
  };

  const handlePrint = async (entry: JournalEntry) => {
    setPrintingEntryId(entry.id);
    try {
      const [entryResult, accountsResult] = await Promise.all([
        getJournalAction(tenantId, entry.id),
        Object.keys(printAccountsById).length === 0
          ? listAccountsAction(tenantId)
          : Promise.resolve({ status: 'success' as const, data: Object.values(printAccountsById) }),
      ]);

      if (entryResult.status === 'error') {
        alert(entryResult.message ?? 'خطا در دریافت جزئیات سند برای چاپ');
        return;
      }

      if (accountsResult.status === 'success') {
        setPrintAccountsById(
          Object.fromEntries(accountsResult.data.map((account) => [account.id, account]))
        );
      }

      setPrintEntry(entryResult.data);
      setPrintDate(new Date().toLocaleDateString('fa-IR'));
      window.setTimeout(() => window.print(), 0);
    } finally {
      setPrintingEntryId(null);
    }
  };

  const handleDelete = async (entry: JournalEntry) => {
    if (!await confirmAction('این سند پیش نویس حذف خواهد شد. مطمئنید؟')) return;
    startTransition(async () => {
      const result = await deleteJournalAction(tenantId, entry.id);
      if (result.status === 'error') {
        alert(result.message ?? 'خطا در حذف سند');
        return;
      }
      router.refresh();
    });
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
            --debit: #2451a8; --credit: #15803d;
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
          .voucher-sheet { width: 210mm; min-height: 297mm; margin: 0; padding: 14mm 12mm 12mm; display: flex; flex-direction: column; background: #fff; }
          .voucher-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
          .voucher-brand { display: flex; align-items: center; gap: 12px; }
          .voucher-logo { width: 44px; height: 44px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
          .voucher-brand-name { font-size: 18px; font-weight: 800; color: var(--ink); }
          .voucher-brand-sub { font-size: 10.5px; color: var(--ink3); margin-top: 3px; font-weight: 500; }
          .voucher-title { text-align: center; padding: 4px 18px; }
          .voucher-title h1 { font-size: 22px; font-weight: 800; color: var(--ink); line-height: 1.1; margin: 0; }
          .voucher-corner { text-align: left; direction: ltr; font-feature-settings: "tnum"; }
          .voucher-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
          .voucher-corner .val { font-size: 20px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; }
          .voucher-meta { margin-top: 16px; display: grid; grid-template-columns: repeat(3, 1fr); }
          .voucher-meta-cell { padding: 8px 14px; border-left: 1px solid var(--line); }
          .voucher-meta-cell:last-child { border-left: none; padding-left: 0; }
          .voucher-meta-cell:first-child { padding-right: 0; }
          .voucher-meta-cell .k { font-size: 10.5px; color: var(--ink3); font-weight: 600; margin-bottom: 4px; }
          .voucher-meta-cell .v { font-size: 13px; font-weight: 700; color: var(--ink); }
          .voucher-pill { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #dcfce7; color: #15803d; }
          .voucher-narration { margin-top: 14px; padding: 10px 0; display: flex; gap: 10px; align-items: baseline; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
          .voucher-narration .k { font-size: 11px; color: var(--ink3); font-weight: 700; flex-shrink: 0; }
          .voucher-narration .v { font-size: 12.5px; color: var(--ink); line-height: 1.7; }
          .voucher-entries { margin-top: 14px; width: 100%; border-collapse: collapse; font-size: 12px; page-break-inside: auto; }
          .voucher-entries thead { display: table-header-group; }
          .voucher-entries tfoot { display: table-footer-group; }
          .voucher-entries tr { page-break-inside: avoid; break-inside: avoid; }
          .voucher-entries th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 11px; padding: 9px 8px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
          .voucher-entries td { padding: 10px 8px; border-bottom: 1px solid var(--line2); vertical-align: middle; color: var(--ink); }
          .voucher-entries .num { text-align: center; color: var(--ink3); font-weight: 600; width: 32px; }
          .voucher-entries .code { text-align: center; color: var(--ink2); width: 70px; font-weight: 600; font-feature-settings: "tnum"; }
          .voucher-entries .acc { font-weight: 700; width: 26%; }
          .voucher-entries .sub-acc { font-size: 10.5px; color: var(--ink3); font-weight: 500; margin-top: 2px; }
          .voucher-entries .desc { color: var(--ink2); font-size: 11.5px; }
          .voucher-entries .amt { text-align: left; font-weight: 700; width: 90px; padding-left: 12px; font-feature-settings: "tnum"; }
          .voucher-entries .amt.d { color: var(--debit); }
          .voucher-entries .amt.c { color: var(--credit); }
          .voucher-entries .amt.zero { color: var(--ink3); font-weight: 400; text-align: center; direction: rtl; padding-left: 3px; padding-right: 3px; }
          .voucher-entries tfoot td { border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); background: var(--soft); padding: 11px 8px; font-weight: 800; font-size: 13px; }
          .voucher-entries tfoot .lbl { text-align: right; padding-right: 12px; }
          .voucher-words { margin-top: 14px; display: flex; gap: 12px; align-items: baseline; padding: 8px 0; }
          .voucher-words .k { font-size: 11px; font-weight: 700; color: var(--ink3); flex-shrink: 0; }
          .voucher-words .v { font-size: 13.5px; font-weight: 700; color: var(--ink); padding: 4px 14px; border: 1px dashed var(--ink2); border-radius: 6px; flex: 1; }
          .voucher-spacer { flex: 1; min-height: 24px; }
          .voucher-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-top: 14px; break-inside: avoid; page-break-inside: avoid; }
          .voucher-sig { text-align: center; position: relative; }
          .voucher-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
          .voucher-sig .name { font-size: 11px; color: var(--ink2); font-weight: 600; margin-bottom: 4px; min-height: 14px; }
          .voucher-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink3); font-weight: 500; }
          .voucher-foot { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink3); font-weight: 500; }
          .voucher-foot .left { display: flex; gap: 14px; }
          .voucher-foot b { color: var(--ink2); font-weight: 700; }
          .journal-list-sheet { display: none !important; }
        }
      `}</style>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            iconStart={<Search size={16} />}
            placeholder="جستجو در شماره سند، شرح سند، شرح ردیف، عطف..."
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
            <option value="">همه وضعیت ها</option>
            <option value="draft">پیش نویس</option>
            <option value="temp">موقت</option>
            <option value="final">دائم</option>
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
              <option value="">همه سال ها</option>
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

        {copyEntry && (
          <CopyJournalDialog
            tenantId={tenantId}
            source={copyEntry}
            fiscalYears={fiscalYears}
            onClose={() => setCopyEntry(null)}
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
          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-20">
                    <button type="button" onClick={() => applySort('document_number')} className="inline-flex items-center gap-1 hover:text-[var(--accent)]">
                      شماره <span className="text-[10px]">{sortArrow('document_number')}</span>
                    </button>
                  </th>
                  <th className="px-3 py-2 text-start w-28">
                    <button type="button" onClick={() => applySort('entry_date')} className="inline-flex items-center gap-1 hover:text-[var(--accent)]">
                      تاریخ <span className="text-[10px]">{sortArrow('entry_date')}</span>
                    </button>
                  </th>
                  <th className="px-3 py-2 text-start">شرح</th>
                  <th className="px-3 py-2 text-start w-20">وضعیت</th>
                  <th className="px-3 py-2 text-end w-32">جمع</th>
                  <th className="px-3 py-2 text-end w-32" aria-label="اقدامات" />
                </tr>
              </thead>
              <tbody>
                {initialEntries.map((entry, index) => {
                  const entryStatus = statusLabels[entry.status] ?? statusLabels.draft;
                  const href = `/tenants/${tenantId}/accounting/journal/${entry.id}`;

                  return (
                    <tr
                      key={entry.id}
                      className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]"
                    >
                      <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                        <Link href={href} className="block">
                          {toFa(entry.document_number)}
                          {entry.journal_number && (
                            <span className="block text-[var(--text-tertiary)]">
                              ر:{toFa(entry.journal_number)}
                            </span>
                          )}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)] tabular-nums">
                        <Link href={href} className="block">
                          {formatJalaliDate(entry.entry_date)}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[var(--text-primary)]">
                        <Link href={href} className="block truncate">
                          {entry.description}
                        </Link>
                      </td>
                      <td className="px-3 py-2">
                        <Link href={href} className="block">
                          <Badge
                            variant={entryStatus.variant}
                            className={cn(
                              'min-w-16 justify-center px-2 py-0.5 leading-5',
                              entry.status === 'draft' &&
                                'bg-slate-50 text-slate-700 border-slate-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.65)] dark:bg-slate-900/45 dark:text-slate-200 dark:border-slate-700'
                            )}
                          >
                            {entryStatus.label}
                          </Badge>
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--text-secondary)]">
                        <Link href={href} className="block">
                          {formatNumber(entry.total_debit)}
                        </Link>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 px-0"
                            title="چاپ"
                            aria-label="چاپ"
                            onClick={() => handlePrint(entry)}
                            disabled={printingEntryId === entry.id}
                          >
                            <Printer size={14} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 px-0"
                            title="کپی"
                            aria-label="کپی"
                            onClick={() => setCopyEntry(entry)}
                            disabled={pending}
                          >
                            <Copy size={14} />
                          </Button>
                          {entry.status === 'draft' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 px-0 text-[var(--danger)]"
                              title="حذف"
                              aria-label="حذف"
                              onClick={() => handleDelete(entry)}
                              disabled={pending}
                            >
                              <Trash2 size={14} />
                            </Button>
                          )}
                        </div>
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
        {printEntry && (
          <div className="voucher-sheet">
            <div className="voucher-head">
              <div className="voucher-brand">
                <div className="voucher-logo">{tenantInitial}</div>
                <div>
                  <div className="voucher-brand-name">{tenantName}</div>
                  <div className="voucher-brand-sub">
                    {tenantOfficialName}
                    {tenantIdentifiers ? ` · ${tenantIdentifiers}` : ''}
                  </div>
                </div>
              </div>

              <div className="voucher-title">
                <h1>سند حسابداری</h1>
              </div>

              <div className="voucher-corner">
                <div className="lbl">شماره سند</div>
                <div className="val">SV-{toFa(printEntry.document_number)}</div>
              </div>
            </div>

            <div className="voucher-meta">
              <div className="voucher-meta-cell">
                <div className="k">تاریخ ثبت</div>
                <div className="v">{formatJalaliDate(printEntry.entry_date)}</div>
              </div>
              <div className="voucher-meta-cell">
                <div className="k">شماره عطف</div>
                <div className="v">{printEntry.reference_number || '—'}</div>
              </div>
              <div className="voucher-meta-cell">
                <div className="k">وضعیت سند</div>
                <div className="v">
                  <span className="voucher-pill">
                    {(statusLabels[printEntry.status] ?? statusLabels.draft).label}
                  </span>
                </div>
              </div>
            </div>

            <div className="voucher-narration">
              <span className="k">شرح کلی:</span>
              <span className="v">{printEntry.description || '—'}</span>
            </div>

            <table className="voucher-entries">
              <colgroup>
                <col style={{ width: '4%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '24%' }} />
                <col style={{ width: '27%' }} />
                <col style={{ width: '18%' }} />
                <col style={{ width: '18%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>ردیف</th>
                  <th>کد حساب</th>
                  <th>نام حساب</th>
                  <th>شرح ردیف</th>
                  <th>بدهکار (ریال)</th>
                  <th>بستانکار (ریال)</th>
                </tr>
              </thead>
              <tbody>
                {printEntry.lines.map((line) => {
                  const accountLabel = getAccountLabel(line, printAccountsById);

                  return (
                    <tr key={line.id}>
                      <td className="num">{toFa(line.line_no)}</td>
                      <td className="code">{accountLabel.code ? toFa(accountLabel.code) : '—'}</td>
                      <td className="acc">
                        {accountLabel.name}
                        {renderLineDimensionSubtitle(line) && (
                          <div className="sub-acc">{renderLineDimensionSubtitle(line)}</div>
                        )}
                      </td>
                      <td className="desc">{line.description || '—'}</td>
                      <td className={Number(line.debit) > 0 ? 'amt d' : 'amt zero'}>
                        {Number(line.debit) > 0 ? formatNumber(line.debit) : '—'}
                      </td>
                      <td className={Number(line.credit) > 0 ? 'amt c' : 'amt zero'}>
                        {Number(line.credit) > 0 ? formatNumber(line.credit) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="lbl">جمع کل سند</td>
                  <td className="amt d">{formatNumber(printEntry.total_debit)}</td>
                  <td className="amt c">{formatNumber(printEntry.total_credit)}</td>
                </tr>
              </tfoot>
            </table>

            <div className="voucher-words">
              <span className="k">مبلغ به حروف:</span>
              <span className="v">{amountToPersianWords(Number(printEntry.total_debit) || 0)}</span>
            </div>

            <div className="voucher-spacer" />

            <div className="voucher-signatures">
              <div className="voucher-sig">
                <div className="role">تنظیم کننده</div>
                <div className="name">&nbsp;</div>
                <div className="line">امضاء و تاریخ</div>
              </div>
              <div className="voucher-sig">
                <div className="role">مدیر مالی</div>
                <div className="name">&nbsp;</div>
                <div className="line">امضاء و تاریخ</div>
              </div>
              <div className="voucher-sig">
                <div className="role">مدیرعامل</div>
                <div className="name">&nbsp;</div>
                <div className="line">امضاء و تاریخ</div>
              </div>
            </div>

            <div className="voucher-foot">
              <div className="left">
                <span><b>شماره سند:</b> SV-{toFa(printEntry.document_number)}</span>
                <span><b>چاپ:</b> {toFa(printDate || '—')}</span>
              </div>
              <div>ریکار · نرم افزار جامع حسابداری</div>
            </div>
          </div>
        )}
        <div className="journal-list-sheet">
          <div className="journal-list-head">
            <div className="journal-list-brand">
              <div className="journal-list-logo">{tenantInitial}</div>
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
              <div className="v">{toFa(printDate || '-')}</div>
            </div>
            <div className="journal-list-meta-cell">
              <div className="k">تعداد اسناد</div>
              <div className="v">{toFa(printEntries.length)}</div>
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
              {printEntries.map((entry, index) => {
                const entryStatus = statusLabels[entry.status] ?? statusLabels.draft;
                return (
                  <tr key={entry.id}>
                    <td className="num">{toFa(index + 1)}</td>
                    <td className="num">{formatJalaliDate(entry.entry_date)}</td>
                    <td>{entry.description || '-'}</td>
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
            <span>ریکار - نرم افزار جامع حسابداری</span>
            <span>{toFa(printEntries.length)} سند</span>
          </div>
        </div>
      </section>
    </>
  );
}
