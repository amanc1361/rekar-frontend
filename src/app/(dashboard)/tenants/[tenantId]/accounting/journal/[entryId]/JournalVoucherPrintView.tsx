"use client";

/**
 * JournalVoucherPrintView — چاپ سند حسابداری روی قالب واحد چاپ (PrintSheet).
 * همیشه پنهان سوار است و با رویداد «rekar:print-request» چاپ می‌شود (رفتار قبلی صفحه‌ی سند).
 * سربرگ فشرده در هر صفحه؛ مشخصات و شرح سند صفحه‌ی اول؛ نقل جمع بدهکار/بستانکار بین صفحه‌ها؛ جمع به حروف و امضاها صفحه‌ی آخر.
 */

import { useEffect, useState } from "react";
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, type SheetColumn } from "@/components/print/sheet/PrintSheet";
import { amountToPersianWords, toFa } from "@/lib/utils";
import { formatJalali, isoToJalali } from "@/lib/utils/jalali";
import type { JournalEntry, LedgerAccount, Tenant } from "@/types/api";
import { fullTafsiliCode } from "@/types/api";

export type VoucherPrintLine = JournalEntry["lines"][number] & { account_code?: string; account_name?: string };
type Line = VoucherPrintLine;

type Props = {
  entry: JournalEntry;
  tenant?: Tenant | null;
  accountsById: Record<string, LedgerAccount>;
  /** سازگاری با فراخوان؛ زمان چاپ را خود قالب در پانویس می‌گذارد */
  printDate?: string;
  statusLabel: string;
};

const num = (s: string | number | null | undefined) => {
  const n = Number(s ?? 0);
  return Number.isFinite(n) ? n : 0;
};
const jdate = (iso: string) => {
  const j = isoToJalali(iso);
  return j ? formatJalali(j) : iso;
};

/** props چاپ یک سند حسابداری (صفحه‌ی سند و چاپ گروهی فهرست اسناد) */
export function voucherSheetProps(entry: JournalEntry, tenant: Tenant | null, accountsById: Record<string, LedgerAccount>, statusLabel: string) {
  const title = entry.source === "closing" ? "سند بستن (سیستمی)" : entry.source === "opening" ? "سند افتتاحیه"
    : entry.source === "reversal" ? "سند معکوس" : "سند حسابداری";
  const account = (l: Line) => {
    const a = accountsById[l.account_id];
    return { code: l.account_code ?? a?.code ?? "", name: l.account_name ?? a?.name ?? l.account_id };
  };
  const tafsili = (l: Line) => (l.tafsilis ?? []).map((t) => `${fullTafsiliCode(l.account_code ?? account(l).code, t.code)} ${t.name}`).join("، ");
  const columns: SheetColumn<Line>[] = [
    { key: "no", header: "ردیف", width: 5, align: "center", render: (l) => sheetNum(l.line_no) },
    { key: "code", header: "کد حساب", width: 9, align: "center", render: (l) => toFa(account(l).code) },
    {
      key: "name", header: "نام حساب / تفصیلی", width: 27, wrap: true,
      render: (l) => {
        const t = tafsili(l);
        return <>{account(l).name}{t && <div style={{ fontSize: "7pt", color: "#555" }}>{toFa(t)}</div>}</>;
      },
    },
    { key: "desc", header: "شرح ردیف", width: 33, wrap: true, render: (l) => l.description || "" },
    { key: "debit", header: "بدهکار", width: 13, align: "num", render: (l) => sheetMoney(l.debit), carry: "sum", value: (l) => num(l.debit) },
    { key: "credit", header: "بستانکار", width: 13, align: "num", render: (l) => sheetMoney(l.credit), carry: "sum", value: (l) => num(l.credit) },
  ];
  const total = num(entry.total_debit);
  return {
    title,
    company: tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined,
    meta: [<>شماره سند: <b>{toFa(entry.document_number)}</b></>, <>تاریخ سند: <b>{jdate(entry.entry_date)}</b></>, <>وضعیت: <b>{statusLabel}</b></>],
    info: <SheetInfo cols={3} items={[
      { k: "تاریخ ثبت", v: jdate(entry.entry_date) },
      { k: "شماره عطف", v: entry.reference_number ? toFa(entry.reference_number) : "—" },
      { k: "وضعیت سند", v: statusLabel },
    ]} note={<><b>شرح کلی:</b> {entry.description || "—"}</>} />,
    columns,
    rows: entry.lines as Line[],
    totalLabel: "جمع سند",
    after: <>
      <div className="ps-box"><b>جمع سند به حروف:</b> {amountToPersianWords(total)} ریال</div>
      <SheetSignatures labels={["تنظیم‌کننده", "مدیر مالی", "مدیرعامل"]} />
    </>,
  };
}

export function JournalVoucherPrintView({ entry, tenant = null, accountsById, statusLabel }: Props) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const onReq = () => setPrinting(true);
    window.addEventListener("rekar:print-request", onReq);
    return () => window.removeEventListener("rekar:print-request", onReq);
  }, []);
  if (!printing) return null;
  return <PrintSheet<Line> {...voucherSheetProps(entry, tenant, accountsById, statusLabel)} onDone={() => setPrinting(false)} />;
}
