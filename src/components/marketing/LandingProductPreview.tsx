import Image from 'next/image';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  FileCheck2,
  Package,
  Plus,
  Receipt,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';

const connectedResults: readonly {
  title: string;
  detail: string;
  icon: LucideIcon;
}[] = [
  {
    title: 'گردش کالا در انبار',
    detail: 'اثر کالای فاکتور در اسناد و کاردکس انبار قابل پیگیری است.',
    icon: Package,
  },
  {
    title: 'سند حسابداری مرتبط',
    detail: 'ثبت مالی از سند مبنا جدا نمی‌شود و ارتباط آن باقی می‌ماند.',
    icon: BookOpen,
  },
  {
    title: 'ادامه در خزانه‌داری',
    detail: 'دریافت و تسویه در همان جریان عملیاتی دنبال می‌شود.',
    icon: WalletCards,
  },
];

const flowModules: readonly {
  title: string;
  icon: LucideIcon;
}[] = [
  { title: 'فروش', icon: Receipt },
  { title: 'انبار', icon: Package },
  { title: 'حسابداری', icon: BookOpen },
  { title: 'خزانه‌داری', icon: WalletCards },
];

export function LandingProductPreview() {
  return (
    <div className="mt-10 min-w-0 overflow-hidden border-y border-[var(--border-secondary)] border-t-[var(--color-brand-600)] bg-[var(--bg-elevated)] shadow-[0_32px_85px_-58px_var(--color-brand-800)] sm:rounded-xl sm:border sm:border-t-2">
      <div className="flex min-h-14 items-center justify-between gap-4 border-b border-[var(--border-primary)] px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md">
            <Image
              src="/brand/logo-mark-128.png"
              alt=""
              fill
              priority
              sizes="32px"
              className="brand-logo-light object-contain"
            />
            <Image
              src="/brand/logo-mark-white-512.png"
              alt=""
              fill
              priority
              sizes="32px"
              className="brand-logo-dark object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--text-primary)]">محیط یکپارچه ریکار</p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
              نمونه‌ای از ارتباط عملیات فروش با بخش‌های مالی
            </p>
          </div>
        </div>
        <span className="hidden items-center gap-1.5 text-xs font-medium text-[var(--success)] sm:inline-flex">
          <Check size={14} aria-hidden="true" />
          یک ثبت، ادامه‌ای قابل پیگیری
        </span>
      </div>

      <div className="grid min-w-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.68fr)]">
        <div className="min-w-0 p-4 sm:p-6 lg:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-primary)] pb-5">
            <div>
              <p className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                فروش / فاکتورهای فروش
                <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" aria-hidden="true" />
                <span>پیش‌نویس</span>
              </p>
              <h2 className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">ثبت فاکتور فروش</h2>
            </div>
            <span className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[var(--color-brand-600)] px-4 text-xs font-semibold text-white">
              ثبت فاکتور
              <ArrowLeft size={14} aria-hidden="true" />
            </span>
          </div>

          <div className="grid gap-3 py-5 sm:grid-cols-3">
            {['مشتری', 'انبار پیش‌فرض', 'تاریخ فاکتور'].map((label) => (
              <div key={label}>
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">{label}</p>
                <div className="flex h-10 items-center justify-between rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-xs text-[var(--text-secondary)]">
                  <span>انتخاب کنید</span>
                  <ChevronLeft size={13} aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border-primary)]">
            <div className="grid grid-cols-[minmax(8rem,1.8fr)_minmax(5rem,1fr)_4rem] bg-[var(--bg-secondary)] px-3 py-2.5 text-[11px] font-semibold text-[var(--text-secondary)] sm:grid-cols-[2fr_1fr_.75fr_1fr]">
              <span>کالا یا خدمت</span>
              <span>انبار</span>
              <span>مقدار</span>
              <span className="hidden sm:block">مبلغ</span>
            </div>
            <div className="flex min-h-32 flex-col items-center justify-center border-t border-[var(--border-primary)] px-4 py-5 text-center">
              <FileCheck2 size={19} className="text-[var(--color-brand-500)]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">اقلام فاکتور در همین سند ثبت می‌شوند</p>
              <p className="mt-1 text-[11px] leading-5 text-[var(--text-secondary)]">
                کالا یا خدمت را انتخاب کنید تا ادامه‌ی گردش مالی از همین‌جا شکل بگیرد.
              </p>
              <span className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-elevated)] px-3 text-[11px] font-semibold text-[var(--text-primary)]">
                <Plus size={13} aria-hidden="true" />
                افزودن کالا یا خدمت
              </span>
            </div>
          </div>
        </div>

        <aside className="border-t border-[var(--border-primary)] bg-[color-mix(in_oklch,var(--color-brand-500)_4%,var(--bg-secondary))] p-5 sm:p-6 lg:border-r lg:border-t-0 lg:p-7">
          <p className="text-sm font-bold text-[var(--text-primary)]">اثر همین ثبت در ریکار</p>
          <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
            هر بخش ادامه‌ی همان عملیات است؛ بدون ثبت دوباره یا گم شدن ارتباط سندها.
          </p>

          <div className="mt-6">
            {connectedResults.map(({ title, detail, icon: Icon }, index) => (
              <div key={title} className="relative flex gap-3.5 pb-6 last:pb-0">
                {index < connectedResults.length - 1 && (
                  <span className="absolute right-[1.0625rem] top-8 h-[calc(100%-1.5rem)] w-px bg-[var(--border-secondary)]" />
                )}
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-secondary)] bg-[var(--bg-elevated)] text-[var(--color-brand-600)]">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="pt-0.5">
                  <span className="block text-xs font-bold text-[var(--text-primary)]">{title}</span>
                  <span className="mt-1 block text-[11px] leading-5 text-[var(--text-secondary)]">{detail}</span>
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div className="overflow-x-auto border-t border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 py-3 sm:px-6">
        <div className="flex min-w-max items-center gap-5" aria-label="جریان متصل ماژول‌های ریکار">
          {flowModules.map(({ title, icon: Icon }, index) => (
            <div key={title} className="flex items-center gap-5">
              <span className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <Icon size={15} className="text-[var(--color-brand-600)]" aria-hidden="true" />
                {title}
              </span>
              {index < flowModules.length - 1 && (
                <ArrowLeft size={14} className="text-[var(--border-strong)]" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
