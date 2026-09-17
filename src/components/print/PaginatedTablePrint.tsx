'use client';

import { useMemo } from 'react';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

export type PrintColumn = {
  header: string;
  /** عرض ستون در چاپ — مثلاً '18mm' یا '1fr' */
  width?: string;
  align?: 'start' | 'center' | 'end';
  /** اعداد را tabular و چپ‌چین می‌کند */
  numeric?: boolean;
};

export type PrintTableProps = {
  /** کلاس یکتا برای ایزوله‌کردن استایل چاپ */
  printClass: string;
  title: string;
  tenantName?: string;
  /** خطوط توضیحی زیر عنوان: بازه، انبار، کالا */
  meta?: string[];
  columns: PrintColumn[];
  /** هر ردیف: آرایه‌ی سلول‌ها (ReactNode یا متن) */
  rows: (string | number | null | undefined)[][];
  /** سطر جمع — در آخرین صفحه چاپ می‌شود */
  totals?: (string | number | null | undefined)[];
  /** ردیف‌های ثابت بالای جدول (مثلاً «مانده ابتدای دوره» در کاردکس) */
  leadRows?: (string | number | null | undefined)[][];
  orientation?: 'portrait' | 'landscape';
};

const DASH = '—';

/**
 * PaginatedTablePrint — چاپ حرفه‌ای هر گزارش جدولی.
 *
 * چرا به‌جای PrintLayout ساده: در چاپ چندصفحه‌ای، PrintLayout سربرگ را
 * تکرار نمی‌کند و ردیف را وسط می‌شکند. اینجا ارتفاع هر ردیف واقعاً اندازه‌گیری
 * می‌شود (یا در گزارش بزرگ، نمونه‌برداری می‌شود) و شکست صفحه دقیق است:
 * سربرگ و شماره‌ی صفحه در هر برگه، «ادامه در صفحه‌ی بعد» در پایان صفحات میانی.
 */
export function PaginatedTablePrint({
  printClass, title, tenantName, meta = [],
  columns, rows, totals, leadRows = [],
  orientation = 'portrait',
}: PrintTableProps) {
  const allRows = useMemo(() => [...leadRows, ...rows], [leadRows, rows]);

  // متن نماینده‌ی هر ردیف — برای تخمین ارتفاع در گزارش‌های بزرگ
  const rowTexts = useMemo(
    () => allRows.map((r) => r.map((c) => (c ?? '')).join(' ')),
    [allRows],
  );

  const isLandscape = orientation === 'landscape';
  const { measureRef, measureIndices, pages: ranges, ready } = useMeasuredPagination(allRows.length, {
    rowTexts,
    firstBodyHeight: isLandscape ? 440 : 700,
    middleBodyHeight: isLandscape ? 500 : 780,
    lastBodyHeight: isLandscape ? 460 : 720,
    footerRowsHeight: totals ? 36 : 0,
    rebalanceLastTwoPages: true,
  });

  const cell = (v: string | number | null | undefined) =>
    v === null || v === undefined || v === '' ? DASH : String(v);

  const colStyle = (c: PrintColumn): React.CSSProperties => ({
    width: c.width,
    textAlign: c.align ?? (c.numeric ? 'end' : 'start'),
    fontVariantNumeric: c.numeric ? 'tabular-nums' : undefined,
  });

  const pageCount = Math.max(1, ranges.length);

  return (
    <>
      {/* پاس اندازه‌گیری — خارج از دید */}
      <table
        aria-hidden="true"
        style={{
          position: 'fixed', top: 0, left: '-99999px',
          width: isLandscape ? '273mm' : '186mm',
          borderCollapse: 'collapse',
          fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
          fontSize: '9.4px', pointerEvents: 'none', zIndex: -1,
        }}
      >
        <tbody ref={measureRef}>
          {measureIndices.map((i) => (
            <tr key={`m-${printClass}-${i}`} data-measure-row>
              <td style={{ padding: '6px 8px', lineHeight: 1.55 }}>
                {rowTexts[i] || DASH}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={printClass} style={{ display: 'none' }}>
        {(ready ? ranges : [{ start: 0, end: allRows.length }]).map((range, pi) => {
          const isLast = pi === pageCount - 1;
          return (
            <section className="ptp-page" key={`p-${pi}`}>
              <header className="ptp-header">
                <div className="ptp-tenant">{tenantName ?? ''}</div>
                <div className="ptp-title">{title}</div>
                <div className="ptp-page-no">
                  صفحه {toFaDigits(pi + 1)} از {toFaDigits(pageCount)}
                </div>
              </header>

              {meta.length > 0 && (
                <div className="ptp-meta">
                  {meta.map((m, i) => <span key={i}>{m}</span>)}
                </div>
              )}

              <table className="ptp-table">
                <thead>
                  <tr>
                    {columns.map((c, i) => (
                      <th key={i} style={colStyle(c)}>{c.header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allRows.slice(range.start, range.end).map((row, ri) => (
                    <tr key={`r-${range.start + ri}`} className={range.start + ri < leadRows.length ? 'ptp-lead' : ''}>
                      {columns.map((c, ci) => (
                        <td key={ci} style={colStyle(c)}>{cell(row[ci])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {isLast && totals && (
                  <tfoot>
                    <tr>
                      {columns.map((c, ci) => (
                        <td key={ci} style={colStyle(c)}>{cell(totals[ci])}</td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>

              {!isLast && <div className="ptp-continue">ادامه در صفحه‌ی بعد…</div>}
            </section>
          );
        })}
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .${printClass}, .${printClass} * { visibility: visible !important; }

          @page { size: A4 ${orientation}; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .${printClass} {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #94a3b8;
            --line: #d8dee8;
            --soft: #f8fafc;
            display: block !important;
            position: absolute;
            inset: 0;
            direction: rtl;
            color: var(--ink);
            background: #fff;
            font-family: Vazirmatn, Vazir, Tahoma, Arial, sans-serif;
          }

          .${printClass} .ptp-page {
            width: ${isLandscape ? '297mm' : '210mm'};
            height: ${isLandscape ? '210mm' : '297mm'};
            overflow: hidden;
            padding: ${isLandscape ? '10mm 10mm 8mm' : '12mm 12mm 10mm'};
            background: #fff;
            display: flex;
            flex-direction: column;
            page-break-after: always;
            break-after: page;
          }
          .${printClass} .ptp-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .${printClass} .ptp-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 8px;
            border-bottom: 1.2px solid var(--line);
          }
          .${printClass} .ptp-tenant { font-size: 10px; color: var(--ink-2); }
          .${printClass} .ptp-title { font-size: 13px; font-weight: 700; text-align: center; }
          .${printClass} .ptp-page-no { font-size: 9px; color: var(--ink-3); text-align: left; }

          .${printClass} .ptp-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            padding: 6px 0;
            font-size: 9px;
            color: var(--ink-2);
          }

          .${printClass} .ptp-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9.4px;
            margin-top: 4px;
          }
          .${printClass} .ptp-table th {
            background: var(--soft);
            border: 0.6px solid var(--line);
            padding: 5px 6px;
            font-weight: 700;
            font-size: 9px;
          }
          .${printClass} .ptp-table td {
            border: 0.6px solid var(--line);
            padding: 5px 6px;
            line-height: 1.55;
            vertical-align: top;
          }
          .${printClass} .ptp-table tr.ptp-lead td {
            background: var(--soft);
            font-weight: 600;
          }
          .${printClass} .ptp-table tfoot td {
            background: var(--soft);
            font-weight: 700;
            border-top: 1.2px solid var(--line);
          }

          .${printClass} .ptp-continue {
            margin-top: auto;
            padding-top: 6px;
            font-size: 8.5px;
            color: var(--ink-3);
            text-align: center;
          }
        }
      `}</style>
    </>
  );
}

function toFaDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}
