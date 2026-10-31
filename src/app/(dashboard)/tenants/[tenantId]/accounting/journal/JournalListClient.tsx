'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { Fragment, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCheck, Copy, FileText, Layers, Printer, Search, Trash2, X } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  Select,
  TableToolbar,
  type DataTableColumn,
} from '@/components/ui';
import { amountToPersianWords, cn, formatNumber, toFa } from '@/lib/utils';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';
import { AggregationDialog } from '@/features/accounting/components/AggregationDialog';
import { CopyJournalDialog } from '@/features/accounting/components/CopyJournalDialog';
import { deleteJournalAction, getJournalAction, listAccountsAction } from '@/features/accounting/actions';
import { bulkPromoteJournalsAction } from '@/features/accounting/actions/journal';
import { bulkDeleteJournalsAction } from '@/features/accounting/actions/soft_delete';
import { autoVoucherWarning, confirmAutoVoucher, isAutoVoucher } from '@/features/accounting/components/autoVoucher';
import { loadPrintAttachments, type PrintAttachment } from '@/features/accounting/print/loadPrintAttachments';
import type { JournalEntry, FiscalYearAccounting, LedgerAccount, Tenant } from '@/types/api';
import { fullTafsiliCode } from '@/types/api';
import { PrintBatch, sheetMoney, type BatchDoc } from '@/components/print/sheet/PrintSheet';
import { voucherSheetProps } from './[entryId]/JournalVoucherPrintView';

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
  if (!line.tafsilis || line.tafsilis.length === 0) return '';
  // کد کامل تفصیلی: «کد معین-کد تفصیلی»
  return line.tafsilis
    .map((t) => `${fullTafsiliCode(line.account_code ?? '', t.code)} ${t.name}`)
    .join('، ');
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
  // چاپ: یک یا چند سند، هر کدام با پیوست‌هایش
  const [printEntryList, setPrintEntryList] = useState<JournalEntry[]>([]);
  const [printAttachments, setPrintAttachments] = useState<Record<string, PrintAttachment[]>>({});
  const [printingMany, setPrintingMany] = useState(false);
  // انتخاب چندتایی در فهرست
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [mergeSelection, setMergeSelection] = useState<{ ids: string[]; fy: string } | null>(null);
  const selectedEntries = initialEntries.filter((e) => selected.has(e.id));
  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = initialEntries.length > 0 && initialEntries.every((e) => selected.has(e.id));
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
  const printEntries = printEntryList;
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

  // چاپ یک یا چند سند؛ پیوست‌های هر سند بعد از خودش. همه‌چیز (جزئیات سند،
  // تصویرها، صفحه‌های PDF) پیش از باز شدن پنجره‌ی چاپ آماده می‌شود.
  const handlePrintMany = async (ids: string[]) => {
    if (ids.length === 0) return;
    setPrintingMany(true);
    if (ids.length === 1) setPrintingEntryId(ids[0]);
    try {
      const [entryResults, accountsResult] = await Promise.all([
        Promise.all(ids.map((id) => getJournalAction(tenantId, id))),
        Object.keys(printAccountsById).length === 0
          ? listAccountsAction(tenantId)
          : Promise.resolve({ status: 'success' as const, data: Object.values(printAccountsById) }),
      ]);
      const failed = entryResults.find((r) => r.status === 'error');
      if (failed && failed.status === 'error') {
        alert(failed.message ?? 'خطا در دریافت جزئیات سند برای چاپ');
        return;
      }
      if (accountsResult.status === 'success') {
        setPrintAccountsById(Object.fromEntries(accountsResult.data.map((account) => [account.id, account])));
      }
      const entries = entryResults.flatMap((r) => (r.status === 'success' ? [r.data] : []));
      const attachments: Record<string, PrintAttachment[]> = {};
      for (const e of entries) attachments[e.id] = await loadPrintAttachments(tenantId, e.id);
      setPrintAttachments(attachments);
      setPrintEntryList(entries);
      // قالب واحد چاپ (PrintBatch) پس از صفحه‌بندی پنجره‌ی چاپ را باز می‌کند
    } finally {
      setPrintingMany(false);
      setPrintingEntryId(null);
    }
  };

  const handlePrint = (entry: JournalEntry) => handlePrintMany([entry.id]);

  // ثبت دائم اسناد انتخاب‌شده — به تفکیک سال مالی (سرور هر بار یک سال را می‌پذیرد)
  const handleBulkFinalize = async () => {
    const targets = selectedEntries.filter((e) => e.status !== 'final');
    if (targets.length === 0) return;
    if (!(await confirmAction(`${toFa(targets.length)} سند دائم شوند؟ سند دائم دیگر ویرایش و حذف نمی‌شود.`, { confirmLabel: 'ثبت دائم' }))) return;
    startTransition(async () => {
      const byFy = new Map<string, string[]>();
      for (const e of targets) byFy.set(e.fiscal_year_id, [...(byFy.get(e.fiscal_year_id) ?? []), e.id]);
      let done = 0;
      const errors: string[] = [];
      for (const [fyId, ids] of byFy) {
        const r = await bulkPromoteJournalsAction(tenantId, { fiscal_year_id: fyId, target: 'final', entry_ids: ids });
        if (r.status === 'error') errors.push(r.message ?? 'خطا');
        else {
          done += r.data.promoted ?? 0;
          errors.push(...(r.data.errors ?? []).map((x) => (x.document_number ? `سند ${toFa(x.document_number)}: ` : '') + x.message));
        }
      }
      alert(`${toFa(done)} سند دائم شد.` + (errors.length ? `\n\nانجام نشد:\n${errors.join('\n')}` : ''));
      setSelected(new Set());
      router.refresh();
    });
  };

  // ادغام اسناد هم‌وضعیت از یک سال مالی
  const handleMergeSelected = () => {
    if (selectedEntries.length < 2) { alert('حداقل دو سند انتخاب کنید'); return; }
    if (selectedEntries.some((e) => !['draft','temp','final'].includes(e.status) || ['closing','opening','reversal','aggregated'].includes(e.source))) {
      alert('فقط اسناد عادی پیش‌نویس، موقت یا دائم قابل ادغام هستند'); return;
    }
    if (new Set(selectedEntries.map((e) => e.status)).size !== 1) {
      alert('اسناد انتخاب‌شده باید هم‌وضعیت باشند'); return;
    }
    const fys = new Set(selectedEntries.map((e) => e.fiscal_year_id));
    if (fys.size !== 1) {
      alert('اسناد انتخاب‌شده باید از یک سال مالی باشند');
      return;
    }
    setMergeSelection({ ids: selectedEntries.map((e) => e.id), fy: selectedEntries[0].fiscal_year_id });
  };

  const handleDelete = async (entry: JournalEntry) => {
    const ok = isAutoVoucher(entry) ? await confirmAutoVoucher(entry, 'حذف') : await confirmAction('این سند پیش نویس حذف خواهد شد. مطمئنید؟');
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteJournalAction(tenantId, entry.id, isAutoVoucher(entry));
      if (result.status === 'error') {
        alert(result.message ?? 'خطا در حذف سند');
        return;
      }
      router.refresh();
    });
  };

  const columns: DataTableColumn<JournalEntry>[] = [
    {
      key: 'select',
      width: '40px',
      header: (
        <input
          type="checkbox"
          aria-label="انتخاب همه‌ی اسناد این صفحه"
          checked={allSelected}
          ref={(el) => {
            if (el) el.indeterminate = !allSelected && initialEntries.some((e) => selected.has(e.id));
          }}
          onChange={() => setSelected(allSelected ? new Set() : new Set(initialEntries.map((e) => e.id)))}
          className="h-4 w-4 cursor-pointer accent-[var(--color-brand-600)]"
        />
      ),
      render: (entry) => (
        <input
          type="checkbox"
          aria-label={`انتخاب سند ${toFa(entry.document_number)}`}
          checked={selected.has(entry.id)}
          onClick={(e) => e.stopPropagation()}
          onChange={() => toggleSelect(entry.id)}
          className="h-4 w-4 cursor-pointer accent-[var(--color-brand-600)]"
        />
      ),
    },
    {
      key: 'number',
      width: 'w-20',
      header: (
        <button
          type="button"
          onClick={() => applySort('document_number')}
          className="inline-flex items-center gap-1 hover:text-[var(--accent)]"
        >
          شماره <span className="text-[10px]">{sortArrow('document_number')}</span>
        </button>
      ),
      render: (entry) => {
        const href = `/tenants/${tenantId}/accounting/journal/${entry.id}`;
        return (
          <Link
            href={href}
            className="block font-mono text-xs tabular-nums text-[var(--text-primary)]"
          >
            {toFa(entry.document_number)}
            {entry.journal_number && (
              <span className="block text-[var(--text-tertiary)]">
                ر:{toFa(entry.journal_number)}
              </span>
            )}
          </Link>
        );
      },
    },
    {
      key: 'date',
      width: 'w-28',
      header: (
        <button
          type="button"
          onClick={() => applySort('entry_date')}
          className="inline-flex items-center gap-1 hover:text-[var(--accent)]"
        >
          تاریخ <span className="text-[10px]">{sortArrow('entry_date')}</span>
        </button>
      ),
      render: (entry) => (
        <Link
          href={`/tenants/${tenantId}/accounting/journal/${entry.id}`}
          className="block text-xs tabular-nums text-[var(--text-secondary)]"
        >
          {formatJalaliDate(entry.entry_date)}
        </Link>
      ),
    },
    {
      key: 'description',
      header: 'شرح',
      render: (entry) => (
        <Link
          href={`/tenants/${tenantId}/accounting/journal/${entry.id}`}
          className="flex items-center gap-2 truncate text-[var(--text-primary)]"
          title={entry.posting_source ? `سند خودکار از «${entry.posting_source.document_type_title}»` : undefined}
        >
          {entry.posting_source && (
            <span className="shrink-0 rounded bg-[var(--color-brand-500)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-brand-600)]">خودکار</span>
          )}
          <span className="truncate">{entry.description}</span>
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      width: 'w-20',
      render: (entry) => {
        const entryStatus = statusLabels[entry.status] ?? statusLabels.draft;
        return (
          <Link href={`/tenants/${tenantId}/accounting/journal/${entry.id}`} className="block">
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
        );
      },
    },
    {
      key: 'total',
      header: 'جمع',
      width: 'w-32',
      numeric: true,
      render: (entry) => (
        <Link
          href={`/tenants/${tenantId}/accounting/journal/${entry.id}`}
          className="block text-[var(--text-secondary)]"
        >
          {formatNumber(entry.total_debit)}
        </Link>
      ),
    },
  ];

  return (
    <>
      <div className="space-y-4">
        <TableToolbar
          resultCount={`${toFa(initialEntries.length)} سند`}
          actions={
            <Button
              variant="outline"
              size="sm"
              iconStart={<Layers size={14} />}
              onClick={() => setShowAggregationDialog(true)}
              disabled={fiscalYears.length === 0}
            >
              ادغام اسناد
            </Button>
          }
        />

        <FilterBar
          columns={fiscalYears.length > 1 ? 3 : 2}
          onSubmit={applyFilters}
          submitLabel="اعمال فیلتر"
        >
          <Input
            iconStart={<Search size={16} />}
            placeholder="جستجو در شماره سند، شرح سند، شرح ردیف، عطف..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && applyFilters()}
            aria-label="جستجوی اسناد"
          />

          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="وضعیت سند"
          >
            <option value="">همه وضعیت ها</option>
            <option value="draft">پیش نویس</option>
            <option value="temp">موقت</option>
            <option value="final">دائم</option>
          </Select>

          {fiscalYears.length > 1 && (
            <Select
              value={fy}
              onChange={(event) => setFy(event.target.value)}
              aria-label="دوره مالی"
            >
              <option value="">همه سال ها</option>
              {fiscalYears.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          )}
        </FilterBar>

        {showAggregationDialog && (
          <AggregationDialog
            tenantId={tenantId}
            fiscalYears={fiscalYears}
            initialStatus={status === 'draft' || status === 'temp' ? status : 'final'}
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

        {selected.size > 0 && (
          <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-brand-500)]/30 bg-[var(--bg-elevated,var(--bg-primary))] px-3 py-2 shadow-sm">
            <span className="text-sm font-medium text-[var(--text-primary)]">{toFa(selected.size)} سند انتخاب شد</span>
            <button type="button" onClick={() => setSelected(new Set())} className="flex items-center gap-1 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
              <X size={13} /> لغو انتخاب
            </button>
            <div className="ms-auto flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" iconStart={<Printer size={14} />} loading={printingMany}
                onClick={() => handlePrintMany(initialEntries.filter((e) => selected.has(e.id)).map((e) => e.id))}>
                چاپ
              </Button>
              <Button type="button" variant="secondary" size="sm" iconStart={<CheckCheck size={14} />} disabled={pending || selectedEntries.every((e) => e.status === 'final')}
                onClick={handleBulkFinalize}>
                ثبت دائم
              </Button>
              <Button type="button" variant="secondary" size="sm" iconStart={<Layers size={14} />} disabled={pending || selected.size < 2}
                onClick={handleMergeSelected}>
                ادغام
              </Button>
              <Button type="button" variant="secondary" size="sm" iconStart={<Trash2 size={14} />} className="text-[var(--danger)]"
                disabled={pending || selectedEntries.every((e) => e.status === 'final')}
                title="اسناد دائم حذف نمی‌شوند"
                onClick={async () => {
                const targets = selectedEntries.filter((e) => e.status !== 'final');
                if (targets.some(isAutoVoucher) && !await confirmAction(`${autoVoucherWarning('ویرایش/حذف')}\n\nدر میان اسناد انتخاب‌شده سند اتوماتیک هست. ادامه می‌دهید؟`, { danger: true })) return;
                setDeleteIds(targets.map((e) => e.id));
              }}>
                حذف{selectedEntries.some((e) => e.status === 'final') ? ` (${toFa(selectedEntries.filter((e) => e.status !== 'final').length)})` : ''}
              </Button>
            </div>
          </div>
        )}
        {deleteIds && (
          <BulkDeleteDialog
            tenantId={tenantId}
            ids={deleteIds}
            hasAuto={initialEntries.some((e) => deleteIds.includes(e.id) && isAutoVoucher(e))}
            onClose={() => setDeleteIds(null)}
            onDone={() => {
              setDeleteIds(null);
              setSelected(new Set());
              router.refresh();
            }}
          />
        )}
        {mergeSelection && (
          <AggregationDialog
            tenantId={tenantId}
            fiscalYears={fiscalYears}
            initialStatus={status === 'draft' || status === 'temp' ? status : 'final'}
            selectedEntryIds={mergeSelection.ids}
            selectedFiscalYearId={mergeSelection.fy}
            onClose={() => setMergeSelection(null)}
          />
        )}
        <DataTable
          columns={columns}
          rows={initialEntries}
          rowKey={(entry) => entry.id}
          minWidth={760}
          tableLayout="fixed"
          caption="فهرست اسناد حسابداری"
          rowActionsLabel="عملیات سند"
          rowActions={(entry) => (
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
              {entry.status === 'temp' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 px-0 text-[var(--danger)]"
                  title="حذف"
                  aria-label="حذف"
                  onClick={async () => { if (await confirmAutoVoucher(entry, 'حذف')) setDeleteIds([entry.id]); }}
                  disabled={pending}
                >
                  <Trash2 size={14} />
                </Button>
              )}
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
          )}
          empty={
            <EmptyState
              icon={FileText}
              title="هیچ سندی یافت نشد"
            />
          }
        />
      </div>

      {printEntryList.length > 0 && (
        <PrintBatch onDone={() => setPrintEntryList([])} docs={[
          ...printEntryList.map((e): BatchDoc => {
            const att = printAttachments[e.id] ?? [];
            const missing = att.filter((a) => a.pages.length === 0);
            const base = voucherSheetProps(e, tenant, printAccountsById, (statusLabels[e.status] ?? statusLabels.draft).label);
            return {
              ...base,
              after: <>{base.after}{missing.length > 0 && <div className="ps-box"><b>پیوست‌های چاپ‌نشده:</b> {missing.map((a) => `${a.name} (${a.note})`).join('، ')}</div>}</>,
              appendix: att.flatMap((a) => a.pages.map((src, pi) => (
                <>
                  <div className="ps-attach-head">
                    پیوست سند {toFa(e.document_number)} — {a.name}{a.pages.length > 1 ? ` — صفحه‌ی ${toFa(pi + 1)} از ${toFa(a.pages.length)}` : ''}
                    {a.note && pi === a.pages.length - 1 ? ` (${a.note})` : ''}
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={a.name} className="ps-attach-img" />
                </>
              ))),
            };
          }),
          // فهرست اسناد چاپ‌شده (فقط چاپ گروهی)
          ...(printEntryList.length > 1 ? [{
            title: 'فهرست اسناد حسابداری', meta: [`${toFa(printEntryList.length)} سند`, '', ''], totalLabel: 'جمع',
            rows: printEntryList,
            columns: [
              { key: 'no', header: 'ردیف', width: 6, align: 'center', render: (_e: JournalEntry, i: number) => toFa(i + 1) },
              { key: 'doc', header: 'شماره سند', width: 10, align: 'center', render: (e: JournalEntry) => toFa(e.document_number) },
              { key: 'date', header: 'تاریخ', width: 11, align: 'center', render: (e: JournalEntry) => formatJalaliDate(e.entry_date) },
              { key: 'desc', header: 'شرح', width: 45, wrap: true, render: (e: JournalEntry) => e.description || '—' },
              { key: 'status', header: 'وضعیت', width: 10, align: 'center', render: (e: JournalEntry) => (statusLabels[e.status] ?? statusLabels.draft).label },
              { key: 'debit', header: 'جمع بدهکار', width: 18, align: 'num', render: (e: JournalEntry) => sheetMoney(e.total_debit), carry: 'sum', value: (e: JournalEntry) => Number(e.total_debit) || 0 },
            ],
          } as BatchDoc] : []),
        ]} />
      )}
    </>
  );
}

/**
 * BulkDeleteDialog — حذف یک یا چند سند موقت/پیش‌نویس با دلیل.
 * حذف نرم است: اسناد به «اسناد حذف‌شده» می‌روند و قابل بازیابی‌اند.
 * سند دائم در سرور رد و در نتیجه گزارش می‌شود.
 */
function BulkDeleteDialog({
  tenantId, ids, hasAuto = false, onClose, onDone,
}: { tenantId: string; ids: string[]; hasAuto?: boolean; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () => {
    if (reason.trim().length < 5) {
      setError('دلیل حذف را بنویسید (دست‌کم ۵ حرف)');
      return;
    }
    setError(null);
    start(async () => {
      const r = await bulkDeleteJournalsAction(tenantId, ids, reason.trim(), hasAuto);
      if (r.status === 'error') {
        setError(r.message ?? 'خطا در حذف');
        return;
      }
      if (r.data.errors.length > 0) {
        alert(`${toFa(r.data.deleted)} سند حذف شد.\n\nانجام نشد:\n${r.data.errors.map((e) => e.message).join('\n')}`);
      }
      onDone();
    });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] p-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
            <Trash2 size={18} /> حذف {toFa(ids.length)} سند
          </h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-sm text-[var(--text-secondary)]">
            اسناد به بخش «اسناد حذف‌شده» می‌روند و از آنجا قابل بازیابی‌اند. اسناد دائم حذف نمی‌شوند.
          </p>
          <label className="block space-y-1">
            <span className="text-xs text-[var(--text-secondary)]">دلیل حذف</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              autoFocus
              className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15"
            />
          </label>
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] p-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button type="button" variant="danger" onClick={submit} loading={pending}>حذف</Button>
        </div>
      </div>
    </div>
  );
}
