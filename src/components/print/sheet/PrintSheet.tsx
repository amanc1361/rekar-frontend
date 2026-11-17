'use client';

/**
 * PrintSheet — قالب واحد همه‌ی چاپ‌ها (اسناد، فاکتورها، گزارش‌ها).
 *
 * - صفحه‌بندی با اندازه‌گیری واقعی در هندسه‌ی چاپ (عرض A4 منهای حاشیه به میلی‌متر): سربرگ، بلوک صفحه‌ی اول، سرستون،
 *   ردیف انتقال، تک‌تک ردیف‌ها، بلوک صفحه‌ی آخر و پانویس اندازه گرفته می‌شوند و صفحه‌ها حریصانه پر می‌شوند (بدون جای خالی).
 * - انتقال بین صفحه‌ها: «نقل از صفحه‌ی قبل» بالای صفحه، «جمع این صفحه» و «نقل به صفحه‌ی بعد» پایین صفحه؛
 *   ستون‌های carry='sum' جمع می‌شوند و ستون‌های carry='balance' مانده‌ی آخرین ردیف را منتقل می‌کنند (نه جمع).
 * - سربرگ فشرده در هر صفحه (شرکت، عنوان، صفحه X از Y، سطر اطلاعات)؛ بلوک اطلاعات فقط صفحه‌ی اول؛ امضا/جمع‌بندی فقط صفحه‌ی آخر.
 */

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { waitForPrintAssets } from '@/lib/print/assets';

export type SheetAlign = 'start' | 'center' | 'num';

export type SheetColumn<T> = {
  key: string;
  header: string;
  /** عنوان گروه (سرستون دوسطحی؛ ستون‌های پشت‌سرهم با گروه یکسان زیر یک عنوان) */
  group?: string;
  /** عرض نسبی ستون */
  width: number;
  align?: SheetAlign;
  render: (row: T, index: number) => ReactNode;
  /** انتقال بین صفحه‌ها: sum = جمع، balance = مقدار آخرین ردیف (مانده) */
  carry?: 'sum' | 'balance';
  /** مقدار عددی برای انتقال/جمع */
  value?: (row: T) => number;
  /** نمایش مقدار منتقل‌شده (پیش‌فرض: عدد فارسی با جداکننده؛ صفر ← خالی) */
  carryRender?: (v: number) => ReactNode;
  /** شکست خط (ستون شرح: متن کامل، بدون بریدن؛ ارتفاع ردیف اندازه‌گیری می‌شود) */
  wrap?: boolean;
};

/** ردیف ویژه: عنوان گروه (تمام عرض) یا جمع جزء (برچسب + مقادیر دلخواه) */
export type SheetSpecial = { $group: ReactNode } | { $subtotal: ReactNode; values: Record<string, ReactNode> };
export type SheetRow<T> = T | SheetSpecial;

export type PrintCompanyInfo = { name: string; logo?: string | null };

export type PrintSheetProps<T> = {
  title: string;
  company?: PrintCompanyInfo | null;
  /** سطر اطلاعات زیر سربرگ در همه‌ی صفحه‌ها (تا سه بخش: راست، وسط، چپ) */
  meta?: ReactNode[];
  /** بلوک فقط صفحه‌ی اول (اطلاعات سند، طرف حساب، شرح) */
  info?: ReactNode;
  columns: SheetColumn<T>[];
  rows: SheetRow<T>[];
  /** مانده/مقادیر اول دوره (ردیف «مانده‌ی اول دوره» بالای صفحه‌ی اول؛ مبنای انتقال) */
  opening?: { label?: string; values: Record<string, number> };
  /** ردیف جمع کل در پایان (برچسب)؛ false = بدون ردیف جمع */
  totalLabel?: string | false;
  /** بلوک فقط صفحه‌ی آخر (جمع‌بندی فاکتور، امضاها) */
  after?: ReactNode;
  /** صفحه‌های پیوست پس از سند (هر مورد یک صفحه‌ی کامل؛ مثلاً تصویر پیوست سند) */
  appendix?: ReactNode[];
  /** فرم سند (فاکتور): کادر جدول در صفحه‌ی آخر تا پایین با ردیف‌های خالی پر شود */
  fillRows?: boolean;
  /** بلوک پایانی (جمع‌بندی، امضا) به پایین صفحه‌ی آخر بچسبد */
  afterAtBottom?: boolean;
  orientation?: 'portrait' | 'landscape';
  paper?: 'a4' | 'a5';
  preparedBy?: string;
  emptyText?: string;
  /** ظاهر (قالب چاپ): رنگ، اندازه‌ی قلم، خطوط و راه‌راه جدول — پیش‌فرض‌ها همان ظاهر رسمی */
  theme?: SheetTheme;
  /** یادداشت پانویس هر صفحه (به‌جای «تهیه‌کننده») */
  footerNote?: string;
  /** بدون ردیف‌های «نقل از/به صفحه» و «جمع این صفحه» (جمع کل می‌ماند) */
  hideCarryRows?: boolean;
  /** پس از بستن پنجره‌ی چاپ */
  onDone: () => void;
};
export type SheetTheme = { accent?: string; headBg?: string; fontScale?: number; grid?: 'full' | 'rows'; zebra?: boolean; variant?: 'standard' | 'tax-official' };

const faDigits = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
/** عدد فارسی با جداکننده‌ی هزارگان (منفی داخل پرانتز) */
export const sheetNum = (v: number | string | null | undefined, digits = 0): string => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n) || n === 0) return n === 0 ? '۰' : '';
  const s = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: digits }).replace(/,/g, '٬');
  return faDigits(n < 0 ? `(${s})` : s);
};
/** مبلغ؛ صفر ← خالی (مانند دفاتر رسمی) */
export const sheetMoney = (v: number | string | null | undefined): string => (Number(v ?? 0) === 0 ? '' : sheetNum(v));

const isGroup = (r: unknown): r is { $group: ReactNode } => typeof r === 'object' && r !== null && '$group' in r;
const isSubtotal = (r: unknown): r is { $subtotal: ReactNode; values: Record<string, ReactNode> } =>
  typeof r === 'object' && r !== null && '$subtotal' in r;

const GEO = {
  a4: { portrait: { w: 210, h: 297 }, landscape: { w: 297, h: 210 } },
  a5: { portrait: { w: 148, h: 210 }, landscape: { w: 210, h: 148 } },
};
const MARGIN = 8; // mm

type Page = { start: number; end: number; first: boolean; last: boolean; pad?: number };

function nowFa() {
  const d = new Date();
  const date = d.toLocaleDateString('fa-IR-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const time = d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${date} — ساعت ${time}`;
}

// ── زمینه‌ی چاپ: شرکت (از پوسته‌ی شرکت) و کاربر جاری (از نوار بالا)؛ برای برگه‌های portal و مستقل یکسان ──
let printCtx: { company?: PrintCompanyInfo; user?: string } = {};
export function setPrintContext(patch: { company?: PrintCompanyInfo | null; user?: string | null }) {
  printCtx = { ...printCtx, ...(patch.company !== undefined ? { company: patch.company ?? undefined } : {}), ...(patch.user !== undefined ? { user: patch.user ?? undefined } : {}) };
}

/** چاپ بیرون از درخت React (مثلاً جدول عمومی): برگه را سوار می‌کند و پس از چاپ برمی‌دارد */
export function openPrintSheet<T>(props: Omit<PrintSheetProps<T>, 'onDone'> & { onDone?: () => void }) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(<PrintSheet<T> {...props} onDone={() => { window.setTimeout(() => { root.unmount(); host.remove(); }, 0); props.onDone?.(); }} />);
}

/** یک سند: اندازه‌گیری، صفحه‌بندی و صفحه‌ها (چاپ و portal با PrintJob) */
function SheetDoc<T>(p: PrintSheetProps<T> & { onReady: () => void }) {
  const company = p.company === undefined ? printCtx.company : p.company;
  const preparedBy = p.preparedBy ?? printCtx.user;
  const orientation = p.orientation ?? 'portrait';
  const paper = p.paper ?? 'a4';
  const geo = GEO[paper][orientation];
  const contentW = geo.w - 2 * MARGIN;
  const pageH = geo.h - 2 * MARGIN - 1.5; // ایمنی گرد کردن (صفحه‌ی خالی اضافه نسازد)
  const carryCols = p.columns.filter((c) => c.carry);
  const hasCarry = carryCols.length > 0;
  const totalW = p.columns.reduce((s, c) => s + c.width, 0);
  const groups = p.columns.some((c) => c.group);
  // تاریخ و ساعت چاپ در مرورگر (نه هنگام رندر سرور: ساعت سرور UTC است و ناهمخوانی hydration — خطای React #418)
  const [printedAt, setPrintedAt] = useState('');
  useEffect(() => setPrintedAt(nowFa()), []);
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Page[] | null>(null);
  const [flow, setFlow] = useState(false);

  // ── اندازه‌گیری و صفحه‌بندی حریصانه ──
  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    let cancelled = false;
    const measure = async () => {
      await waitForPrintAssets(root);
      if (cancelled) return;
      // ارتفاع کامل بلوک همراه حاشیه‌ی بالا/پایین (حاشیه‌ها در صفحه هم جا می‌گیرند)
      const h = (sel: string) => {
        const el = root.querySelector<HTMLElement>(sel);
        if (!el) return 0;
        const cs = window.getComputedStyle(el);
        return el.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      };
      const mm = h('.ps-mm') / 100;
      const page = pageH * mm;
      const head = h('.ps-hd') + h('.ps-sub');
      const foot = h('.ps-ft');
      const thead = h('thead');
      const carryRow = hasCarry && !p.hideCarryRows ? h('.ps-carry-m') : 0;
      const info = h('.ps-info');
      const after = h('.ps-after');
      const totalRow = p.totalLabel !== false && hasCarry ? h('.ps-total-m') : 0;
      const openingRow = p.opening ? h('.ps-opening-m') : 0;
      const rowsH = Array.from(root.querySelectorAll<HTMLElement>('tbody tr[data-r]')).map((el) => el.getBoundingClientRect().height);
      const n = rowsH.length;
      const out: Page[] = [];
      let cursor = 0;
      const gap = 3 * mm; // فاصله‌ی جدول و پانویس + ۱ میلی‌متر ایمنی گرد کردن مرورگر
      // Unbounded text cannot be clipped into a fixed sheet. Let the browser
      // paginate the full document in that exceptional case, preserving all text.
      const bodyCapacity = page - head - foot - thead - gap;
      if (info + openingRow > bodyCapacity || after + totalRow + 2 * carryRow > bodyCapacity ||
          rowsH.some((height, index) => height > bodyCapacity - (index === 0 ? info + openingRow : carryRow) - 2 * carryRow)) {
        setFlow(true);
        setPages([{ start: 0, end: n, first: true, last: true }]);
        return;
      }
      setFlow(false);
      for (let guard = 0; guard <= n + 1; guard++) {
        const first = out.length === 0;
        let avail = page - head - foot - thead - gap - (first ? info + openingRow : carryRow);
        const lastReserve = (hasCarry && !first ? carryRow : 0) + totalRow + after; // جمع این صفحه (چندصفحه‌ای) + جمع کل + بلوک آخر
        const midReserve = hasCarry ? 2 * carryRow : 0; // جمع این صفحه + نقل به صفحه‌ی بعد
        // همه‌ی باقی‌مانده روی همین صفحه جا می‌شود؟ ← صفحه‌ی آخر
        let rest = 0;
        for (let i = cursor; i < n; i++) rest += rowsH[i];
        if (rest <= avail - lastReserve) {
          const fillH = h('.ps-fill-m');
          const pad = p.fillRows && fillH > 0 ? Math.max(0, Math.floor((avail - lastReserve - rest) / fillH)) : 0;
          out.push({ start: cursor, end: n, first, last: true, pad });
          break;
        }
        avail -= midReserve;
        let used = 0;
        let end = cursor;
        while (end < n && used + rowsH[end] <= avail) used += rowsH[end++];
        if (end === cursor && cursor < n) end = cursor + 1; // ردیف بلندتر از صفحه
        // عنوان گروه تنها در پایین صفحه نماند
        if (end < n && end - 1 > cursor && root.querySelector(`tbody tr[data-r="${end - 1}"]`)?.hasAttribute('data-keep')) end--;
        if (end >= n) { // همه جا شد ولی بلوک آخر نه ← صفحه‌ی آخر فقط با انتقال، جمع و بلوک پایانی
          out.push({ start: cursor, end: n, first, last: false });
          out.push({ start: n, end: n, first: false, last: true });
          break;
        }
        out.push({ start: cursor, end, first, last: false });
        cursor = end;
      }
      setPages(out);
    };
    void measure();
    return () => { cancelled = true; };
  }, [p.rows, p.columns, orientation, paper]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── پس از صفحه‌بندی: اعلام آمادگی به کار چاپ ──
  useEffect(() => {
    if (pages) p.onReady();
  }, [pages]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── انتقال‌ها ──
  const carryAt = useMemo(() => {
    // carry[i] = مقادیر انتقالی پس از i ردیف عادی اول
    const base: Record<string, number> = {};
    for (const c of carryCols) base[c.key] = p.opening?.values[c.key] ?? 0;
    const acc: Record<string, number>[] = [{ ...base }];
    const cur = { ...base };
    p.rows.forEach((r) => {
      if (!isGroup(r) && !isSubtotal(r)) {
        for (const c of carryCols) {
          const v = c.value ? c.value(r as T) : 0;
          cur[c.key] = c.carry === 'sum' ? cur[c.key] + v : v;
        }
      }
      acc.push({ ...cur });
    });
    return acc;
  }, [p.rows, p.opening]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageSum = (start: number, end: number) => {
    const s: Record<string, number> = {};
    for (const c of carryCols) {
      if (c.carry !== 'sum') continue;
      s[c.key] = carryAt[end][c.key] - carryAt[start][c.key];
    }
    return s;
  };
  const showCarry = (c: SheetColumn<T>, v: number | undefined) => (v === undefined ? '' : c.carryRender ? c.carryRender(v) : sheetMoney(v));
  const cls = (c: SheetColumn<T>) => `ps-${c.align ?? 'start'}${c.wrap ? ' ps-wrap' : ''}`;

  // ستون برچسب ردیف‌های انتقال: ستون‌های پیش از نخستین ستون انتقالی ادغام می‌شوند
  const firstCarry = Math.max(0, p.columns.findIndex((c) => c.carry));
  const labelSpan = hasCarry ? firstCarry : p.columns.length;
  const carryRowEl = (label: ReactNode, values: Record<string, number | undefined>, cls: string, key?: string, balanceToo = true) => (
    <tr className={cls} key={key}>
      {labelSpan > 0 && <td colSpan={labelSpan} className="ps-label">{label}</td>}
      {p.columns.slice(labelSpan).map((c) => (
        <td key={c.key} className={`ps-${c.align ?? 'start'}`}>{c.carry && (c.carry === 'sum' || balanceToo) ? showCarry(c, values[c.key]) : ''}</td>
      ))}
    </tr>
  );

  const colgroup = (
    <colgroup>{p.columns.map((c) => <col key={c.key} style={{ width: `${(c.width / totalW) * 100}%` }} />)}</colgroup>
  );
  const thead = (
    <thead>
      {groups ? (
        <>
          <tr>
            {p.columns.reduce<{ label?: string; span: number; key: string }[]>((acc, c) => {
              const last = acc[acc.length - 1];
              if (c.group && last && last.label === c.group) last.span++;
              else acc.push({ label: c.group, span: 1, key: c.key });
              return acc;
            }, []).map((g) => {
              const col = p.columns.find((c) => c.key === g.key)!;
              return g.label ? <th key={g.key} colSpan={g.span} className="ps-grp">{g.label}</th> : <th key={g.key} rowSpan={2} className={g.key === 'line' ? 'ps-line-head' : undefined}>{col.header}</th>;
            })}
          </tr>
          <tr>{p.columns.filter((c) => c.group).map((c) => <th key={c.key} className={c.key === 'line' ? 'ps-line-head' : undefined}>{c.header}</th>)}</tr>
        </>
      ) : (
        <tr>{p.columns.map((c) => <th key={c.key} className={c.key === 'line' ? 'ps-line-head' : undefined}>{c.header}</th>)}</tr>
      )}
    </thead>
  );
  const rowEl = (r: SheetRow<T>, i: number, measure = false) => {
    const attrs = measure ? { 'data-r': i } : {};
    if (isGroup(r)) {
      return <tr key={i} className="ps-group" {...attrs} {...(measure ? { 'data-keep': '' } : {})}><td colSpan={p.columns.length}>{r.$group}</td></tr>;
    }
    if (isSubtotal(r)) {
      return (
        <tr key={i} className="ps-sub-total" {...attrs}>
          {labelSpan > 0 && <td colSpan={labelSpan} className="ps-label">{r.$subtotal}</td>}
          {p.columns.slice(labelSpan).map((c) => <td key={c.key} className={`ps-${c.align ?? 'start'}`}>{r.values[c.key] ?? ''}</td>)}
        </tr>
      );
    }
    return (
      <tr key={i} {...attrs}>
        {p.columns.map((c) => <td key={c.key} className={cls(c)}>{c.render(r as T, i)}</td>)}
      </tr>
    );
  };
  const header = (pageNo: number, pageCount: number) => (
    <>
      <div className="ps-hd">
        <div className="ps-co">
          {company?.logo && <img src={company.logo} alt="" className="ps-logo" />}
          <span>{company?.name ?? ''}</span>
        </div>
        <div className="ps-ti">{p.title}</div>
        <div className="ps-pg">{flow ? 'صفحه‌بندی خودکار' : <>صفحه {sheetNum(pageNo)} از {sheetNum(pageCount)}</>}</div>
      </div>
      <div className="ps-sub">
        <div>{p.meta?.[0]}</div><div>{p.meta?.[1]}</div><div>{p.meta?.[2]}</div>
      </div>
    </>
  );
  const footer = (
    <div className="ps-ft">
      <span>{p.footerNote ? p.footerNote : preparedBy ? `تهیه‌کننده: ${preparedBy}` : ''}</span>
      <span>تاریخ چاپ: {printedAt}</span>
      <span>ریکار — نرم‌افزار حسابداری ابری</span>
    </div>
  );
  const openingRow = p.opening
    ? carryRowEl(p.opening.label ?? 'مانده‌ی اول دوره', p.opening.values, 'ps-carry')
    : null;
  const grand = carryAt[carryAt.length - 1];
  const totalRow = p.totalLabel !== false && hasCarry ? carryRowEl(p.totalLabel ?? 'جمع کل', grand, 'ps-total') : null;

  return (
    <div className={`ps-doc${p.theme?.grid === 'rows' ? ' ps-rows' : ''}${p.theme?.zebra === false ? ' ps-nozebra' : ''}${p.theme?.variant === 'tax-official' ? ' ps-tax-official' : ''}`}
      style={{ ...(p.theme?.accent ? { '--ps-accent': p.theme.accent } : {}), ...(p.theme?.headBg ? { '--ps-head-bg': p.theme.headBg } : {}),
        ...(p.theme?.fontScale ? { '--ps-fs': String(p.theme.fontScale) } : {}) } as React.CSSProperties}>
      {!pages && (
        // ── اندازه‌گیری (خارج از دید؛ همان عرض و سبک چاپ) ──
        <div className="ps-measure" ref={measureRef}>
          <div className="ps-mm" style={{ height: '100mm' }} />
          {header(1, 1)}
          {p.info && <div className="ps-info">{p.info}</div>}
          <table className="ps-table">
            {colgroup}{thead}
            <tbody>
              {hasCarry && carryRowEl('نقل از صفحه‌ی قبل', grand, 'ps-carry ps-carry-m')}
              {p.opening && carryRowEl('مانده‌ی اول دوره', p.opening.values, 'ps-carry ps-opening-m')}
              {hasCarry && carryRowEl('جمع کل', grand, 'ps-total ps-total-m')}
              {p.fillRows && <tr className="ps-fill ps-fill-m">{p.columns.map((c) => <td key={c.key} />)}</tr>}
              {p.rows.map((r, i) => rowEl(r, i, true))}
            </tbody>
          </table>
          {p.after && <div className="ps-after">{p.after}</div>}
          {footer}
        </div>
      )}
      {pages && pages.map((pg, k) => {
        const multi = pages.length > 1;
        const sum = pageSum(pg.start, pg.end);
        return (
          <section className={`ps-page${flow ? ' ps-flow' : ''}`} key={k}>
            {header(k + 1, pages.length)}
            {pg.first && p.info && <div className="ps-info">{p.info}</div>}
            <table className="ps-table">
              {colgroup}{thead}
              <tbody>
                {pg.first ? openingRow : hasCarry && !p.hideCarryRows && carryRowEl('نقل از صفحه‌ی قبل', carryAt[pg.start], 'ps-carry')}
                {p.rows.length === 0 && pg.first && (
                  <tr><td colSpan={p.columns.length} className="ps-empty">{p.emptyText ?? 'موردی برای نمایش نیست'}</td></tr>
                )}
                {p.rows.slice(pg.start, pg.end).map((r, j) => <Fragment key={pg.start + j}>{rowEl(r, pg.start + j)}</Fragment>)}
                {Array.from({ length: pg.pad ?? 0 }, (_, j) => <tr className="ps-fill" key={`f${j}`}>{p.columns.map((c) => <td key={c.key} />)}</tr>)}
                {hasCarry && !p.hideCarryRows && (!pg.last || (multi && pg.end > pg.start)) && carryRowEl('جمع این صفحه', sum, 'ps-carry', 'ps', false)}
                {hasCarry && !p.hideCarryRows && !pg.last && carryRowEl('نقل به صفحه‌ی بعد', carryAt[pg.end], 'ps-carry')}
                {pg.last && totalRow}
              </tbody>
            </table>
            {!flow && pg.last && p.after && p.afterAtBottom && <div style={{ flex: 1 }} />}
            {pg.last && p.after && <div className="ps-after">{p.after}</div>}
            {footer}
          </section>
        );
      })}
      {pages && p.appendix?.map((node, i) => <section className="ps-page ps-appendix" key={`ax${i}`}>{node}</section>)}
    </div>
  );
}

/** کار چاپ: portal، سبک کاغذ و یک بار پنجره‌ی چاپ پس از آماده‌شدن همه‌ی اسناد */
function PrintJob({ orientation = 'portrait', paper = 'a4', count, onDone, children }: {
  orientation?: 'portrait' | 'landscape'; paper?: 'a4' | 'a5'; count: number; onDone: () => void;
  children: (onReady: () => void) => ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const geo = GEO[paper][orientation];
  const [ready, setReady] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || ready < count) return;
    done.current = true;
    document.documentElement.classList.add('ps-printing');
    const after = () => {
      window.removeEventListener('afterprint', after);
      document.documentElement.classList.remove('ps-printing');
      onDone();
    };
    window.addEventListener('afterprint', after);
    const t = window.setTimeout(() => window.print(), 120);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', after);
      document.documentElement.classList.remove('ps-printing');
    };
  }, [ready, count]); // eslint-disable-line react-hooks/exhaustive-deps
  const sheet = (
    <div className="ps-root" dir="rtl">
      <style>{CSS(orientation, geo.w - 2 * MARGIN, geo.h - 2 * MARGIN - 1.5, paper)}</style>
      {children(() => setReady((r) => r + 1))}
    </div>
  );
  // portal فقط پس از mount: رندر سرور و نخستین رندر مرورگر هر دو null (وگرنه ناهمخوانی hydration — React #418)
  return mounted ? createPortal(sheet, document.body) : null;
}

/** چاپ یک سند */
export function PrintSheet<T>(p: PrintSheetProps<T>) {
  return (
    <PrintJob orientation={p.orientation} paper={p.paper} count={1} onDone={p.onDone}>
      {(onReady) => <SheetDoc<T> {...p} onReady={onReady} />}
    </PrintJob>
  );
}

/** پیش‌نمایش زنده (قالب‌ساز): همان سند، همان سبک و همان صفحه‌بندی چاپ — روی صفحه به شکل برگه‌های کاغذ؛ بدون پنجره‌ی چاپ.
 *  برای صفحه‌بندی دوباره پس از تغییر تنظیمات، با key تازه سوار شود. */
export function PrintSheetPreview<T>(p: Omit<PrintSheetProps<T>, 'onDone'>) {
  const orientation = p.orientation ?? 'portrait';
  const paper = p.paper ?? 'a4';
  const geo = GEO[paper][orientation];
  const preview = `
.ps-preview .ps-root { position: static !important; left: auto !important; top: auto !important; visibility: visible !important; z-index: auto !important; width: ${geo.w}mm !important; margin: 0 auto !important; }
.ps-preview .ps-page { background: #fff !important; width: ${geo.w}mm !important; height: ${geo.h}mm !important; padding: ${MARGIN}mm !important; margin: 0 auto 6mm !important; box-shadow: 0 1px 8px rgba(15, 23, 42, 0.18) !important; }
.ps-preview .ps-page.ps-flow { height: auto !important; min-height: ${geo.h}mm !important; overflow: visible !important; }
.ps-preview .ps-measure { position: absolute !important; left: -10000px !important; visibility: hidden !important; }`;
  return (
    <div className="ps-preview" dir="rtl">
      <div className="ps-root">
        <style>{CSS(orientation, geo.w - 2 * MARGIN, geo.h - 2 * MARGIN - 1.5, paper) + preview}</style>
        <SheetDoc<T> {...p} onDone={() => {}} onReady={() => {}} />
      </div>
    </div>
  );
}

/** چاپ چند سند در یک کار چاپ (هر سند از صفحه‌ی تازه با شماره‌گذاری خودش؛ مثلاً چاپ گروهی اسناد حسابداری) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BatchDoc = Omit<PrintSheetProps<any>, 'onDone' | 'orientation' | 'paper'>;
export function PrintBatch({ docs, orientation, paper, onDone }: {
  docs: BatchDoc[]; orientation?: 'portrait' | 'landscape'; paper?: 'a4' | 'a5'; onDone: () => void;
}) {
  return (
    <PrintJob orientation={orientation} paper={paper} count={docs.length} onDone={onDone}>
      {(onReady) => docs.map((d, i) => <SheetDoc key={i} {...d} orientation={orientation} paper={paper} onDone={onDone} onReady={onReady} />)}
    </PrintJob>
  );
}

/** سبک چاپ: ظریف و رسمی؛ اندازه‌ها به میلی‌متر/پوینت تا اندازه‌گیری و چاپ یکی باشد */
// همه‌ی اعلان‌ها !important و با پیشوند .ps-root: print.css سراسری (قلم/فاصله/شکست خط جدول‌ها با !important برای چاپ صفحه‌ی وب)
// نباید روی برگه اثر بگذارد؛ وگرنه اندازه‌گیری (صفحه) و چاپ متفاوت می‌شود و صفحه‌بندی به هم می‌ریزد.
const CSS = (orientation: 'portrait' | 'landscape', contentW: number, pageH: number, paper: 'a4' | 'a5') => isolate(RAW_CSS(orientation, contentW, pageH, paper));
function isolate(css: string) {
  return css
    .replace(/(^|\n|\})\s*(\.ps-[^{@]*)\{/g, (_m, pre, sel) => `${pre}\n${sel.split(',').map((x: string) => (x.trim().startsWith('.ps-root') ? x.trim() : `.ps-root ${x.trim()}`)).join(', ')} {`)
    .replace(/:\s*([^;{}]+?)\s*;/g, (m, v) => (v.includes('!important') ? m : `: ${v} !important;`));
}
const RAW_CSS = (orientation: 'portrait' | 'landscape', contentW: number, pageH: number, paper: 'a4' | 'a5') => `
@media print {
  /* فقط هنگام چاپ برگه (style درون برگه، پس از print.css سراسری ← غالب): اندازه/جهت کاغذ و حاشیه؛ شماره‌صفحه‌ی مرورگر خاموش (شماره در سربرگ است) */
  @page { size: ${paper.toUpperCase()} ${orientation}; margin: ${MARGIN}mm; @top-right { content: none; } @bottom-center { content: none; } @bottom-left { content: none; } @bottom-right { content: none; } }
}
.ps-root { position: fixed; top: 0; left: -10000px; width: ${contentW}mm; visibility: hidden; z-index: -1; }
.ps-root, .ps-root * { box-sizing: border-box; }
.ps-root { direction: rtl; color: #111; font-family: "Vazir", "Vazirmatn", Tahoma, sans-serif; font-size: ${paper === 'a4' ? '9pt' : '8.25pt'}; line-height: 1.35; }
.ps-measure { width: ${contentW}mm; }
.ps-doc { font-size: calc(${paper === 'a4' ? '9pt' : '8.25pt'} * var(--ps-fs, 1)); }
.ps-doc .ps-table, .ps-doc .ps-table th, .ps-doc .ps-table td, .ps-doc .ps-info { font-size: calc(${paper === 'a4' ? '9pt' : '8.25pt'} * var(--ps-fs, 1)); }
.ps-doc.ps-rows .ps-table th, .ps-doc.ps-rows .ps-table td { border-left-color: transparent; border-right-color: transparent; }
.ps-doc.ps-nozebra .ps-table tbody tr td { background: transparent; }
.ps-doc.ps-nozebra .ps-table tbody tr.ps-carry td, .ps-doc.ps-nozebra .ps-table tbody tr.ps-total td { background: #eef0f3; }
.ps-page { width: ${contentW}mm; height: ${pageH}mm; display: flex; flex-direction: column; break-after: page; overflow: hidden; }
.ps-doc:last-child > .ps-page:last-child { break-after: auto; }
.ps-page.ps-flow { height: auto; min-height: ${pageH}mm; display: block; overflow: visible; break-after: auto; }
.ps-flow .ps-table { break-inside: auto; }
.ps-flow .ps-table thead { display: table-header-group; }
.ps-flow .ps-table tr, .ps-flow .ps-table td, .ps-flow .ps-info, .ps-flow .ps-after, .ps-flow .ps-box { break-inside: auto; page-break-inside: auto; overflow: visible; max-height: none; }
.ps-flow .ps-sum, .ps-flow .ps-parties { display: block; }
.ps-flow .ps-sign { break-inside: avoid; }
.ps-flow .ps-ft { margin-top: 3mm; }
.ps-hd { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding-bottom: 1.2mm; border-bottom: ${paper === 'a5' ? '0' : '1.2pt solid var(--ps-accent, #111)'}; }
.ps-co { display: flex; align-items: center; gap: 2mm; font-weight: 700; font-size: 10pt; }
.ps-logo { width: 9mm; height: 9mm; object-fit: contain; }
.ps-ti { font-weight: 800; font-size: 13pt; text-align: center; letter-spacing: -0.2px; color: var(--ps-accent, #111); }
.ps-pg { text-align: left; font-size: 8pt; color: #333; }
.ps-sub { display: grid; grid-template-columns: 1fr auto 1fr; gap: 3mm; padding: 1mm 0 1.4mm; font-size: 7.8pt; color: #222; border-bottom: ${paper === 'a5' ? '0' : '0.4pt solid #888'}; margin-bottom: 1.6mm; }
.ps-sub > :nth-child(2) { text-align: center; } .ps-sub > :last-child { text-align: left; }
.ps-info { margin-bottom: 1.6mm; font-size: 8pt; }
.ps-table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 0; font-size: 8pt; page-break-inside: auto; }
.ps-table th, .ps-table td { line-height: 1.35; font-size: ${paper === 'a4' ? '9pt' : '8.25pt'}; word-break: normal; overflow-wrap: ${paper === 'a5' ? 'anywhere' : 'normal'}; color: #111; border: 0.4pt solid #555; padding: 0.45mm ${paper === 'a5' ? '.65mm' : '1mm'}; white-space: ${paper === 'a5' ? 'normal' : 'nowrap'}; overflow: hidden; text-overflow: ${paper === 'a5' ? 'clip' : 'ellipsis'}; }
.ps-table td { height: 4.9mm; }
.ps-table thead th { background: var(--ps-head-bg, #e8ebef); font-weight: 700; font-size: ${paper === 'a4' ? '8.6pt' : '8pt'}; text-align: center; border-color: #444; white-space: normal; overflow-wrap: anywhere; text-overflow: clip; line-height: 1.2; }
.ps-table thead th.ps-line-head { writing-mode: ${paper === 'a4' ? 'vertical-rl' : 'horizontal-tb'}; direction: ${paper === 'a4' ? 'ltr' : 'rtl'}; text-orientation: mixed; white-space: nowrap; }
.ps-table thead th.ps-grp { background: #dde2e8; }
.ps-table tbody tr:nth-child(even):not(.ps-carry):not(.ps-total):not(.ps-group):not(.ps-sub-total):not(.ps-fill) td { background: #f7f8fa; }
.ps-num { text-align: left; direction: ltr; font-variant-numeric: tabular-nums; }
.ps-center { text-align: center; }
.ps-table td.ps-wrap { white-space: normal; overflow-wrap: anywhere; text-overflow: clip; }
.ps-carry td { background: #eef0f3; font-weight: 700; }
.ps-total td { background: #dfe3e8; font-weight: 800; border-top: 1pt solid #111; }
.ps-group td { background: #f0f2f5; font-weight: 700; }
.ps-sub-total td { font-weight: 700; border-top: 0.8pt solid #333; }
.ps-label { text-align: right; }
.ps-empty { text-align: center; color: #666; padding: 4mm; }
.ps-after { margin-top: 2mm; }
.ps-table tr.ps-fill td { background: transparent; border-top-color: transparent; border-bottom-color: transparent; }
.ps-parties { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm; }
.ps-parties.ps-parties-single { width: 100%; grid-template-columns: minmax(0, 1fr); }
.ps-party { border: 0.6pt solid #333; }
.ps-party-h { background: var(--ps-head-bg, #e8ebef); font-weight: 700; padding: 0.8mm 1.6mm; border-bottom: 0.6pt solid #333; }
.ps-party-b { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6mm 3mm; padding: 1mm 1.6mm; }
.ps-party-b .ps-wide { grid-column: 1 / -1; }
.ps-party-b b { color: #444; font-weight: 600; margin-left: 1.2mm; }
.ps-parties-single .ps-party-b { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; width: 100%; gap: 1mm 5mm; }
.ps-parties-single .ps-party-b > div { white-space: nowrap; min-width: 0; }
.ps-parties-single .ps-party-b .ps-wide { flex: 0 1 auto; }
.ps-tax-official .ps-hd { border-bottom: 1pt solid #111; padding-bottom: 1mm; }
.ps-tax-official .ps-ti { font-size: 15pt; }
.ps-tax-official .ps-sub { border-bottom: 1pt solid #111; margin-bottom: 1mm; }
.ps-tax-official .ps-parties { grid-template-columns: minmax(0, 1fr); gap: 1mm; }
.ps-tax-official .ps-party { border: 1pt solid #111; }
.ps-tax-official .ps-party-h { padding: .55mm 1mm; text-align: center; border-bottom: 1pt solid #111; background: #d9d9d9; }
.ps-tax-official .ps-party-b { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .45mm 3mm; padding: .8mm 1.2mm; }
.ps-tax-official .ps-party-b .ps-wide { grid-column: auto; }
.ps-tax-official .ps-party-b .ps-party-name, .ps-tax-official .ps-party-b .ps-party-address { grid-column: span 2; }
.ps-tax-official .ps-table th, .ps-tax-official .ps-table td { border-color: #111; }
.ps-tax-official .ps-table thead th { background: #e0e0e0; }
.ps-tax-official .ps-sum { grid-template-columns: 1fr 78mm; gap: 1mm; }
.ps-tax-official .ps-box { border-color: #111; }
.ps-sum { display: grid; grid-template-columns: 1fr ${paper === 'a5' ? '50mm' : '68mm'}; gap: 3mm; align-items: start; }
.ps-sum .ps-box:first-child { margin-top: 0; }
.ps-sum table td { height: 5.2mm; }
.ps-appendix { align-items: center; justify-content: center; }
.ps-attach-head { align-self: stretch; font-size: 8pt; padding-bottom: 1mm; margin-bottom: 2mm; border-bottom: 0.4pt solid #888; }
.ps-attach-img { max-width: 100%; max-height: 260mm; object-fit: contain; }
.ps-ft { margin-top: auto; padding-top: 1mm; border-top: 0.4pt solid #888; display: flex; justify-content: space-between; font-size: 7pt; color: #444; }
.ps-sign { display: grid; grid-template-columns: repeat(var(--n, 4), 1fr); gap: 6mm; margin-top: 7mm; text-align: center; font-size: 8pt; }
.ps-sign > div { border-top: 0; padding-top: 1mm; min-height: 15mm; }
.ps-kv { display: grid; grid-template-columns: repeat(var(--c, 4), 1fr); border: 0.4pt solid #555; }
.ps-kv > div { padding: 0.8mm 1.4mm; border-left: 0.4pt solid #bbb; border-bottom: 0.4pt solid #ddd; }
.ps-kv b { color: #444; font-weight: 600; margin-left: 1.5mm; }
.ps-box { border: 0.4pt solid #555; padding: 1mm 1.5mm; margin-top: 1.2mm; white-space: pre-line; overflow-wrap: anywhere; }
@media print {
  html.ps-printing body > *:not(.ps-root) { display: none !important; }
  /* CSS چاپ قدیمی صفحه‌ها (مثلاً body * { visibility: hidden }) برگه را پنهان نکند */
  html.ps-printing .ps-root, html.ps-printing .ps-root * { visibility: visible !important; }
  html.ps-printing .ps-root { position: static !important; left: auto !important; visibility: visible !important; z-index: auto !important; display: block !important; }
  html.ps-printing body { margin: 0 !important; font-size: 8pt !important; }
}
`;

/** امضاها (فقط صفحه‌ی آخر) */
export function SheetSignatures({ labels }: { labels: string[] }) {
  return <div className="ps-sign" style={{ ['--n' as string]: labels.length }}>{labels.map((l) => <div key={l}>{l}</div>)}</div>;
}

/** جدول کلید/مقدار فشرده برای اطلاعات سند (صفحه‌ی اول) */
export function SheetInfo({ items, cols = 4, note }: { items: { k: string; v: ReactNode }[]; cols?: number; note?: ReactNode }) {
  return (
    <>
      <div className="ps-kv" style={{ ['--c' as string]: cols }}>{items.map((x) => <div key={x.k}><b>{x.k}:</b>{x.v}</div>)}</div>
      {note && <div className="ps-box">{note}</div>}
    </>
  );
}

/** usePrintSheet — شروع چاپ: job را تنظیم کن و <PrintSheet onDone={done} /> را فقط هنگام job رندر کن */
export function usePrintSheet() {
  const [job, setJob] = useState(0);
  return { printing: job > 0, key: job, start: () => setJob((j) => j + 1), done: () => setJob(0) };
}

/** چاپ با رویداد «rekar:print-request» (دکمه‌ی چاپ صفحه): [در حال چاپ، پایان] */
export function usePrintRequest(): [boolean, () => void] {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const onReq = () => setPrinting(true);
    window.addEventListener('rekar:print-request', onReq);
    return () => window.removeEventListener('rekar:print-request', onReq);
  }, []);
  return [printing, () => setPrinting(false)];
}
/** درخواست چاپ برای نمای چاپ سوارشده‌ی صفحه */
export const requestPrint = () => window.dispatchEvent(new Event('rekar:print-request'));
