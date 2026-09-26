"use client";

/**
 * JournalVoucherPrintView — چاپ سند حسابداری با صفحه‌بندی اندازه‌گیری‌شده
 *
 * پیش‌تر این بخش از صفحه‌بندی «تخمینی» (cost-based) استفاده می‌کرد که باعث
 * می‌شد در صفحاتی که شرح ردیف‌ها بلندتر بودند، صفحه زودتر از پر شدن فیزیکی
 * بسته شود و ته صفحه فضای خالی زیادی بماند (تعداد سطر نابرابر).
 *
 * این نسخه از useMeasuredPagination استفاده می‌کند (مثل تراز آزمایشی و سایر
 * گزارش‌ها): ارتفاع واقعی هر سطر اندازه‌گیری می‌شود و صفحه دقیقاً تا جایی که
 * در ارتفاع A4 جا می‌شود سطر می‌چیند. نتیجه: صفحات همیشه پر، بدون برش.
 */

import { useMeasuredPagination } from "@/lib/print/useMeasuredPagination";
import { useEffect, useRef } from "react";
import { amountToPersianWords, formatNumber, toFa } from "@/lib/utils";
import { formatJalali, isoToJalali } from "@/lib/utils/jalali";
import type { JournalEntry, LedgerAccount, Tenant } from "@/types/api";
import { fullTafsiliCode } from "@/types/api";

type JournalLineWithAccount = JournalEntry["lines"][number] & {
  account_code?: string;
  account_name?: string;
};

// ارتفاع قابل‌استفاده‌ی بدنه‌ی جدول (px) — بر مبنای A4 portrait با padding استاندارد.
// محافظه‌کارانه انتخاب شده تا جدول هرگز روی بلوک امضاها سرریز نکند.
const FIRST_BODY_HEIGHT_PX = 450;
const MIDDLE_BODY_HEIGHT_PX = 520;
const LAST_BODY_HEIGHT_PX = 320;
// ارتفاع ردیف «نقل از صفحه قبل» و دو ردیف پایانی (جمع صفحه + نقل به بعد).
const CARRY_ROW_HEIGHT_PX = 38;
const FOOTER_ROWS_HEIGHT_PX = 78;

function formatJalaliDate(isoDate: string): string {
  const jalaliDate = isoToJalali(isoDate);
  return jalaliDate ? formatJalali(jalaliDate) : isoDate;
}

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

function num(s: string | number | null | undefined): number {
  const n = Number(s ?? 0);
  return Number.isFinite(n) ? n : 0;
}

type Props = {
  entry: JournalEntry;
  tenant?: Tenant | null;
  accountsById: Record<string, LedgerAccount>;
  printDate: string;
  statusLabel: string;
};

export function JournalVoucherPrintView({
  entry,
  tenant = null,
  accountsById,
  printDate,
  statusLabel,
}: Props) {
  const lines = entry.lines;

  const { measureRef, pages: ranges, ready } = useMeasuredPagination(lines.length, {
    firstBodyHeight: FIRST_BODY_HEIGHT_PX,
    middleBodyHeight: MIDDLE_BODY_HEIGHT_PX,
    lastBodyHeight: LAST_BODY_HEIGHT_PX,
    carryRowHeight: CARRY_ROW_HEIGHT_PX,
    footerRowsHeight: FOOTER_ROWS_HEIGHT_PX,
  });

  const tenantName = tenant?.name?.trim() || "ریکار";
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || "نام رسمی ثبت نشده";
  const tenantIdentifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const voucherTitle =
    entry.source === "closing"
      ? "سند بستن (سیستمی)"
      : entry.source === "opening"
        ? "سند افتتاحیه"
        : entry.source === "reversal"
          ? "سند معکوس"
          : "سند حسابداری";

  // محاسبه‌ی totalهای هر صفحه از روی محدوده‌های اندازه‌گیری‌شده.
  let running = { debit: 0, credit: 0 };
  const pages = ranges.map((r, i) => {
    const carryFromPrev = { ...running };
    let pageDebit = 0;
    let pageCredit = 0;
    for (let idx = r.start; idx < r.end; idx++) {
      pageDebit += num(lines[idx]?.debit);
      pageCredit += num(lines[idx]?.credit);
    }
    running = { debit: running.debit + pageDebit, credit: running.credit + pageCredit };
    return {
      rows: lines.slice(r.start, r.end),
      startIndex: r.start,
      carryFromPrev,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      carryToNext: { ...running },
      isFirst: r.isFirst,
      isLast: r.isLast,
    };
  });

  const totalPages = pages.length;

  // چاپ فقط بعد از آماده‌شدن صفحه‌بندی اندازه‌گیری‌شده اجرا شود.
  const printRequested = useRef(false);
  useEffect(() => {
    const tryPrint = () => {
      if (printRequested.current && ready) {
        printRequested.current = false;
        window.setTimeout(() => window.print(), 60);
      }
    };
    const onReq = () => {
      printRequested.current = true;
      tryPrint();
    };
    window.addEventListener("rekar:print-request", onReq);
    tryPrint();
    return () => window.removeEventListener("rekar:print-request", onReq);
  }, [ready]);

  const renderMeasureRow = (line: JournalLineWithAccount) => {
    const accountLabel = getAccountLabel(line, accountsById);
    const sub = renderLineDimensionSubtitle(line);
    return (
      <tr data-measure-row>
        <td className="num">{toFa(line.line_no)}</td>
        <td className="code">{accountLabel.code ? toFa(accountLabel.code) : "—"}</td>
        <td className="acc">
          {accountLabel.name}
          {sub && <div className="sub-acc">{sub}</div>}
        </td>
        <td className="desc">{line.description || "—"}</td>
        <td className="amt d">{num(line.debit) > 0 ? formatNumber(line.debit) : "—"}</td>
        <td className="amt c">{num(line.credit) > 0 ? formatNumber(line.credit) : "—"}</td>
      </tr>
    );
  };

  return (
    <>
      {/* ─── Measure pass: جدول نامرئی برای اندازه‌گیری ارتفاع واقعی سطرها ─── */}
      <table
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: "-99999px",
          // عرض بدنه‌ی واقعی: 210mm - (12mm*2 padding) = 186mm
          width: "186mm",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          fontFamily: "Vazirmatn, Tahoma, Arial, sans-serif",
          // فونت و خط‌فاصله باید دقیقاً با سطرهای چاپ یکی باشد تا ارتفاع
          // اندازه‌گیری‌شده برابر ارتفاع واقعی باشد (.voucher-entries فقط
          // داخل @media print تعریف شده و روی صفحه اعمال نمی‌شود).
          fontSize: "12px",
          lineHeight: 1.5,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <colgroup>
          <col style={{ width: "7%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "22%" }} />
          <col style={{ width: "27%" }} />
          <col style={{ width: "17%" }} />
          <col style={{ width: "17%" }} />
        </colgroup>
        <tbody ref={measureRef}>
          {lines.map((line) => {
            const lbl = getAccountLabel(line, accountsById);
            const sub = renderLineDimensionSubtitle(line);
            return (
              <tr
                key={`m-voucher-${line.id}`}
                data-measure-row
                style={{ borderBottom: "1px solid #f3f4f6" }}
              >
                <td style={{ padding: "6px 8px", textAlign: "center" }}>{toFa(line.line_no)}</td>
                <td style={{ padding: "6px 8px", textAlign: "center" }}>{lbl.code ? toFa(lbl.code) : "—"}</td>
                <td style={{ padding: "6px 8px", fontWeight: 700 }}>
                  {lbl.name}
                  {sub && <div style={{ fontSize: "10.5px", marginTop: "2px" }}>{sub}</div>}
                </td>
                <td style={{ padding: "6px 8px", fontSize: "11.5px" }}>{line.description || "—"}</td>
                <td style={{ padding: "6px 8px", textAlign: "left" }}>{num(line.debit) > 0 ? formatNumber(line.debit) : "—"}</td>
                <td style={{ padding: "6px 8px", textAlign: "left" }}>{num(line.credit) > 0 ? formatNumber(line.credit) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ─── Render pass: صفحات واقعی (پس از آماده‌شدن اندازه‌گیری) ─── */}
      {ready &&
        pages.map((page, pageIdx) => (
          <div className="voucher-sheet" key={`voucher-page-${page.startIndex}`}>
            {/* Row 1: Header */}
            <div className="voucher-head">
              <div className="voucher-brand">
                <div className="voucher-logo">{tenantInitial}</div>
                <div>
                  <div className="voucher-brand-name">{tenantName}</div>
                  <div className="voucher-brand-sub">
                    {tenantOfficialName}
                    {tenantIdentifiers ? ` · ${tenantIdentifiers}` : ""}
                  </div>
                </div>
              </div>

              <div className="voucher-title">
                <h1>{voucherTitle}</h1>
                {totalPages > 1 && (
                  <span className="page-of">
                    صفحه {toFa(pageIdx + 1)} از {toFa(totalPages)}
                  </span>
                )}
              </div>

              <div className="voucher-corner">
                <div className="lbl">شماره سند</div>
                <div className="val">{toFa(entry.document_number)}</div>
              </div>
            </div>

            {/* Row 2: Meta + narration (only on first page) */}
            <div className="voucher-top-extras">
              {page.isFirst && (
                <>
                  <div className="voucher-meta">
                    <div className="voucher-meta-cell">
                      <div className="k">تاریخ ثبت</div>
                      <div className="v">{formatJalaliDate(entry.entry_date)}</div>
                    </div>
                    <div className="voucher-meta-cell">
                      <div className="k">شماره عطف</div>
                      <div className="v">{entry.reference_number || "—"}</div>
                    </div>
                    <div className="voucher-meta-cell">
                      <div className="k">وضعیت سند</div>
                      <div className="v">
                        <span className="voucher-pill">{statusLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="voucher-narration">
                    <span className="k">شرح کلی:</span>
                    <span className="v">{entry.description || "—"}</span>
                  </div>
                </>
              )}
            </div>

            {/* Row 3: Main body */}
            <div className="voucher-body">
              <table className="voucher-entries">
                <colgroup>
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "27%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "17%" }} />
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
                  {!page.isFirst && (
                    <tr className="carry-from">
                      <td colSpan={4} className="lbl">
                        نقل از صفحه قبل
                      </td>
                      <td className="amt d">{formatNumber(page.carryFromPrev.debit)}</td>
                      <td className="amt c">{formatNumber(page.carryFromPrev.credit)}</td>
                    </tr>
                  )}

                  {page.rows.map((line) => {
                    const accountLabel = getAccountLabel(line, accountsById);
                    return (
                      <tr key={line.id}>
                        <td className="num">{toFa(line.line_no)}</td>
                        <td className="code">
                          {accountLabel.code ? toFa(accountLabel.code) : "—"}
                        </td>
                        <td className="acc">
                          {accountLabel.name}
                          {renderLineDimensionSubtitle(line) && (
                            <div className="sub-acc">{renderLineDimensionSubtitle(line)}</div>
                          )}
                        </td>
                        <td className="desc">{line.description || "—"}</td>
                        <td className={num(line.debit) > 0 ? "amt d" : "amt zero"}>
                          {num(line.debit) > 0 ? formatNumber(line.debit) : "—"}
                        </td>
                        <td className={num(line.credit) > 0 ? "amt c" : "amt zero"}>
                          {num(line.credit) > 0 ? formatNumber(line.credit) : "—"}
                        </td>
                      </tr>
                    );
                  })}

                  {!page.isLast && (
                    <>
                      <tr className="page-subtotal">
                        <td colSpan={4} className="lbl">
                          جمع این صفحه
                        </td>
                        <td className="amt d">{formatNumber(page.pageTotals.debit)}</td>
                        <td className="amt c">{formatNumber(page.pageTotals.credit)}</td>
                      </tr>
                      <tr className="carry-to">
                        <td colSpan={4} className="lbl">
                          نقل به صفحه بعد
                        </td>
                        <td className="amt d">{formatNumber(page.carryToNext.debit)}</td>
                        <td className="amt c">{formatNumber(page.carryToNext.credit)}</td>
                      </tr>
                    </>
                  )}

                </tbody>
              </table>

            </div>

            {/* Row 4: Signatures */}
            <div className="voucher-bottom-block">
              {page.isLast && (
                <table className="voucher-entries voucher-final-total">
                  <colgroup>
                    <col style={{ width: "7%" }} />
                    <col style={{ width: "10%" }} />
                    <col style={{ width: "22%" }} />
                    <col style={{ width: "27%" }} />
                    <col style={{ width: "17%" }} />
                    <col style={{ width: "17%" }} />
                  </colgroup>
                  <tbody>
                    <tr className="grand-total">
                      <td colSpan={4} className="lbl">
                        جمع کل سند
                      </td>
                      <td className="amt d">{formatNumber(entry.total_debit)}</td>
                      <td className="amt c">{formatNumber(entry.total_credit)}</td>
                    </tr>
                  </tbody>
                </table>
              )}

              {page.isLast && (
                <div className="voucher-words">
                  <span className="k">مبلغ به حروف:</span>
                  <span className="v">{amountToPersianWords(entry.total_debit)}</span>
                </div>
              )}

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
            </div>

            {/* Row 5: Footer */}
            <div className="voucher-foot-wrap">
              <div className="voucher-foot">
                <div className="left">
                  <span>
                  <b>شماره سند:</b> {toFa(entry.document_number)}
                  </span>
                  <span>
                    <b>چاپ:</b> {toFa(printDate || "—")}
                  </span>
                  {totalPages > 1 && (
                    <span>
                      <b>صفحه:</b> {toFa(pageIdx + 1)} از {toFa(totalPages)}
                    </span>
                  )}
                </div>
                <div>
                  {entry.source === "closing" || entry.source === "opening"
                    ? "🔒 سند سیستمی · ریکار"
                    : "ریکار · نرم افزار جامع حسابداری"}
                </div>
              </div>
            </div>
          </div>
        ))}
    </>
  );
}
