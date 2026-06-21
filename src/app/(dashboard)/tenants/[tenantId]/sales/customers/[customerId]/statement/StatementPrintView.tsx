'use client';

import { useMemo, useEffect, useRef } from 'react';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { CustomerStatement, Tenant } from '@/types/api';
import { buildStatementPagesFromRanges } from '@/lib/print/statementPagination';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

type Props = {
  statement: CustomerStatement;
  tenant?: Tenant | null;
  printDate: string;
};

const DASH = '—';

const ENTRY_TYPE_LABEL: Record<string, string> = {
  invoice: 'فاکتور',
  payment: 'دریافت',
  return: 'برگشت',
};

export function StatementPrintView({ statement, tenant = null, printDate }: Props) {
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const entries = statement.entries;
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(entries.length, {
    firstBodyHeight: 560,
    middleBodyHeight: 880,
    lastBodyHeight: 430,
    carryRowHeight: 32,
    footerRowsHeight: 64,
  });
  const pages = useMemo(
    () => buildStatementPagesFromRanges(entries, Number(statement.opening_balance), ranges),
    [entries, statement.opening_balance, ranges],
  );
  const totalPages = pages.length;

  const printRequested = useRef(false);
  useEffect(() => {
    const onReq = () => { printRequested.current = true; tryPrint(); };
    const tryPrint = () => {
      if (printRequested.current && ready) {
        printRequested.current = false;
        window.setTimeout(() => window.print(), 60);
      }
    };
    window.addEventListener('rekar:print-request', onReq);
    tryPrint();
    return () => window.removeEventListener('rekar:print-request', onReq);
  }, [ready]);

  return (
    <>
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '11px', pointerEvents: 'none', zIndex: -1 }}
      >
        <tbody ref={measureRef}>
          {entries.map((e, i) => (
            <tr key={`m-stm-${e.entry_type}-${e.document_id}-${i}`} data-measure-row>
              <td style={{ padding: '8px 6px', lineHeight: 1.5 }}>
                {formatIsoJalali(e.date, DASH)} — {ENTRY_TYPE_LABEL[e.entry_type] || e.entry_type} #{toFa(e.document_num)} — {e.description || DASH}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    <section className="statement-print" aria-hidden="true">
      <style>{`
        .statement-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .statement-print, .statement-print * { visibility: visible !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .statement-print {
            --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
            --line2: #f3f4f6; --accent: #2451a8; --soft: #f7f9fc;
            --debit: #2451a8; --credit: #15803d; --warn: #b04135;
            display: block !important; position: absolute; inset: 0; background: #fff;
            color: var(--ink); direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif;
          }

          .stm-sheet {
            width: 210mm; height: 297mm; padding: 14mm 12mm 12mm; background: #fff;
            display: grid; grid-template-rows: auto auto 1fr auto;
            page-break-after: always; break-after: page;
            box-sizing: border-box; overflow: hidden;
          }
          .stm-sheet:last-child { page-break-after: auto; break-after: auto; }

          .stm-head { grid-row: 1; }
          .stm-top-extras { grid-row: 2; }
          .stm-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 12px; }
          .stm-foot-wrap { grid-row: 4; }

          .stm-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
          .stm-brand { display: flex; align-items: center; gap: 10px; }
          .stm-logo { width: 40px; height: 40px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 19px; font-weight: 900; }
          .stm-brand-name { font-size: 15px; font-weight: 800; }
          .stm-brand-sub { font-size: 9.5px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
          .stm-title { text-align: center; }
          .stm-title h1 { font-size: 18px; font-weight: 800; margin: 0; line-height: 1.1; }
          .stm-title .sub { font-size: 11px; color: var(--ink2); margin-top: 4px; font-weight: 600; }
          .stm-title .page-of { display: block; font-size: 10px; font-weight: 600; color: var(--ink3); margin-top: 3px; }
          .stm-corner { text-align: left; direction: ltr; }
          .stm-corner .lbl { font-size: 9.5px; color: var(--ink3); font-weight: 600; }
          .stm-corner .val { font-size: 12px; font-weight: 800; color: var(--ink); margin-top: 2px; }

          .stm-customer { margin-top: 10px; padding: 10px; background: var(--soft); border-radius: 6px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .stm-customer .k { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 3px; }
          .stm-customer .v { font-size: 12px; font-weight: 700; color: var(--ink); }
          .stm-customer .v.ltr { direction: ltr; text-align: right; font-feature-settings: "tnum"; }

          .stm-summary { margin-top: 10px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
          .stm-summary-cell { padding: 8px 10px; border-left: 1px solid var(--line); }
          .stm-summary-cell:last-child { border-left: none; }
          .stm-summary-cell .k { font-size: 9.5px; color: var(--ink3); font-weight: 700; margin-bottom: 3px; }
          .stm-summary-cell .v { font-size: 13px; font-weight: 800; font-feature-settings: "tnum"; }
          .stm-summary-cell .v.warn { color: var(--warn); }
          .stm-summary-cell .v.success { color: var(--credit); }

          .stm-table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
          .stm-table tr { page-break-inside: avoid; break-inside: avoid; }
          .stm-table th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 10px; padding: 7px 6px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
          .stm-table td { padding: 7px 6px; border-bottom: 1px solid var(--line2); vertical-align: middle; }
          .stm-table .date { text-align: center; direction: ltr; font-feature-settings: "tnum"; color: var(--ink2); width: 72px; }
          .stm-table .type { text-align: center; font-size: 9.5px; width: 60px; }
          .stm-table .type .pill { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 9px; font-weight: 700; }
          .stm-table .type .invoice { background: #dbeafe; color: #1e40af; }
          .stm-table .type .payment { background: #dcfce7; color: #15803d; }
          .stm-table .type .return { background: #fef3c7; color: #b45309; }
          .stm-table .doc-num { text-align: center; font-family: monospace; font-feature-settings: "tnum"; color: var(--ink2); width: 60px; }
          .stm-table .desc { color: var(--ink2); }
          .stm-table .amt { text-align: end; padding-left: 10px; font-feature-settings: "tnum"; width: 90px; }
          .stm-table .amt.dash { text-align: center; direction: rtl; padding-left: 6px; padding-right: 6px; }
          .stm-table .amt.d { color: var(--debit); }
          .stm-table .amt.c { color: var(--credit); }
          .stm-table .bal { text-align: end; padding-left: 10px; font-feature-settings: "tnum"; font-weight: 700; width: 95px; }
          .stm-table .bal.warn { color: var(--warn); }
          .stm-table .bal.zero { color: var(--ink3); font-weight: 400; }

          .stm-table .opening td { background: #f8fafc; border-top: 1px solid var(--ink2); border-bottom: 1px solid var(--line); padding: 8px 6px; font-weight: 700; font-size: 10.5px; }
          .stm-table .opening .lbl { color: var(--ink2); }
          .stm-table .carry-from td { background: #fff7ed; border-top: 1px solid var(--ink2); border-bottom: 1px dashed var(--line); padding: 7px 6px; font-weight: 700; font-size: 10.5px; }
          .stm-table .carry-from .lbl { color: var(--ink2); }
          .stm-table .page-subtotal td { background: var(--soft); border-top: 1px dashed var(--ink2); padding: 7px 6px; font-weight: 700; font-size: 10.5px; color: var(--ink2); }
          .stm-table .page-subtotal .lbl { text-align: right; padding-right: 10px; }
          .stm-table .carry-to td { background: #eff6ff; border-top: 1px dashed var(--line); border-bottom: 1px solid var(--ink2); padding: 7px 6px; font-weight: 800; font-size: 10.5px; }
          .stm-table .carry-to .lbl { color: var(--ink2); }
          .stm-table .grand-total td { background: var(--soft); border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); padding: 9px 6px; font-weight: 800; font-size: 11px; }
          .stm-table .grand-total .lbl { text-align: right; padding-right: 10px; }

          .stm-cont-note { margin-top: 6px; text-align: center; font-size: 10px; color: var(--ink3); font-weight: 700; padding: 4px; border: 1px dashed var(--line); border-radius: 5px; }


          .stm-foot { padding-top: 8px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: var(--ink3); font-weight: 500; }
          .stm-foot .left { display: flex; gap: 14px; }
          .stm-foot b { color: var(--ink2); font-weight: 700; }
        }
      `}</style>

      {pages.map((page, pageIdx) => (
        <div className="stm-sheet" key={`stm-page-${page.startIndex}`}>
          <div className="stm-head">
            <div className="stm-brand">
              <div className="stm-logo">{tenantInitial}</div>
              <div>
                <div className="stm-brand-name">{tenantName}</div>
                <div className="stm-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="stm-title">
              <h1>صورتحساب مشتری</h1>
              <div className="sub">از {formatIsoJalali(statement.from_date, DASH)} تا {formatIsoJalali(statement.to_date, DASH)}</div>
              {totalPages > 1 && (
                <span className="page-of">صفحه {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>
              )}
            </div>
            <div className="stm-corner">
              <div className="lbl">کد مشتری</div>
              <div className="val">{toFa(statement.customer_code || DASH)}</div>
            </div>
          </div>

            <div className="stm-top-extras">
          {page.isFirst && (
            <>
              <div className="stm-customer">
                <div>
                  <div className="k">نام مشتری</div>
                  <div className="v">{statement.customer_name}</div>
                </div>
                <div>
                  <div className="k">دوره گزارش</div>
                  <div className="v">{formatIsoJalali(statement.from_date, DASH)} تا {formatIsoJalali(statement.to_date, DASH)}</div>
                </div>
              </div>

              <div className="stm-summary">
                <div className="stm-summary-cell">
                  <div className="k">مانده ابتدای دوره</div>
                  <div className={`v ${Number(statement.opening_balance) > 0 ? 'warn' : ''}`}>{formatNumber(statement.opening_balance)}</div>
                </div>
                <div className="stm-summary-cell">
                  <div className="k">جمع بدهکار</div>
                  <div className="v">{formatNumber(statement.total_debit)}</div>
                </div>
                <div className="stm-summary-cell">
                  <div className="k">جمع بستانکار</div>
                  <div className="v success">{formatNumber(statement.total_credit)}</div>
                </div>
                <div className="stm-summary-cell">
                  <div className="k">مانده پایان دوره</div>
                  <div className={`v ${Number(statement.closing_balance) > 0 ? 'warn' : ''}`}>{formatNumber(statement.closing_balance)}</div>
                </div>
              </div>
            </>
          )}
            </div>

            <div className="stm-body">
          <table className="stm-table">
            <colgroup>
              <col style={{ width: '12%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: 'auto' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '15%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>نوع سند</th>
                <th>شماره</th>
                <th style={{ textAlign: 'right' }}>شرح</th>
                <th>بدهکار</th>
                <th>بستانکار</th>
                <th>مانده</th>
              </tr>
            </thead>
            <tbody>
              {page.isFirst ? (
                <tr className="opening">
                  <td className="date">{formatIsoJalali(statement.from_date, DASH)}</td>
                  <td colSpan={3} className="lbl">مانده ابتدای دوره</td>
                  <td className="amt">—</td>
                  <td className="amt">—</td>
                  <td className={`bal ${Number(statement.opening_balance) > 0 ? 'warn' : Number(statement.opening_balance) === 0 ? 'zero' : ''}`}>
                    {formatNumber(statement.opening_balance)}
                  </td>
                </tr>
              ) : (
                <tr className="carry-from">
                  <td colSpan={4} className="lbl">نقل از صفحه قبل — مانده پایان صفحه قبل</td>
                  <td className="amt">—</td>
                  <td className="amt">—</td>
                  <td className={`bal ${page.openingBalance > 0 ? 'warn' : page.openingBalance === 0 ? 'zero' : ''}`}>
                    {formatNumber(page.openingBalance)}
                  </td>
                </tr>
              )}

              {page.rows.length === 0 && page.isFirst && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--ink3)' }}>
                    در این بازه هیچ تراکنشی ثبت نشده است
                  </td>
                </tr>
              )}

              {page.rows.map((e) => (
                <tr key={`${e.entry_type}-${e.document_id}`}>
                  <td className="date">{formatIsoJalali(e.date, DASH)}</td>
                  <td className="type">
                    <span className={`pill ${e.entry_type}`}>{ENTRY_TYPE_LABEL[e.entry_type] || e.entry_type}</span>
                  </td>
                  <td className="doc-num">#{toFa(e.document_num)}</td>
                  <td className="desc">{e.description || DASH}</td>
                  <td className={Number(e.debit) > 0 ? 'amt d' : 'amt dash'}>{Number(e.debit) > 0 ? formatNumber(e.debit) : DASH}</td>
                  <td className={Number(e.credit) > 0 ? 'amt c' : 'amt dash'}>{Number(e.credit) > 0 ? formatNumber(e.credit) : DASH}</td>
                  <td className={`bal ${Number(e.balance) > 0 ? 'warn' : Number(e.balance) === 0 ? 'zero' : ''}`}>
                    {formatNumber(e.balance)}
                  </td>
                </tr>
              ))}

              {!page.isLast && (
                <>
                  <tr className="page-subtotal">
                    <td colSpan={4} className="lbl">جمع گردش این صفحه</td>
                    <td className="amt">{formatNumber(page.pageTotals.debit)}</td>
                    <td className="amt">{formatNumber(page.pageTotals.credit)}</td>
                    <td className="amt">—</td>
                  </tr>
                  <tr className="carry-to">
                    <td colSpan={4} className="lbl">نقل به صفحه بعد — مانده پایان این صفحه</td>
                    <td className="amt">—</td>
                    <td className="amt">—</td>
                    <td className={`bal ${page.closingBalance > 0 ? 'warn' : page.closingBalance === 0 ? 'zero' : ''}`}>
                      {formatNumber(page.closingBalance)}
                    </td>
                  </tr>
                </>
              )}

              {page.isLast && page.rows.length > 0 && (
                <tr className="grand-total">
                  <td colSpan={4} className="lbl">جمع کل دوره و مانده نهایی</td>
                  <td className="amt">{formatNumber(statement.total_debit)}</td>
                  <td className="amt">{formatNumber(statement.total_credit)}</td>
                  <td className={`bal ${Number(statement.closing_balance) > 0 ? 'warn' : ''}`}>
                    {formatNumber(statement.closing_balance)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {!page.isLast && <div className="stm-cont-note">ادامه دارد ←</div>}
            </div>

            <div className="stm-foot-wrap">
            <div className="stm-foot">
            <div className="left">
              <span><b>کد مشتری:</b> {toFa(statement.customer_code || DASH)}</span>
              <span><b>چاپ:</b> {toFa(printDate || DASH)}</span>
              {totalPages > 1 && <span><b>صفحه:</b> {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>}
            </div>
            <div>ریکار · نرم‌افزار جامع حسابداری</div>
          </div>
            </div>
        </div>
      ))}
    </section>
    </>
  );
}
