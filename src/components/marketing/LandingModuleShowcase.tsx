'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  BadgeDollarSign,
  Blocks,
  BookOpen,
  Building,
  Check,
  Factory,
  FileSearch,
  Globe,
  Package,
  Receipt,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  Wallet,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import type { PublicCatalogModule } from '@/features/marketing/publicCatalog';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';

type ModuleShowcaseItem = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  capabilities: readonly string[];
  price?: string;
};

type WorkspaceConfig = {
  title: string;
  action: string;
  columns: readonly string[];
  emptyText: string;
};

const MODULE_ICONS: Record<string, LucideIcon> = {
  ACC: BookOpen,
  INV: Package,
  SAL: Receipt,
  PURCHASES: ShoppingBag,
  TREASURY: Wallet,
  PRD: Factory,
  PAY: BadgeDollarSign,
  FA: Building,
  STOREFRONT: Globe,
  VISITOR_PORTAL: Users,
};

const WORKSPACES: Record<string, WorkspaceConfig> = {
  ACC: {
    title: 'فهرست اسناد حسابداری',
    action: 'ثبت سند',
    columns: ['شماره سند', 'تاریخ', 'شرح', 'بدهکار', 'بستانکار', 'وضعیت'],
    emptyText: 'اسناد ثبت‌شده همراه با شرح، طرف حساب و وضعیت در این فهرست دیده می‌شوند.',
  },
  INV: {
    title: 'کاردکس و گردش کالا',
    action: 'سند انبار',
    columns: ['کالا', 'انبار', 'ورودی', 'خروجی', 'مانده'],
    emptyText: 'ورودی، خروجی و مانده‌ی هر کالا در ارتباط با اسناد انبار قابل بررسی است.',
  },
  SAL: {
    title: 'فاکتورهای فروش',
    action: 'فاکتور فروش',
    columns: ['شماره', 'مشتری', 'تاریخ', 'مبلغ', 'وضعیت'],
    emptyText: 'فاکتورها از ثبت مشتری و اقلام تا دریافت و اثر حسابداری دنبال می‌شوند.',
  },
  PURCHASES: {
    title: 'فاکتورهای خرید',
    action: 'فاکتور خرید',
    columns: ['شماره', 'فروشنده', 'تاریخ', 'مبلغ', 'وضعیت'],
    emptyText: 'خرید، رسید انبار و پرداخت مرتبط در یک مسیر قابل پیگیری باقی می‌مانند.',
  },
  TREASURY: {
    title: 'گردش حساب‌های خزانه',
    action: 'ثبت دریافت',
    columns: ['حساب', 'نوع', 'شرح', 'دریافت', 'پرداخت'],
    emptyText: 'دریافت‌ها، پرداخت‌ها، بانک و صندوق کنار اسناد مبنا بررسی می‌شوند.',
  },
  PRD: {
    title: 'سفارش‌های تولید',
    action: 'سفارش تولید',
    columns: ['شماره سفارش', 'محصول', 'برنامه', 'وضعیت'],
    emptyText: 'سفارش‌ها و وضعیت تولید در ارتباط با کالا و انبار مدیریت می‌شوند.',
  },
  PAY: {
    title: 'دوره‌های حقوق و دستمزد',
    action: 'دوره جدید',
    columns: ['دوره', 'کارکنان', 'وضعیت', 'عملیات'],
    emptyText: 'دوره‌ها، کارکنان و وضعیت محاسبات در یک فهرست منظم در دسترس‌اند.',
  },
  FA: {
    title: 'فهرست دارایی‌ها',
    action: 'دارایی جدید',
    columns: ['کد اموال', 'عنوان', 'گروه', 'وضعیت'],
    emptyText: 'دارایی‌ها بر اساس گروه، محل و وضعیت نگهداری و پیگیری می‌شوند.',
  },
  STOREFRONT: {
    title: 'کالاهای ویترین فروش',
    action: 'مدیریت ویترین',
    columns: ['کالا', 'موجودی', 'قیمت', 'وضعیت'],
    emptyText: 'کالاهای قابل عرضه با اطلاعات موجودی و وضعیت نمایش داده می‌شوند.',
  },
  VISITOR_PORTAL: {
    title: 'برنامه ویزیت مشتریان',
    action: 'ویزیت جدید',
    columns: ['مشتری', 'آخرین بازدید', 'سند', 'وضعیت'],
    emptyText: 'مشتری، ویزیت و سند ایجادشده در ادامه‌ی همان مسیر دیده می‌شوند.',
  },
};

const FALLBACK_MODULES: readonly ModuleShowcaseItem[] = [
  {
    id: 'ACC',
    title: 'حسابداری',
    description: 'سرفصل‌ها، اسناد و گزارش‌های مالی را در یک جریان منظم مدیریت کنید.',
    icon: BookOpen,
    capabilities: ['سرفصل‌ها', 'اسناد حسابداری', 'گزارش‌های مالی', 'دوره مالی'],
  },
  {
    id: 'INV',
    title: 'انبارداری',
    description: 'موجودی کالا، گردش انبار و کاردکس را با دید دقیق‌تری دنبال کنید.',
    icon: Package,
    capabilities: ['کالاها', 'انبارها', 'اسناد انبار', 'کاردکس'],
  },
  {
    id: 'SAL',
    title: 'فروش',
    description: 'از مشتری و پیش‌فاکتور تا فاکتور و دریافت را در یک مسیر پیگیری کنید.',
    icon: Receipt,
    capabilities: ['مشتریان', 'پیش‌فاکتور', 'فاکتور فروش', 'گزارش فروش'],
  },
  {
    id: 'PURCHASES',
    title: 'خرید',
    description: 'فروشندگان، فاکتورهای خرید، رسید انبار و پرداخت‌ها را هماهنگ نگه دارید.',
    icon: ShoppingBag,
    capabilities: ['فروشندگان', 'فاکتور خرید', 'رسید انبار', 'گزارش خرید'],
  },
  {
    id: 'TREASURY',
    title: 'خزانه‌داری',
    description: 'صندوق، حساب‌های بانکی، چک‌ها و انتقال‌ها را کنار جریان مالی ببینید.',
    icon: WalletCards,
    capabilities: ['صندوق‌ها', 'حساب‌های بانکی', 'چک‌ها', 'دریافت و پرداخت'],
  },
] as const;

function rialToTomanDigits(priceIrr: number): string {
  return toPersianDigits(new Intl.NumberFormat('fa-IR').format(Math.floor(priceIrr / 10)));
}

function mapCatalogModules(modules: PublicCatalogModule[]): ModuleShowcaseItem[] {
  return modules.map((module) => ({
    id: module.code,
    title: module.name,
    description: module.description,
    icon: MODULE_ICONS[module.code] ?? Blocks,
    capabilities: module.features
      .map((feature) => feature.name.trim())
      .filter(
        (featureName, index, featureNames) =>
          featureName.length > 0 && featureNames.indexOf(featureName) === index
      ),
    price:
      module.final_price > 0
        ? `${rialToTomanDigits(module.final_price)} تومان در ماه`
        : 'رایگان',
  }));
}

export function LandingModuleShowcase({ modules }: { modules?: PublicCatalogModule[] }) {
  const items = useMemo<readonly ModuleShowcaseItem[]>(() => {
    const catalogItems = mapCatalogModules(
      (modules ?? [])
        .filter((module) => module.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
    );
    return catalogItems.length > 0 ? catalogItems : FALLBACK_MODULES;
  }, [modules]);

  const itemSetKey = items.map((module) => module.id).join('|');
  return <ModuleShowcaseContent key={itemSetKey} items={items} />;
}

function ModuleShowcaseContent({ items }: { items: readonly ModuleShowcaseItem[] }) {
  const [activeId, setActiveId] = useState(items[0].id);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeModule = items.find((module) => module.id === activeId) ?? items[0];
  const activeIndex = items.findIndex((module) => module.id === activeModule.id);

  const selectAt = (index: number) => {
    const normalized = (index + items.length) % items.length;
    setActiveId(items[normalized].id);
    tabRefs.current[normalized]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault();
      selectAt(activeIndex + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault();
      selectAt(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectAt(items.length - 1);
    }
  };

  return (
    <section id="modules" className="border-y border-[var(--color-brand-800)] bg-[var(--color-brand-700)] py-20 md:py-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h2 className="max-w-3xl text-balance text-3xl font-bold leading-[1.4] tracking-[-0.025em] text-white md:text-4xl lg:col-span-7">
            هر ماژول، ادامه‌ی همان جریان مالی است.
          </h2>
          <p className="max-w-xl text-sm leading-7 text-white/80 md:text-base md:leading-8 lg:col-span-5">
            ماژول را انتخاب کنید تا ساختار محیط کار، امکانات ثبت‌شده و جایگاه آن را در عملیات روزمره ببینید.
          </p>
        </div>

        <div className="mt-10 overflow-hidden border-y border-white/20 bg-[var(--bg-elevated)] shadow-[0_30px_80px_-42px_var(--color-brand-950)] sm:rounded-xl sm:border-x">
          <div
            role="tablist"
            aria-label="ماژول‌های ریکار"
            className="flex overflow-x-auto border-b border-[var(--border-secondary)] px-1 sm:px-3"
          >
            {items.map((module, index) => {
              const Icon = module.icon;
              const isActive = module.id === activeModule.id;

              return (
                <button
                  key={module.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  id={`landing-module-tab-${module.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-controls={`landing-module-panel-${module.id}`}
                  onClick={() => setActiveId(module.id)}
                  onKeyDown={handleKeyDown}
                  className={cn(
                    'relative flex min-h-14 min-w-max shrink-0 items-center gap-2.5 px-4 text-sm font-semibold transition-colors sm:min-h-16 sm:px-5',
                    isActive
                      ? 'text-[var(--text-primary)] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-[var(--color-brand-600)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon
                    size={16}
                    className={isActive ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-tertiary)]'}
                    aria-hidden="true"
                  />
                  {module.title}
                </button>
              );
            })}
          </div>

          <div
            key={activeModule.id}
            id={`landing-module-panel-${activeModule.id}`}
            role="tabpanel"
            aria-labelledby={`landing-module-tab-${activeModule.id}`}
            className="landing-module-enter grid min-w-0 gap-8 p-4 sm:p-7 lg:grid-cols-[minmax(17rem,0.62fr)_minmax(0,1.38fr)] lg:gap-10 lg:p-9"
          >
            <ModuleNarrative module={activeModule} />
            <ProductWorkspace module={activeModule} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ModuleNarrative({ module }: { module: ModuleShowcaseItem }) {
  const Icon = module.icon;

  return (
    <div className="min-w-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-secondary)] bg-[var(--bg-secondary)] text-[var(--color-brand-600)]">
        <Icon size={19} aria-hidden="true" />
      </div>
      <h3 className="mt-5 text-2xl font-bold text-[var(--text-primary)] md:text-3xl">{module.title}</h3>
      <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">{module.description}</p>

      {module.price && (
        <div className="mt-6 border-y border-[var(--border-primary)] py-3">
          <span className="text-xs text-[var(--text-secondary)]">هزینه فعلی در کاتالوگ</span>
          <strong className="mt-1 block text-sm text-[var(--text-primary)]">{module.price}</strong>
        </div>
      )}

      <div className="mt-6">
        <p className="text-xs font-bold text-[var(--text-primary)]">امکانات ثبت‌شده</p>
        {module.capabilities.length > 0 ? (
          <ul className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {module.capabilities.map((capability) => (
              <li key={capability} className="flex items-start gap-2 text-xs leading-6 text-[var(--text-secondary)]">
                <Check size={14} className="mt-1 shrink-0 text-[var(--color-brand-600)]" aria-hidden="true" />
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
            جزئیات امکانات این ماژول در کاتالوگ عمومی درج نشده است.
          </p>
        )}
      </div>
    </div>
  );
}

function ProductWorkspace({ module }: { module: ModuleShowcaseItem }) {
  const config = WORKSPACES[module.id] ?? {
    title: `محیط کار ${module.title}`,
    action: 'عملیات جدید',
    columns: ['عنوان', 'شرح', 'وضعیت', 'عملیات'],
    emptyText: 'اطلاعات این بخش در محیط کار ماژول ثبت و پیگیری می‌شوند.',
  };
  const Icon = module.icon;

  return (
    <div className="min-w-0 self-start overflow-hidden rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-primary)] shadow-[0_18px_45px_-38px_var(--color-brand-800)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-primary)] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[color-mix(in_oklch,var(--color-brand-500)_9%,var(--bg-secondary))] text-[var(--color-brand-600)]">
            <Icon size={17} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">{config.title}</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">نمای ساختار محیط محصول</p>
          </div>
        </div>
        <span className="inline-flex min-h-10 items-center rounded-md bg-[var(--color-brand-600)] px-4 text-xs font-semibold text-white">
          {config.action}
        </span>
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-3 sm:px-4">
        <span className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-secondary)] sm:max-w-72">
          <Search size={14} aria-hidden="true" />
          جست‌وجو در فهرست
        </span>
        <span className="flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-secondary)]">
          <SlidersHorizontal size={13} aria-hidden="true" />
          فیلتر
        </span>
      </div>

      <div className="grid grid-cols-2 gap-px bg-[var(--border-primary)] sm:hidden">
        {config.columns.slice(0, 4).map((column) => (
          <div key={column} className="bg-[var(--bg-primary)] px-3 py-3">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">{column}</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">—</p>
          </div>
        ))}
      </div>

      <div className="hidden sm:block">
        <div
          className="grid border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-3 text-[11px] font-semibold text-[var(--text-secondary)]"
          style={{ gridTemplateColumns: `repeat(${config.columns.length}, minmax(0, 1fr))` }}
        >
          {config.columns.map((column) => (
            <span key={column}>{column}</span>
          ))}
        </div>
      </div>

      <div className="flex min-h-36 flex-col items-center justify-center border-t border-[var(--border-primary)] px-5 py-7 text-center sm:border-t-0">
        <FileSearch size={21} className="text-[var(--color-brand-500)]" aria-hidden="true" />
        <p className="mt-3 max-w-md text-xs font-semibold leading-6 text-[var(--text-primary)]">{config.emptyText}</p>
        <p className="mt-1 text-[11px] leading-5 text-[var(--text-secondary)]">
          اطلاعات واقعی پس از ورود به محیط حساب نمایش داده می‌شود.
        </p>
      </div>
    </div>
  );
}
