import {
  BookOpen,
  Check,
  ChevronLeft,
  Landmark,
  Package,
  Receipt,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';

const modules: readonly {
  title: string;
  detail: string;
  icon: LucideIcon;
  active?: boolean;
}[] = [
  { title: 'فروش', detail: 'فاکتور و مشتری', icon: Receipt, active: true },
  { title: 'انبار', detail: 'موجودی و کاردکس', icon: Package },
  { title: 'خزانه‌داری', detail: 'دریافت و پرداخت', icon: WalletCards },
  { title: 'حسابداری', detail: 'اسناد و گزارش‌ها', icon: BookOpen },
];

const results: readonly {
  title: string;
  detail: string;
  icon: LucideIcon;
}[] = [
  {
    title: 'حواله‌ی انبار',
    detail: 'اثر کالا در گردش موجودی',
    icon: Package,
  },
  {
    title: 'سند حسابداری',
    detail: 'اثر مالیِ قابل پیگیری',
    icon: BookOpen,
  },
  {
    title: 'ثبت دریافت',
    detail: 'ادامه‌ی کار در خزانه‌داری',
    icon: WalletCards,
  },
];

export function LandingProductPreview() {
  return (
    <div className="mt-10 min-w-0 overflow-hidden border-y border-[var(--border-secondary)] bg-[var(--bg-elevated)] shadow-[0_24px_70px_-48px_var(--color-brand-700)] sm:rounded-xl sm:border">
      <div className="flex min-h-14 items-center justify-between border-b border-[var(--border-primary)] px-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg">
            <Image
              src="/brand/logo-mark-128.png"
              alt=""
              fill
              sizes="32px"
              className="brand-logo-light object-contain"
            />
            <Image
              src="/brand/logo-mark-white-512.png"
              alt=""
              fill
              sizes="32px"
              className="brand-logo-dark object-contain"
            />
          </span>
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">محیط کار ریکار</p>
            <p className="mt-0.5 text-[10px] text-[var(--text-tertiary)]">شرکت و دوره مالی فعال</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--success)]">
          <Check size={13} aria-hidden="true" />
          جریان متصل عملیات
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[11.5rem_minmax(0,1fr)_16rem]">
        <nav
          aria-label="نمونه ماژول‌های ریکار"
          className="flex min-w-0 gap-1 overflow-x-auto border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] p-2 lg:block lg:space-y-1 lg:overflow-visible lg:border-b-0 lg:border-l lg:p-3"
        >
          {modules.map(({ title, detail, icon: Icon, active }) => (
            <div
              key={title}
              className={`flex min-w-36 items-center gap-2.5 rounded-lg px-3 py-2.5 lg:min-w-0 ${
                active
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon
                size={16}
                className={active ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-tertiary)]'}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold">{title}</span>
                <span className="mt-0.5 hidden truncate text-[9px] text-[var(--text-tertiary)] lg:block">
                  {detail}
                </span>
              </span>
            </div>
          ))}
        </nav>

        <div className="min-w-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-primary)] pb-4">
            <div>
              <p className="text-[10px] font-medium text-[var(--text-tertiary)]">فروش / فاکتورها</p>
              <h2 className="mt-1 text-base font-bold text-[var(--text-primary)]">ثبت فاکتور فروش</h2>
            </div>
            <span className="rounded-lg bg-[var(--color-brand-600)] px-3 py-2 text-[11px] font-semibold text-white">
              ثبت فاکتور
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-3">
            {['مشتری', 'انبار پیش‌فرض', 'تاریخ فاکتور'].map((label) => (
              <div key={label}>
                <p className="mb-1.5 text-[10px] text-[var(--text-tertiary)]">{label}</p>
                <div className="flex h-9 items-center justify-between rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2.5 text-[10px] text-[var(--text-quaternary)]">
                  <span>انتخاب کنید</span>
                  <ChevronLeft size={12} aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border-primary)]">
            <div className="grid grid-cols-[minmax(7rem,1.7fr)_minmax(4.5rem,1fr)_3.5rem_4.5rem] bg-[var(--bg-secondary)] px-3 py-2 text-[9px] font-semibold text-[var(--text-secondary)] sm:grid-cols-[2fr_1fr_.7fr_1fr_1fr]">
              <span>کالا / خدمت</span>
              <span>انبار</span>
              <span>مقدار</span>
              <span>واحد</span>
              <span className="hidden sm:block">خالص</span>
            </div>
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="grid min-h-10 grid-cols-[minmax(7rem,1.7fr)_minmax(4.5rem,1fr)_3.5rem_4.5rem] items-center border-t border-[var(--border-primary)] px-3 sm:grid-cols-[2fr_1fr_.7fr_1fr_1fr]"
              >
                <span className={`h-2 rounded-full bg-[var(--bg-tertiary)] ${row === 1 ? 'w-3/5' : 'w-4/5'}`} />
                <span className="h-2 w-2/3 rounded-full bg-[var(--bg-tertiary)]" />
                <span className="text-[10px] text-[var(--text-quaternary)]">—</span>
                <span className="h-2 w-1/2 rounded-full bg-[var(--bg-tertiary)]" />
                <span className="hidden text-[10px] text-[var(--text-quaternary)] sm:block">—</span>
              </div>
            ))}
          </div>
        </div>

        <aside className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 lg:border-r lg:border-t-0">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <Landmark size={15} className="text-[var(--color-brand-600)]" aria-hidden="true" />
            اثر همین عملیات
          </div>
          <p className="mt-2 text-[10px] leading-5 text-[var(--text-tertiary)]">
            جزئیات مرتبط بدون جدا شدن از سند مبنا قابل پیگیری می‌ماند.
          </p>

          <div className="mt-4">
            {results.map(({ title, detail, icon: Icon }, index) => (
              <div key={title} className="relative flex gap-3 pb-5 last:pb-0">
                {index < results.length - 1 && (
                  <span className="absolute right-[0.9375rem] top-7 h-[calc(100%-1.25rem)] w-px bg-[var(--border-secondary)]" />
                )}
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-secondary)] bg-[var(--bg-elevated)] text-[var(--color-brand-600)]">
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span className="pt-0.5">
                  <span className="block text-[11px] font-semibold text-[var(--text-primary)]">{title}</span>
                  <span className="mt-0.5 block text-[9px] leading-4 text-[var(--text-tertiary)]">{detail}</span>
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
