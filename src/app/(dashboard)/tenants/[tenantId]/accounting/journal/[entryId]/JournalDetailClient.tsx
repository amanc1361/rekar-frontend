"use client";
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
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
  undoAggregationAction,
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
  const { canAll } = usePermissions();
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
    {/* چاپ سند: قالب واحد (PrintSheet) — بدون CSS چاپ اختصاصی */}
    <AccountingPageContainer wide>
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

          {!entry.deleted_at && <>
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
            entry.source !== 'closing' && entry.source !== 'opening' && entry.source !== 'aggregated' && (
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

              {entry.source !== 'aggregated' && (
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

          {entry.source !== 'aggregated' && (entry.status === "draft" || entry.status === "temp") && (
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
          </>}
        </div>
      </div>

      {canAll(['acc:journal:delete','acc:journal:restore']) && entry.source === 'aggregated' && !entry.deleted_at && !entry.aggregation_reversed_at && (
        <Alert variant="info" className="mb-4">
          <p>این سند جایگزین اسناد مرجع شده است. بازگردانی، سند ادغامی را حذف و اسناد قبلی را با شماره‌ها، وضعیت و ردیف‌های اصلی بازیابی می‌کند.</p>
          <Button type="button" variant="outline" size="sm" disabled={pending} iconStart={<Undo2 size={14} />}
            onClick={async () => {
              if (!await confirmAction('سند ادغامی حذف و اسناد مرجع با جزئیات اصلی بازگردانده شوند؟ تغییرات بعدی سند ادغامی به اسناد مرجع منتقل نمی‌شود.')) return;
              startTransition(async () => {
                const r=await undoAggregationAction(tenantId,entry.id);
                if (r.status === 'error') { setError(r.message); return; }
                router.push(`/tenants/${tenantId}/accounting/journal`);
                router.refresh();
              });
            }}>بازگردانی ادغام</Button>
        </Alert>
      )}
      {entry.merged_into_entry_id && <Alert variant="info" className="mb-4">
        این سند در سند دیگری ادغام شده و در فهرست و گزارش‌ها محاسبه نمی‌شود.{' '}
        <Link className="underline" href={`/tenants/${tenantId}/accounting/journal/${entry.merged_into_entry_id}`}>مشاهده سند ادغامی و بازگردانی</Link>
      </Alert>}
      {entry.aggregation_reversed_at && <Alert variant="info" className="mb-4">این ادغام بازگردانده شده است؛ سند ادغامی در گزارش‌ها محاسبه نمی‌شود.</Alert>}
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
    <section aria-hidden="true">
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
