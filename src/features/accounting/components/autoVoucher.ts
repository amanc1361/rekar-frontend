import { confirmAction } from '@/components/ui/ConfirmDialog';
import type { JournalEntry } from '@/types/api';

/**
 * سند خودکار (ساخته‌ی موتور ثبت از مدرک مبدأ مثل رسید و حواله) در حسابداری
 * قابل ویرایش، حذف و ابطال است، ولی فقط پس از هشدار و تأیید صریح کاربر.
 * سرور هم بدون تأیید (confirm_auto=1) رد می‌کند.
 */
export type AutoVoucherAction = 'ویرایش' | 'حذف' | 'ابطال';

export const autoVoucherWarning = (action: AutoVoucherAction | 'ویرایش/حذف') =>
  `این سند جزو اسناد اتوماتیک می‌باشد. ${action} آن ممکن است در سازگاری داده‌ها ناهماهنگی ایجاد کند.`;

export const isAutoVoucher = (e: Pick<JournalEntry, 'posting_source'>) => !!e.posting_source;

/** برای سند عادی بی‌درنگ true؛ برای سند خودکار هشدار و تأیید */
export async function confirmAutoVoucher(e: Pick<JournalEntry, 'posting_source'>, action: AutoVoucherAction): Promise<boolean> {
  if (!isAutoVoucher(e)) return true;
  return confirmAction(autoVoucherWarning(action), { danger: true, confirmLabel: `ادامه‌ی ${action}` });
}

/** مسیر مدرک مبدأ در برنامه (برای پیوند از سند حسابداری) */
export function sourceDocumentHref(tenantId: string, e: Pick<JournalEntry, 'posting_source'>): string | null {
  const s = e.posting_source;
  if (!s?.document_id) return null;
  if (s.module === 'INVENTORY') return `/tenants/${tenantId}/inventory/documents/${s.document_id}`;
  return null;
}
