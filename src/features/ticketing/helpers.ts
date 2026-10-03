// ── برچسب‌ها و ابزارهای نمایشی ماژول تیکتینگ ─────────────────────

import type { TicketPriority, TicketStatus, TicketType } from './types';

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

export const TICKET_STATUS_LABELS: Record<TicketStatus, { label: string; variant: Variant }> = {
  new:               { label: 'جدید',            variant: 'brand' },
  open:              { label: 'در حال بررسی',     variant: 'info' },
  pending_requester: { label: 'منتظر پاسخ کاربر', variant: 'warning' },
  answered:          { label: 'پاسخ داده شده',    variant: 'success' },
  resolved:          { label: 'حل شده',           variant: 'success' },
  closed:            { label: 'بسته',             variant: 'default' },
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, { label: string; variant: Variant }> = {
  low:    { label: 'کم',     variant: 'default' },
  normal: { label: 'عادی',   variant: 'info' },
  high:   { label: 'زیاد',   variant: 'warning' },
  urgent: { label: 'فوری',   variant: 'danger' },
};

export const TICKET_TYPE_LABELS: Record<TicketType, { label: string; hint: string }> = {
  support:          { label: 'پشتیبانی داخلی',   hint: 'درخواست از کارشناس پشتیبانیِ شرکت خودتان (نه ریکار)' },
  internal_request: { label: 'درخواست داخلی',    hint: 'درخواست از یک واحد دیگر شرکت' },
  complaint:        { label: 'اعتراض و شکایت',   hint: 'محرمانه — فقط افراد درگیر می‌بینند' },
  violation_report: { label: 'گزارش تخلف',       hint: 'محرمانه — فقط افراد درگیر می‌بینند' },
  user_message:     { label: 'پیام به همکار',     hint: 'گفتگوی ثبت‌شده با یک کاربر مشخص' },
};

/** برچسب کوتاه مقصد تیکت */
export const TICKET_SCOPE_SHORT = { platform: 'پشتیبانی ریکار', internal: 'داخل شرکت' } as const;

/** وضعیت‌های «باز» — برای فیلتر پیش‌فرض فهرست */
export const OPEN_STATUSES: TicketStatus[] = ['new', 'open', 'pending_requester', 'answered'];

/**
 * گذارهای مجاز وضعیت — آینه‌ی allowedTransitions در بک‌اند
 * (internal/ticketing/domain/ticket.go). فقط برای نمایش دکمه‌هاست؛
 * تصمیم نهایی را سرور می‌گیرد.
 */
export const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  new:               ['open', 'pending_requester', 'resolved', 'closed'],
  open:              ['pending_requester', 'resolved', 'closed'],
  pending_requester: ['open', 'resolved', 'closed'],
  answered:          ['open', 'pending_requester', 'resolved', 'closed'],
  resolved:          ['open', 'closed'],
  closed:            ['open'],
};

export const EVENT_LABELS: Record<string, string> = {
  created:           'تیکت را ثبت کرد',
  status_changed:    'وضعیت را تغییر داد',
  assigned:          'تیکت را تخصیص داد',
  referred:          'تیکت را به واحد دیگری ارجاع داد',
  priority_changed:  'اولویت را تغییر داد',
  replied:           'پاسخ داد',
  internal_note:     'یادداشت داخلی گذاشت',
  participant_added: 'شرکت‌کننده اضافه کرد',
  reopened:          'تیکت را بازگشایی کرد',
  rated:             'امتیاز داد',
  related_linked:    'رکورد مالی را پیوند داد',
};

/** «۱ ساعت و ۲۰ دقیقه» از روی دقیقه — برای SLA و گزارش */
export function formatMinutes(mins: number): string {
  if (!mins || mins <= 0) return '—';
  const m = Math.round(mins);
  if (m < 60) return `${m.toLocaleString('fa-IR')} دقیقه`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h < 24) {
    return rem ? `${h.toLocaleString('fa-IR')} ساعت و ${rem.toLocaleString('fa-IR')} دقیقه` : `${h.toLocaleString('fa-IR')} ساعت`;
  }
  const d = Math.floor(h / 24);
  const hr = h % 24;
  return hr ? `${d.toLocaleString('fa-IR')} روز و ${hr.toLocaleString('fa-IR')} ساعت` : `${d.toLocaleString('fa-IR')} روز`;
}

/** زمان باقی‌مانده تا سررسید یا گذشته از آن — برای نشانگر SLA */
export function dueLabel(dueIso: string | null, now = Date.now()): { text: string; overdue: boolean } | null {
  if (!dueIso) return null;
  const diffMins = (new Date(dueIso).getTime() - now) / 60000;
  if (diffMins >= 0) return { text: `${formatMinutes(diffMins)} مانده`, overdue: false };
  return { text: `${formatMinutes(-diffMins)} گذشته`, overdue: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes.toLocaleString('fa-IR')} بایت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} کیلوبایت`;
  return `${(bytes / 1024 / 1024).toFixed(1)} مگابایت`;
}

/** انواع رکورد مالی قابل‌اتصال به تیکت، با مسیر صفحه‌ی آن */
export const RELATED_TYPES: { value: string; label: string; href?: (tenantId: string, id: string) => string }[] = [
  { value: 'sale_invoice',      label: 'فاکتور فروش', href: (t, id) => `/tenants/${t}/store/invoices/sale/${id}` },
  { value: 'purchase_invoice',  label: 'فاکتور خرید', href: (t, id) => `/tenants/${t}/store/invoices/purchase/${id}` },
  { value: 'journal_entry',     label: 'سند حسابداری', href: (t, id) => `/tenants/${t}/accounting/journal/${id}` },
  { value: 'payment',           label: 'دریافت/پرداخت' },
  { value: 'cheque',            label: 'چک' },
  { value: 'other',             label: 'سایر' },
];

/** تبدیل تب انتخاب‌شده به پارامترهای API */
export function viewToQuery(view: string | undefined): {
  status?: string; mine?: boolean; unassigned?: boolean; overdue?: boolean;
} {
  switch (view) {
    case 'mine':       return { status: 'new,open,pending_requester,answered', mine: true };
    case 'unassigned': return { status: 'new,open,pending_requester,answered', unassigned: true };
    case 'overdue':    return { overdue: true };
    case 'closed':     return { status: 'resolved,closed' };
    case 'all':        return {};
    default:           return { status: 'new,open,pending_requester,answered' };
  }
}
