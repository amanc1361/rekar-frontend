'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, FileSpreadsheet, Loader2, Printer, X } from 'lucide-react';
import type { ListPage, ListParams } from '@/lib/list/params';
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
  render?: (row: T) => ReactNode;
  /** مقدار برای چاپ و اکسل (پیش‌فرض: row[key]) */
  value?: (row: T) => string | number | null | undefined;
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
  /** ردیف‌های صفحه‌ی جاری پس از هر بارگذاری (مثلاً برای «انتخاب همه‌ی این صفحه») */
  onItems?: (items: T[]) => void;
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
  emptyText = 'موردی یافت نشد', pageSize = 50, onItems,
}: Props<T>) {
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
  }, [fetchPage, params]);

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
      if (rows) printTable(title, columns, rows, valueOf);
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {toolbar}
        <div className="ms-auto flex items-center gap-2">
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
                    <th key={c.key} className={`whitespace-nowrap px-3 py-2.5 font-medium ${alignCls(c.align)}`} style={{ minWidth: c.width }}>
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
              <tr className="border-t border-[var(--border-primary)]">
                {columns.map((c) => (
                  <th key={c.key} className="px-2 py-1.5 font-normal">
                    {c.filterable === false ? null : c.kind === 'number' || c.kind === 'date' ? (
                      c.kind === 'date' ? (
                        // تاریخ شمسی (مقدار ISO برای سرور، مثل همه‌ی فرم‌های پروژه)
                        <div className="flex min-w-[15rem] gap-1">
                          <JalaliDateInput value={filterInputs[`${c.key}.min`] ?? ''} onChange={(v) => setFilter(`${c.key}.min`, v)} placeholder="از" className="h-8 text-xs" />
                          <JalaliDateInput value={filterInputs[`${c.key}.max`] ?? ''} onChange={(v) => setFilter(`${c.key}.max`, v)} placeholder="تا" className="h-8 text-xs" />
                        </div>
                      ) : (
                        <div className="flex gap-1">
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
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.length === 0 && !loading ? (
                <tr><td colSpan={columns.length} className="px-3 py-12 text-center text-sm text-[var(--text-tertiary)]">{emptyText}</td></tr>
              ) : (
                data.items.map((row) => (
                  <tr key={rowKey(row)} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/50">
                    {columns.map((c) => (
                      <td key={c.key} className={`whitespace-nowrap px-3 py-2.5 ${alignCls(c.align)} ${c.kind === 'number' ? 'tabular-nums' : ''}`}>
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
function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

function printTable<T>(title: string, columns: ServerColumn<T>[], rows: T[],
  valueOf: (c: ServerColumn<T>, row: T) => string | number | null | undefined) {
  const cell = (c: ServerColumn<T>, r: T) => {
    const v = valueOf(c, r);
    if (v === null || v === undefined) return '';
    if (c.kind === 'number' && v !== '' && Number.isFinite(Number(v))) return Number(v).toLocaleString('fa-IR');
    return escapeHtml(String(v));
  };
  const html = `<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family: Vazirmatn, Tahoma, sans-serif; font-size: 11px; color: #111; }
  h1 { font-size: 15px; margin: 0 0 4px; } .meta { color: #666; margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #bbb; padding: 3px 6px; text-align: right; }
  th { background: #eee; } td.num { text-align: left; direction: ltr; font-variant-numeric: tabular-nums; }
  thead { display: table-header-group; } tr { break-inside: avoid; }
</style></head><body>
<h1>${escapeHtml(title)}</h1><div class="meta">${rows.length.toLocaleString('fa-IR')} ردیف — ${new Date().toLocaleDateString('fa-IR')}</div>
<table><thead><tr>${columns.map((c) => `<th>${escapeHtml(c.header)}</th>`).join('')}</tr></thead><tbody>
${rows.map((r) => `<tr>${columns.map((c) => `<td${c.kind === 'number' ? ' class="num"' : ''}>${cell(c, r)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></body></html>`;
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  const done = () => window.setTimeout(() => iframe.remove(), 1000);
  iframe.contentWindow!.onafterprint = done;
  window.setTimeout(() => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    window.setTimeout(done, 60000); // اگر onafterprint نیامد
  }, 150);
}
