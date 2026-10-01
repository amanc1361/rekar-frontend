"use client";
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { JournalAttachments } from "@/features/accounting/components/JournalAttachments";
import { RouteBreadcrumbs } from "@/components/layout";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Edit,
  Trash2,
  ArrowUp,
  Lock,
  Undo2,
  X,
  AlertCircle,
  Check,
  Copy,
  Printer,
  Repeat,
} from "lucide-react";
import { Alert, Badge, Button, Card, CardContent } from "@/components/ui";
import { cn, formatNumber, toFa } from "@/lib/utils";
import {
  promoteToTempAction,
  postFinalAction,
  downgradeToDraftAction,
  voidJournalAction,
  deleteJournalAction,
  listFiscalYearsAction,
} from "@/features/accounting/actions";
import { autoVoucherWarning, confirmAutoVoucher, isAutoVoucher, sourceDocumentHref } from "@/features/accounting/components/autoVoucher";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { CopyJournalDialog } from "@/features/accounting/components/CopyJournalDialog";
import { ReverseJournalDialog } from "@/features/accounting/components/ReverseJournalDialog";
import { SoftDeleteJournalDialog } from "@/features/accounting/components/SoftDeleteJournalDialog";
import { formatJalali, isoToJalali } from "@/lib/utils/jalali";
import type { JournalEntry, FiscalYearAccounting, LedgerAccount, Tenant } from "@/types/api";
import { fullTafsiliCode } from "@/types/api";
import { JournalVoucherPrintView } from "./JournalVoucherPrintView";
type JournalLineWithAccount = JournalEntry["lines"][number] & {
  account_code?: string;
  account_name?: string;
};
type Props = {
  tenantId: string;
  entry: JournalEntry;
  tenant?: Tenant | null;
  initialFiscalYears: FiscalYearAccounting[];
  accountsById: Record<string, LedgerAccount>;
  fromReport?: string | null;
  /** تازه از فرم ذخیره شده — پیام وضعیت ذخیره */
  justSaved?: boolean;
};
const statusLabels: Record<
  string,
  {
    label: string;
    variant: "success" | "warning" | "default" | "danger";
  }
> = {
  draft: { label: "پیش‌نویس", variant: "default" },
  temp: { label: "موقت", variant: "warning" },
  final: { label: "دائم", variant: "success" },
  voided: { label: "لغوشده", variant: "danger" },
};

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

export function JournalDetailClient({
  tenantId, entry, tenant = null, accountsById, fromReport = null, justSaved = false,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showVoidDialog, setShowVoidDialog] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [showCopyDialog, setShowCopyDialog] = useState(false);
  const [showReverseDialog, setShowReverseDialog] = useState(false);
  const [showSoftDeleteDialog, setShowSoftDeleteDialog] = useState(false);
  const [printDate, setPrintDate] = useState("");
  const [fiscalYears, setFiscalYears] = useState<FiscalYearAccounting[]>([]);
  const status = statusLabels[entry.status] ?? statusLabels.draft;
  const tenantName = tenant?.name?.trim() || "ریکار";
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || "نام رسمی ثبت نشده";
  const tenantIdentifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(" · ");
  const breadcrumbPath =
    fromReport === "account-browse"
      ? `/tenants/${tenantId}/accounting/reports/account-browse/${entry.id}`
      : undefined;
  // سند خودکار موتور ثبت سند: ویرایش، حذف و ابطال فقط پس از هشدار و تأیید
  const isAuto = isAutoVoucher(entry);
  const sourceHref = sourceDocumentHref(tenantId, entry);
  const editHref = `/tenants/${tenantId}/accounting/journal/${entry.id}/edit${
    fromReport ? `?fromReport=${encodeURIComponent(fromReport)}` : ""
  }`;
  // load fiscal years lazily (for copy dialog)
  const loadFiscalYears = async () => {
    if (fiscalYears.length === 0) {
      const r = await listFiscalYearsAction(tenantId);
      if (r.status === "success") setFiscalYears(r.data);
    }
  };
  const handlePrint = () => {
    setPrintDate(new Date().toLocaleDateString("fa-IR"));
    // به‌جای چاپ مستقیم، رویداد می‌فرستیم تا JournalVoucherPrintView بعد از
    // آماده‌شدن صفحه‌بندی اندازه‌گیری‌شده، خودش چاپ را اجرا کند.
    window.dispatchEvent(new Event("rekar:print-request"));
  };
  const handleAction = async (
    action: "promote" | "post" | "downgrade" | "delete" | "void",
  ) => {
    setError(null);
    if (action === "delete") {
      const ok = isAuto ? await confirmAutoVoucher(entry, "حذف") : await confirmAction("این سند پیش‌نویس حذف خواهد شد. مطمئنید؟");
      if (!ok) return;
    }
    if (action === "void" && !voidReason.trim()) {
      setError("لطفاً علت ابطال را وارد کنید");
      return;
    }
    startTransition(async () => {
      let result;
      if (action === "promote") {
        result = await promoteToTempAction(tenantId, entry.id);
      } else if (action === "post") {
        result = await postFinalAction(tenantId, entry.id);
      } else if (action === "downgrade") {
        result = await downgradeToDraftAction(tenantId, entry.id);
      } else if (action === "delete") {
        result = await deleteJournalAction(tenantId, entry.id, isAuto);
      } else {
        result = await voidJournalAction(tenantId, entry.id, voidReason.trim(), isAuto);
      }
      if (result.status === "error") {
        setError(result.message ?? "خطا");
        return;
      }
      if (action === "delete") {
        router.push(`/tenants/${tenantId}/accounting/journal`);
        return;
      }
      router.refresh();
      if (action === "void") setShowVoidDialog(false);
    });
  };
  return (
    <>
    <style>{`
      .journal-detail-print { display: none; }
      @media print {
        body * { visibility: hidden !important; }
        .journal-detail-print, .journal-detail-print * { visibility: visible !important; }
        @page { size: A4; margin: 0; }
        body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .journal-detail-print {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #2451a8; --soft: #f7f9fc;
          --debit: #2451a8; --credit: #15803d; --stamp: #b04135;
          display: block !important; position: absolute; inset: 0; background: #fff;
          color: var(--ink); direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif;
        }
        .voucher-sheet {
          width: 210mm; height: 297mm; margin: 0; padding: 14mm 12mm 12mm;
          display: grid;
          grid-template-rows: auto auto 1fr auto auto;
          background: #fff;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .voucher-sheet:last-child { page-break-after: auto; break-after: auto; }

        .voucher-head { grid-row: 1; }
        .voucher-top-extras { grid-row: 2; }
        .voucher-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 14px; padding-bottom: 16px; position: relative; z-index: 1; }
        .voucher-bottom-block { grid-row: 4; padding-top: 14px; position: relative; z-index: 2; background: #fff; }
        .voucher-foot-wrap { grid-row: 5; }
        .voucher-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
        .voucher-brand { display: flex; align-items: center; gap: 12px; }
        .voucher-logo { width: 44px; height: 44px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 900; }
        .voucher-brand-name { font-size: 18px; font-weight: 800; color: var(--ink); }
        .voucher-brand-sub { font-size: 10.5px; color: var(--ink); margin-top: 3px; font-weight: 500; }
        .voucher-title { text-align: center; padding: 4px 18px; }
        .voucher-title h1 { font-size: 22px; font-weight: 800; color: var(--ink); line-height: 1.1; margin: 0; }
        .voucher-title .page-of { display: block; font-size: 11px; font-weight: 600; color: var(--ink3); margin-top: 4px; }
        .voucher-corner { justify-self: end; text-align: center; direction: ltr; font-feature-settings: "tnum"; min-width: 68px; }
        .voucher-corner .lbl { font-size: 10px; color: var(--ink); font-weight: 600; }
        .voucher-corner .val { font-size: 20px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; }
        .voucher-meta { display: grid; grid-template-columns: repeat(3, 1fr); padding-top: 16px; }
        .voucher-meta-cell { padding: 8px 14px; border-left: 1px solid var(--line); }
        .voucher-meta-cell:last-child { border-left: none; padding-left: 0; }
        .voucher-meta-cell:first-child { padding-right: 0; }
        .voucher-meta-cell .k { font-size: 10.5px; color: var(--ink); font-weight: 600; margin-bottom: 4px; }
        .voucher-meta-cell .v { font-size: 13px; font-weight: 700; color: var(--ink); }
        .voucher-pill { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #dcfce7; color: #15803d; }
        .voucher-narration { margin-top: 14px; padding: 10px 0; display: flex; gap: 10px; align-items: baseline; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
        .voucher-narration .k { font-size: 11px; color: var(--ink); font-weight: 700; flex-shrink: 0; }
        .voucher-narration .v { font-size: 12.5px; color: var(--ink); line-height: 1.7; }
        .voucher-entries { width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid var(--ink2); table-layout: fixed; }
        .voucher-entries tr { page-break-inside: avoid; break-inside: avoid; }
        .voucher-entries th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 11px; padding: 9px 8px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); border-left: 1px solid var(--line); white-space: nowrap; }
        .voucher-entries th:first-child { padding-left: 2px; padding-right: 2px; white-space: nowrap; word-break: keep-all; overflow-wrap: normal; min-width: 34px; }
        .voucher-entries td { padding: 6px 8px; border-bottom: 1px solid var(--line2); border-left: 1px solid var(--line); vertical-align: middle; color: var(--ink); }
        .voucher-entries th:last-child, .voucher-entries td:last-child { border-left: none; }
        .voucher-entries tbody tr:last-child td { border-bottom: 1px solid var(--ink2); }
        .voucher-entries .num { text-align: center; color: var(--ink3); font-weight: 600; width: 38px; white-space: nowrap; padding-left: 3px; padding-right: 3px; }
        .voucher-entries .code { text-align: center; color: var(--ink2); width: 70px; font-weight: 600; font-feature-settings: "tnum"; }
        .voucher-entries .acc { font-weight: 700; width: 26%; }
        .voucher-entries .sub-acc { font-size: 10.5px; color: var(--ink3); font-weight: 500; margin-top: 2px; }
        .voucher-entries .desc { color: var(--ink2); font-size: 11.5px; }
        .voucher-entries .amt { text-align: left; direction: ltr; font-weight: 700; width: 90px; padding-left: 12px; font-feature-settings: "tnum"; white-space: nowrap; word-break: keep-all; overflow-wrap: normal; }
        .voucher-entries .amt.d { color: var(--debit); }
        .voucher-entries .amt.c { color: var(--credit); }
        .voucher-entries .amt.zero { color: var(--ink3); font-weight: 400; text-align: center; direction: rtl; padding-left: 3px; padding-right: 3px; }

        /* سطرهای ویژه: نقل از قبل، جمع صفحه، نقل به بعد، جمع کل */
        .voucher-entries .carry-from td { background: #fff7ed; border-top: 1px solid var(--ink2); border-bottom: 1px dashed var(--line); padding: 8px 8px; font-weight: 700; font-size: 11.5px; color: var(--ink); }
        .voucher-entries .carry-from .lbl { text-align: right; padding-right: 12px; color: var(--ink2); }
        .voucher-entries .page-subtotal td { background: var(--soft); border-top: 1px dashed var(--ink2); padding: 8px 8px; font-weight: 700; font-size: 11.5px; color: var(--ink2); }
        .voucher-entries .page-subtotal .lbl { text-align: right; padding-right: 12px; }
        .voucher-entries .carry-to td { background: #f0f9ff; border-top: 1px dashed var(--line); border-bottom: 1px solid var(--ink2); padding: 8px 8px; font-weight: 800; font-size: 12px; color: var(--ink); }
        .voucher-entries .carry-to .lbl { text-align: right; padding-right: 12px; color: var(--ink2); }
        .voucher-entries .grand-total td { background: var(--soft); border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); padding: 11px 8px; font-weight: 800; font-size: 13px; }
        .voucher-entries .grand-total .amt { padding-left: 6px; padding-right: 6px; font-size: 12px; white-space: nowrap; word-break: keep-all; overflow-wrap: normal; }
        .voucher-entries .grand-total .lbl { text-align: right; padding-right: 12px; }
        .voucher-final-total { margin-top: 0; margin-bottom: 8px; }

        .voucher-words { margin-top: 14px; display: flex; gap: 12px; align-items: baseline; padding: 8px 0; }
        .voucher-words .k { font-size: 11px; font-weight: 700; color: var(--ink); flex-shrink: 0; }
        .voucher-words .v { font-size: 13.5px; font-weight: 700; color: var(--ink); padding: 4px 14px; border: 1px dashed var(--ink2); border-radius: 6px; flex: 1; }
        .voucher-bottom-block .voucher-words { margin-top: 0; margin-bottom: 10px; }
        .voucher-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-top: 14px; break-inside: avoid; page-break-inside: avoid; }
        .voucher-sig { text-align: center; position: relative; }
        .voucher-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
        .voucher-sig .name { font-size: 11px; color: var(--ink2); font-weight: 600; margin-bottom: 4px; min-height: 14px; }
        .voucher-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10.5px; color: var(--ink); font-weight: 500; }
        .voucher-foot { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: var(--ink); font-weight: 500; }
        .voucher-foot .left { display: flex; gap: 14px; }
        .voucher-foot b { color: var(--ink2); font-weight: 700; }
        .voucher-cont-note { margin-top: 10px; margin-bottom: 12px; font-size: 11px; color: var(--ink3); font-weight: 700; text-align: center; padding: 6px; border: 1px dashed var(--line); border-radius: 6px; }
      }
    `}</style>
    <AccountingPageContainer>
      <RouteBreadcrumbs
        tenantId={tenantId}
        overridePathname={breadcrumbPath}
        labels={{ [entry.id]: `سند #${toFa(entry.document_number)}` }}
      />

      <div className="flex flex-wrap items-start justify-between gap-3 mt-1 mb-6">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            سند #{toFa(entry.document_number)}
          </h1>

          <Badge variant={status.variant}>{status.label}</Badge>

          {entry.journal_number && (
            <span className="text-sm text-[var(--text-tertiary)]">
              شماره روزنامه: {toFa(entry.journal_number)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            iconStart={<Printer size={14} />}
            onClick={handlePrint}
          >
            چاپ
          </Button>

          {(entry.status === "draft" || entry.status === "temp") && (
            <Link
              href={editHref}
              onClick={async (ev) => {
                if (!isAuto) return;
                ev.preventDefault();
                if (await confirmAutoVoucher(entry, "ویرایش")) router.push(editHref);
              }}
            >
              <Button
                variant="outline"
                size="sm"
                iconStart={<Edit size={14} />}
              >
                ویرایش
              </Button>
            </Link>
          )}

          {/* Copy — available for all statuses */}

          <Button
            variant="outline"
            size="sm"
            iconStart={<Copy size={14} />}
            onClick={async () => {
              await loadFiscalYears();
              setShowCopyDialog(true);
            }}
            disabled={pending}
          >
            کپی
          </Button>

          {/* Reverse — only for final */}

          {entry.status === "final" && (
            <Button
              variant="outline"
              size="sm"
              iconStart={<Repeat size={14} />}
              onClick={() => setShowReverseDialog(true)}
              disabled={pending}
            >
              معکوس
            </Button>
          )}

          {/* Soft Delete — for final/voided, exclude system entries */}
          {(entry.status === "final" || entry.status === "voided") &&
            entry.source !== 'closing' && entry.source !== 'opening' && (
              <Button
                variant="ghost"
                size="sm"
                iconStart={<Trash2 size={14} />}
                onClick={() => setShowSoftDeleteDialog(true)}
                disabled={pending}
                title="حذف نرم — سند مخفی می‌شود ولی قابل بازیابی است"
              >
                حذف نرم
              </Button>
            )}

          {entry.status === "draft" && (
            <>
              <Button
                variant="outline"
                size="sm"
                iconStart={<ArrowUp size={14} />}
                onClick={() => handleAction("promote")}
                disabled={pending || !entry.is_balanced}
                title={!entry.is_balanced ? "سند ناتراز است؛ ابتدا آن را ویرایش و تراز کنید" : undefined}
              >
                ارتقا به موقت
              </Button>

              {(
              <Button
                variant="ghost"
                size="sm"
                iconStart={<Trash2 size={14} />}
                onClick={() => handleAction("delete")}
                disabled={pending}
              >
                حذف
              </Button>
              )}
            </>
          )}

          {entry.status === "temp" && (
            <>
              <Button
                variant="primary"
                size="sm"
                iconStart={<Lock size={14} />}
                onClick={() => handleAction("post")}
                disabled={pending}
              >
                ثبت دائم
              </Button>

              <Button
                variant="outline"
                size="sm"
                iconStart={<Undo2 size={14} />}
                onClick={() => handleAction("downgrade")}
                disabled={pending}
              >
                برگشت به پیش‌نویس
              </Button>
            </>
          )}

          {(entry.status === "draft" || entry.status === "temp") && (
            <Button
              variant="ghost"
              size="sm"
              iconStart={<X size={14} />}
              onClick={async () => { if (await confirmAutoVoucher(entry, "ابطال")) setShowVoidDialog(true); }}
              disabled={pending}
            >
              ابطال
            </Button>
          )}
        </div>
      </div>

      {entry.posting_source && (
        <Alert variant="info" className="mb-4">
          سند خودکار — ساخته‌شده از «{entry.posting_source.document_type_title}»
          {entry.posting_source.document_number ? ` شماره ${entry.posting_source.document_number}` : ''}
          {entry.posting_source.module ? ` (ماژول ${entry.posting_source.module})` : ''}.
          {' '}{autoVoucherWarning('ویرایش/حذف')} اصلاح مدرک مبدأ، این سند را دوباره ثبت می‌کند.
          {sourceHref && <>{' '}<Link href={sourceHref} className="font-medium underline">مشاهده‌ی مدرک مبدأ</Link></>}
        </Alert>
      )}

      {justSaved && (entry.status === 'temp' || entry.status === 'draft') && (
        <Alert variant={entry.status === 'temp' ? 'success' : 'warning'} className="mb-4">
          {entry.status === 'temp'
            ? 'سند ذخیره شد و چون تراز است، به‌صورت موقت ثبت شد.'
            : 'سند به‌صورت پیش‌نویس ذخیره شد، چون تراز نیست. پس از تراز کردن، با ذخیره‌ی دوباره موقت می‌شود.'}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      )}

      {/* پیش‌نویس ناتراز: فرم ثبت اجازه‌ی ذخیره‌اش را می‌دهد تا کار از دست نرود،
          ولی تا تراز نشود موقت/قطعی نمی‌شود — کاربر باید بداند چرا دکمه خاموش است. */}
      {entry.status === "draft" && !entry.is_balanced && (
        <Alert variant="warning" title="سند ناتراز" className="mb-4">
          جمع بدهکار و بستانکار این سند برابر نیست. پیش‌نویس ذخیره شده، اما تا زمانی که
          با ویرایش تراز نشود، قابل ارتقا به موقت یا قطعی نیست و در گزارش‌ها اثری ندارد.
        </Alert>
      )}

      {showVoidDialog && (
        <Alert variant="warning" className="mb-4">
          <div className="space-y-3">
            <p className="text-sm">
              آیا مطمئن هستید که می‌خواهید این سند را لغو کنید؟ شماره سند حفظ
              می‌شود ولی سند به‌عنوان «لغوشده» علامت‌گذاری می‌گردد.
            </p>

            <input
              type="text"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="علت ابطال..."
              className="w-full h-9 px-3 text-sm rounded border border-[var(--border-primary)] bg-[var(--bg-primary)]"
            />

            <div className="flex gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleAction("void")}
                disabled={pending}
              >
                تأیید ابطال
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowVoidDialog(false)}
                disabled={pending}
              >
                انصراف
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Header info */}

      <Card className="mb-4">
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 p-5 text-sm">
          <Field label="تاریخ سند" value={formatJalaliDate(entry.entry_date)} ltr />

          <Field label="شماره عطف" value={entry.reference_number || "—"} />

          <Field
            label="موازنه"
            value={
              entry.is_balanced ? (
                <span className="inline-flex items-center gap-1 text-[var(--success)]">
                  <Check size={14} /> موازن
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[var(--danger)]">
                  <AlertCircle size={14} /> نامتوازن
                </span>
              )
            }
          />

          <Field
            label="وضعیت قفل"
            value={entry.locked ? "قفل شده" : "قابل ویرایش"}
          />
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="p-5">
          <p className="text-xs text-[var(--text-tertiary)] mb-1">شرح سند</p>

          <p className="text-sm text-[var(--text-primary)]">
            {entry.description}
          </p>
        </CardContent>
      </Card>

      {/* Lines */}

      <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr className="border-b border-[var(--border-primary)]">
              <th className="px-3 py-2 text-start w-10">#</th>

              <th className="px-3 py-2 text-start">سرفصل</th>

              <th className="px-3 py-2 text-start">شرح</th>

              <th className="px-3 py-2 text-end w-32">بدهکار</th>

              <th className="px-3 py-2 text-end w-32">بستانکار</th>
            </tr>
          </thead>

          <tbody>
            {entry.lines.map((line) => {
              const accountLabel = getAccountLabel(line, accountsById);

              return (
              <tr
                key={line.id}
                className="border-b border-[var(--border-primary)] last:border-0 align-top"
              >
                <td className="px-3 py-2 text-xs text-[var(--text-tertiary)] tabular-nums">
                  {toFa(line.line_no)}
                </td>

                <td className="px-3 py-2">
                  <p className="text-[var(--text-primary)]">
                    {accountLabel.code && (
                      <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] me-2">
                        {toFa(accountLabel.code)}
                      </span>
                    )}
                    <span className={accountLabel.fallback ? "font-mono text-xs tabular-nums" : undefined}>
                      {accountLabel.name}
                    </span>
                  </p>

                  {(line.tafsilis ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {line.tafsilis.map((t) => (
                        <span
                          key={t.id}
                          title={t.name}
                          className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                        >
                          <span className="font-mono tabular-nums">
                            {toFa(fullTafsiliCode(accountLabel.code ?? '', t.code))}
                          </span>{' '}
                          {t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </td>

                <td className="px-3 py-2 text-[var(--text-secondary)]">
                  {line.description || "—"}
                </td>

                <td className="px-3 py-2 text-end tabular-nums">
                  {Number(line.debit) > 0 ? formatNumber(line.debit) : "—"}
                </td>

                <td className="px-3 py-2 text-end tabular-nums">
                  {Number(line.credit) > 0 ? formatNumber(line.credit) : "—"}
                </td>
              </tr>
              );
            })}
          </tbody>

          <tfoot className="bg-[var(--bg-secondary)] font-medium">
            <tr>
              <td
                colSpan={3}
                className="px-3 py-2 text-end text-xs text-[var(--text-tertiary)]"
              >
                جمع
              </td>

              <td className="px-3 py-2 text-end tabular-nums">
                {formatNumber(entry.total_debit)}
              </td>

              <td className="px-3 py-2 text-end tabular-nums">
                {formatNumber(entry.total_credit)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* پیوست‌ها: مشاهده و دانلود همیشه؛ افزودن و حذف فقط در پیش‌نویس و موقت */}
      <div className="mt-4">
        <JournalAttachments tenantId={tenantId} entryId={entry.id} />
      </div>

      {showCopyDialog && (
        <CopyJournalDialog
          tenantId={tenantId}
          source={entry}
          fiscalYears={fiscalYears}
          onClose={() => setShowCopyDialog(false)}
        />
      )}

      {showReverseDialog && (
        <ReverseJournalDialog
          tenantId={tenantId}
          source={entry}
          onClose={() => setShowReverseDialog(false)}
        />
      )}

      {showSoftDeleteDialog && (
        <SoftDeleteJournalDialog
          tenantId={tenantId}
          entry={entry}
          onClose={() => setShowSoftDeleteDialog(false)}
        />
      )}

      {entry.status === "voided" && entry.void_reason && (
        <Alert variant="warning" className="mt-4">
          <strong>علت ابطال:</strong> {entry.void_reason}
        </Alert>
      )}

      {(entry.source === 'closing' || entry.source === 'opening') && (
        <Alert variant="info" className="mt-4">
          <div className="flex items-start gap-2">
            <div>
              <p className="font-semibold mb-1">
                {entry.source === 'closing'
                  ? '🔒 این سند سیستمی است (بخشی از فرایند بستن دوره مالی)'
                  : '🌟 این سند افتتاحیه است (مانده ابتدای دوره)'}
              </p>
              <p className="text-xs leading-relaxed">
                این سند به‌صورت خودکار توسط سامانه ایجاد شده و قابل ویرایش دستی نیست.
                برای بازگرداندن آن، باید دوره مالی مربوطه مجدداً باز شود.
              </p>
            </div>
          </div>
        </Alert>
      )}
    </AccountingPageContainer>
    <section className="journal-detail-print" aria-hidden="true">
      <JournalVoucherPrintView
        entry={entry}
        tenant={tenant}
        accountsById={accountsById}
        printDate={printDate}
        statusLabel={status.label}
      />
    </section>
    </>
  );
}
function Field({
  label,
  value,
  ltr,
}: {
  label: string;
  value: React.ReactNode;
  ltr?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-[var(--text-tertiary)] mb-0.5">{label}</p>

      <p
        className={cn(
          "text-sm text-[var(--text-primary)]",
          ltr && "text-right tabular-nums",
        )}
        dir={ltr ? "ltr" : undefined}
      >
        {value}
      </p>
    </div>
  );
}
