'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, FileSpreadsheet, Loader2, Printer, X } from 'lucide-react';
import type { ListPage, ListParams } from '@/lib/list/params';
import { openPrintSheet, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

/**
 * ServerDataTable — لیست مشترک همه‌ی بخش‌های پروژه.
 *
 * صفحه‌بندی ۵۰تایی، مرتب‌سازی با کلیک روی عنوان ستون، فیلتر هر ستون متناسب
 * با نوعش، اسکرول افقی بالا و پایین، و چاپ و خروجی اکسلِ کل نتیجه‌ی
 * فیلترشده (نه فقط صفحه‌ی جاری) — همه در سرور (پکیج listquery).
 */

export type ColumnKind = 'text' | 'number' | 'date' | 'enum';

export type ServerColumn<T> = {
  key: string;
  header: string;
  kind?: ColumnKind;
  /** برای kind=enum */
  options?: { value: string; label: string }[];
  align?: 'start' | 'end' | 'center';
  /** کمینه‌ی عرض، مثل '8rem' */
  width?: string;
  sortable?: boolean;
  filterable?: boolean;
  /** چیدمان فیلترهای بازه‌ای؛ برای جدول‌های عریض می‌توان دو ورودی را کنار هم گذاشت. */
  rangeFilterLayout?: 'row' | 'column';
  render?: (row: T) => ReactNode;
  /** مقدار برای چاپ و اکسل (پیش‌فرض: row[key]) */
  value?: (row: T) => string | number | null | undefined;
  /** چاپ: انتقال بین صفحه‌ها (sum = جمع، balance = مانده‌ی آخرین ردیف) */
  printCarry?: 'sum' | 'balance';
  /** چاپ: عرض نسبی ستون */
  printWidth?: number;
};

type Props<T> = {
  columns: ServerColumn<T>[];
  fetchPage: (params: ListParams) => Promise<ListPage<T> | { error: string }>;
  rowKey: (row: T) => string;
  defaultSort: string;
  defaultDir?: 'asc' | 'desc';
  /** عنوان چاپ و نام فایل اکسل */
  title: string;
  /** پارامترهای مخصوص این لیست؛ تغییرشان لیست را از صفحه‌ی اول بارگذاری می‌کند */
  extra?: Record<string, string>;
  toolbar?: ReactNode;
  footer?: ReactNode;
  emptyText?: string;
  pageSize?: number;
  refreshKey?: number;
  /** ردیف‌های صفحه‌ی جاری پس از هر بارگذاری (مثلاً برای «انتخاب همه‌ی این صفحه») */
  onItems?: (items: T[]) => void;
  /** چاپ: سطر اطلاعات سربرگ (بازه، فیلترها) */
  printMeta?: ReactNode[];
  /** نمایش فیلترها در شبکه‌ی واکنش‌گرا به‌جای یک ردیف عریض داخل جدول */
  filterLayout?: 'table' | 'panel' | 'collapsible';
};

const fa = (n: number) => n.toLocaleString('fa-IR');

type XlsxLike = {
  utils: {
    aoa_to_sheet: (data: unknown[][]) => Record<string, unknown>;
    book_new: () => Record<string, unknown>;
    book_append_sheet: (wb: unknown, ws: unknown, name?: string) => void;
  };
  writeFile: (wb: unknown, filename: string) => void;
};

export function ServerDataTable<T>({
  columns, fetchPage, rowKey, defaultSort, defaultDir = 'asc', title, extra, toolbar, footer,
  emptyText = 'موردی یافت نشد', pageSize = 50, onItems, printMeta, filterLayout = 'table', refreshKey,
}: Props<T>) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(defaultSort);
  const [dir, setDir] = useState<'asc' | 'desc'>(defaultDir);
  const [filterInputs, setFilterInputs] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [data, setData] = useState<ListPage<T>>({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'print' | 'excel' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const onItemsRef = useRef(onItems);
  onItemsRef.current = onItems;
  const extraKey = JSON.stringify(extra ?? {});

  // فیلتر با تأخیر کوتاه؛ نه یک درخواست برای هر حرف
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFilters(filterInputs);
      setPage(1);
    }, 400);
    return () => window.clearTimeout(t);
  }, [filterInputs]);

  useEffect(() => setPage(1), [extraKey]);

  const params = useCallback(
    (overrides: Partial<ListParams> = {}): ListParams => ({
      page, pageSize, sort, dir, filters, extra: extra ?? {}, ...overrides,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, sort, dir, filters, extraKey],
  );

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    fetchPage(params()).then((r) => {
      if (id !== requestId.current) return; // پاسخ کهنه — درخواست تازه‌تری در راه است
      if ('error' in r) {
        setError(r.error);
      } else {
        setError(null);
        setData(r);
      onItemsRef.current?.(r.items);
      }
      setLoading(false);
    });
  }, [fetchPage, params, refreshKey]);

  const toggleSort = (key: string) => {
    if (sort === key) setDir(dir === 'asc' ? 'desc' : 'asc');
    else {
      setSort(key);
      setDir('asc');
    }
    setPage(1);
  };

  const setFilter = (key: string, value: string) => setFilterInputs((f) => ({ ...f, [key]: value }));
  const activeFilters = Object.values(filterInputs).filter((v) => v.trim() !== '').length;

  // ── اسکرول افقی بالا و پایین، همگام ─────────────────────────────
  const topRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const update = () => setScrollWidth(el.scrollWidth > el.clientWidth ? el.scrollWidth : 0);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [data]);
  const syncing = useRef(false);
  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to || syncing.current) return;
    syncing.current = true;
    to.scrollLeft = from.scrollLeft;
    requestAnimationFrame(() => (syncing.current = false));
  };

  // ── چاپ و اکسل: کل نتیجه‌ی فیلترشده ───────────────────────────
  const valueOf = (c: ServerColumn<T>, row: T) =>
    c.value ? c.value(row) : ((row as Record<string, unknown>)[c.key] as string | number | null | undefined);

  const fetchAll = async (): Promise<T[] | null> => {
    const r = await fetchPage(params({ page: 1, export: true }));
    if ('error' in r) {
      setError(r.error);
      return null;
    }
    if (r.total > r.items.length) {
      setError(`فقط ${fa(r.items.length)} ردیف از ${fa(r.total)} در خروجی آمد؛ فیلترها را محدودتر کنید`);
    }
    return r.items;
  };

  const printAll = async () => {
    setBusy('print');
    try {
      const rows = await fetchAll();
      if (rows) printTable(title, columns, rows, valueOf, printMeta);
    } finally {
      setBusy(null);
    }
  };

  const excelAll = async () => {
    setBusy('excel');
    try {
      const rows = await fetchAll();
      if (!rows) return;
      // تعریف نوع پروژه برای xlsx حداقلی است (src/types/vendor-modules.d.ts)؛ همان الگوی importSamples
      const mod = (await import('xlsx')) as unknown as XlsxLike & { default?: XlsxLike };
      const XLSX = mod.utils ? mod : mod.default!; // build ESM یا CJS
      const aoa: (string | number | null)[][] = [columns.map((c) => c.header)];
      for (const r of rows) {
        aoa.push(columns.map((c) => {
          const v = valueOf(c, r);
          if (v === null || v === undefined) return null;
          if (c.kind === 'number') {
            const n = Number(v);
            return Number.isFinite(n) ? n : String(v);
          }
          return String(v);
        }));
      }
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = columns.map((c) => ({ wch: Math.max(10, c.header.length + 4) }));
      const wb = XLSX.utils.book_new();
      wb.Workbook = { Views: [{ RTL: true }] }; // برگه‌ی راست‌به‌چپ
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      XLSX.writeFile(wb, `${title}.xlsx`);
    } finally {
      setBusy(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(data.total / pageSize));
  const from = data.total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, data.total);
  const alignCls = (a?: string) => (a === 'end' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start');
  const inputCls = 'h-8 w-full min-w-0 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs font-normal outline-none focus:border-[var(--color-brand-500)]';
  const filterControl = (c: ServerColumn<T>) => c.filterable === false ? null : c.kind === 'number' || c.kind === 'date' ? (
    c.kind === 'date' ? (
      <div className={filterLayout !== 'table' || c.rangeFilterLayout !== 'row' ? 'flex min-w-0 flex-col gap-1' : 'grid min-w-[19rem] grid-cols-2 gap-2'}>
        <JalaliDateInput value={filterInputs[`${c.key}.min`] ?? ''} onChange={(v) => setFilter(`${c.key}.min`, v)} placeholder="از تاریخ" className="h-8 text-xs [&_input]:h-8 [&_input]:text-xs" />
        <JalaliDateInput value={filterInputs[`${c.key}.max`] ?? ''} onChange={(v) => setFilter(`${c.key}.max`, v)} placeholder="تا تاریخ" className="h-8 text-xs [&_input]:h-8 [&_input]:text-xs" />
      </div>
    ) : (
      <div className={filterLayout !== 'table' ? 'grid grid-cols-2 gap-1' : 'flex gap-1'}>
        <input className={inputCls} dir="ltr" inputMode="decimal" placeholder="از"
          value={filterInputs[`${c.key}.min`] ?? ''} onChange={(e) => setFilter(`${c.key}.min`, e.target.value)} aria-label={`${c.header} از`} />
        <input className={inputCls} dir="ltr" inputMode="decimal" placeholder="تا"
          value={filterInputs[`${c.key}.max`] ?? ''} onChange={(e) => setFilter(`${c.key}.max`, e.target.value)} aria-label={`${c.header} تا`} />
      </div>
    )
  ) : c.kind === 'enum' ? (
    <select className={inputCls} value={filterInputs[`${c.key}.in`] ?? ''} onChange={(e) => setFilter(`${c.key}.in`, e.target.value)} aria-label={c.header}>
      <option value="">همه</option>
      {c.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  ) : (
    <input className={inputCls} value={filterInputs[c.key] ?? ''} onChange={(e) => setFilter(c.key, e.target.value)}
      placeholder="جست‌وجو" aria-label={`فیلتر ${c.header}`} />
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {toolbar}
        <div className="ms-auto flex items-center gap-2">
          {filterLayout === 'collapsible' && <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}
            className="h-9 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--interactive-hover)]">فیلترها{activeFilters > 0 && ` (${fa(activeFilters)})`}</button>}
          {activeFilters > 0 && (
            <button type="button" onClick={() => setFilterInputs({})}
              className="flex h-9 items-center gap-1 rounded-md px-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]">
              <X size={13} /> حذف {fa(activeFilters)} فیلتر
            </button>
          )}
          <button type="button" onClick={printAll} disabled={busy !== null}
            className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--interactive-hover)] disabled:opacity-50">
            {busy === 'print' ? <Loader2 size={15} className="animate-spin" /> : <Printer size={15} />} چاپ
          </button>
          <button type="button" onClick={excelAll} disabled={busy !== null}
            className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm hover:bg-[var(--interactive-hover)] disabled:opacity-50">
            {busy === 'excel' ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />} اکسل
          </button>
        </div>
      </div>

      {error && <p className="rounded-md bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}

      {(filterLayout === 'panel' || (filterLayout === 'collapsible' && filtersOpen)) && (
        <section aria-label="فیلترهای جدول" className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] items-start gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/45 p-3">
          {columns.filter((c) => c.filterable !== false).map((c) => (
            <label key={c.key} className="min-w-0 space-y-1 text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="block truncate">{c.header}</span>
              {filterControl(c)}
            </label>
          ))}
        </section>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))]">
        {/* اسکرول افقی بالا */}
        {scrollWidth > 0 && (
          <div ref={topRef} className="overflow-x-auto overflow-y-hidden border-b border-[var(--border-primary)]" style={{ height: 14 }}
            onScroll={() => sync(topRef.current, bodyRef.current)} aria-hidden>
            <div style={{ width: scrollWidth, height: 1 }} />
          </div>
        )}
        <div ref={bodyRef} className="relative overflow-x-auto" onScroll={() => sync(bodyRef.current, topRef.current)}>
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              <tr>
                {columns.map((c) => {
                  const sortable = c.sortable !== false;
                  const active = sort === c.key;
                  return (
                    <th key={c.key} className={`whitespace-nowrap px-2 py-2.5 font-medium leading-tight ${alignCls(c.align)}`} style={{ minWidth: c.width }}>
                      {sortable ? (
                        <button type="button" onClick={() => toggleSort(c.key)}
                          className={`inline-flex items-center gap-1 hover:text-[var(--text-primary)] ${active ? 'text-[var(--color-brand-600)]' : ''}`}
                          aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          {c.header}
                          {active ? (dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={11} className="opacity-40" />}
                        </button>
                      ) : c.header}
                    </th>
                  );
                })}
              </tr>
              {filterLayout === 'table' && <tr className="border-t border-[var(--border-primary)]">
                {columns.map((c) => (
                  <th key={c.key} className="align-top px-2 py-1.5 font-normal">
                    {filterControl(c)}
                  </th>
                ))}
              </tr>}
            </thead>
            <tbody>
              {data.items.length === 0 && !loading ? (
                <tr><td colSpan={columns.length} className="px-3 py-12 text-center text-sm text-[var(--text-tertiary)]">{emptyText}</td></tr>
              ) : (
                data.items.map((row) => (
                  <tr key={rowKey(row)} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/50">
                    {columns.map((c) => (
                      <td key={c.key} className={`px-2 py-2.5 ${alignCls(c.align)} ${c.kind === 'number' ? 'whitespace-nowrap tabular-nums' : c.kind === 'date' ? 'whitespace-nowrap' : 'break-words'}`}>
                        {c.render ? c.render(row) : (valueOf(c, row) ?? '')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {loading && (
            <div className="absolute inset-0 flex items-start justify-center bg-[var(--bg-primary)]/40 pt-16">
              <Loader2 size={22} className="animate-spin text-[var(--text-tertiary)]" />
            </div>
          )}
        </div>
        {/* اسکرول افقی پایین همان اسکرول بدنه‌ی جدول است */}
        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-primary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          <span className="tabular-nums">{data.total === 0 ? 'بدون ردیف' : `${fa(from)} تا ${fa(to)} از ${fa(data.total)}`}</span>
          {footer}
          <div className="ms-auto flex items-center gap-1">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="صفحه‌ی قبل"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ChevronRight size={16} /></button>
            <span className="tabular-nums">صفحه‌ی {fa(page)} از {fa(totalPages)}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="صفحه‌ی بعد"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ChevronLeft size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── چاپ در iframe جدا ────────────────────────────────────────────────
//
// داده‌ی کامل پس از یک درخواست async می‌رسد؛ باز کردن پنجره‌ی تازه در این
// لحظه را مرورگر مسدود می‌کند. iframe مخفی این مشکل را ندارد و از CSS
// برنامه هم جداست.

function printTable<T>(title: string, columns: ServerColumn<T>[], rows: T[],
  valueOf: (c: ServerColumn<T>, row: T) => string | number | null | undefined, meta?: ReactNode[]) {
  // قالب واحد چاپ: صفحه‌بندی اندازه‌گیری‌شده، سربرگ شرکت، انتقال ستون‌های printCarry بین صفحه‌ها
  const cols = columns.filter((c) => c.key !== '_drill' && c.header);
  const wide = cols.length > 7;
  openPrintSheet<T>({
    title, orientation: wide ? 'landscape' : 'portrait', rows,
    meta: meta ?? [`${sheetNum(rows.length)} ردیف`, '', ''],
    totalLabel: cols.some((c) => c.printCarry) ? 'جمع کل' : false,
    columns: cols.map((c): SheetColumn<T> => ({
      key: c.key, header: c.header, width: c.printWidth ?? (c.kind === 'number' ? 11 : c.kind === 'date' ? 10 : 18),
      align: c.kind === 'number' ? 'num' : c.kind === 'date' || c.kind === 'enum' ? 'center' : 'start',
      wrap: c.kind !== 'number' && c.kind !== 'date' && c.kind !== 'enum',
      render: (r) => {
        const v = valueOf(c, r);
        if (v === null || v === undefined || v === '') return '';
        return c.kind === 'number' && Number.isFinite(Number(v)) ? sheetNum(Number(v), 3) : String(v);
      },
      ...(c.printCarry ? { carry: c.printCarry, value: (r: T) => Number(valueOf(c, r) ?? 0) || 0 } : {}),
    })),
  });
}
