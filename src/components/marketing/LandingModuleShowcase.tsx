'use client';

import {
  forwardRef,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  BadgeDollarSign,
  Blocks,
  BookOpen,
  Building,
  Check,
  Factory,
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
  },
  INV: {
    title: 'کاردکس و گردش کالا',
    action: 'سند انبار',
    columns: ['کالا', 'انبار', 'ورودی', 'خروجی', 'مانده'],
  },
  SAL: {
    title: 'فاکتورهای فروش',
    action: 'فاکتور فروش',
    columns: ['شماره', 'مشتری', 'تاریخ', 'مبلغ', 'وضعیت'],
  },
  PURCHASES: {
    title: 'فاکتورهای خرید',
    action: 'فاکتور خرید',
    columns: ['شماره', 'فروشنده', 'تاریخ', 'مبلغ', 'وضعیت'],
  },
  TREASURY: {
    title: 'گردش حساب‌های خزانه',
    action: 'ثبت دریافت',
    columns: ['حساب', 'نوع', 'شرح', 'دریافت', 'پرداخت'],
  },
  PRD: {
    title: 'سفارش‌های تولید',
    action: 'سفارش تولید',
    columns: ['شماره سفارش', 'محصول', 'برنامه', 'وضعیت'],
  },
  PAY: {
    title: 'دوره‌های حقوق و دستمزد',
    action: 'دوره جدید',
    columns: ['دوره', 'کارکنان', 'وضعیت', 'عملیات'],
  },
  FA: {
    title: 'فهرست دارایی‌ها',
    action: 'دارایی جدید',
    columns: ['کد اموال', 'عنوان', 'گروه', 'وضعیت'],
  },
  STOREFRONT: {
    title: 'کالاهای ویترین فروش',
    action: 'مدیریت ویترین',
    columns: ['کالا', 'موجودی', 'قیمت', 'وضعیت'],
  },
  VISITOR_PORTAL: {
    title: 'برنامه ویزیت مشتریان',
    action: 'ویزیت جدید',
    columns: ['مشتری', 'آخرین بازدید', 'سند', 'وضعیت'],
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
    <section id="modules" className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.7fr)]">
          <h2 className="max-w-3xl text-3xl font-black leading-[1.35] tracking-[-0.025em] text-[var(--text-primary)] md:text-4xl">
            هر ماژول، بخشی از یک جریان مالی واحد
          </h2>
          <p className="max-w-xl text-sm leading-7 text-[var(--text-secondary)] md:text-base md:leading-8">
            ماژول را انتخاب کنید تا ساختار واقعی محیط کار و ابزارهایی را که در اختیار شما می‌گذارد ببینید.
          </p>
        </div>

        <div className="mt-10 overflow-hidden border-y border-[var(--border-secondary)] bg-[var(--bg-elevated)] sm:rounded-xl sm:border">
          <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <div
              role="tablist"
              aria-label="ماژول‌های ریکار"
              className="flex gap-1 overflow-x-auto border-b border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 lg:block lg:space-y-1 lg:overflow-visible lg:border-b-0 lg:border-l lg:p-3"
            >
              {items.map((module, index) => (
                <ModuleTab
                  key={module.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  module={module}
                  isActive={module.id === activeModule.id}
                  onClick={() => setActiveId(module.id)}
                  onKeyDown={handleKeyDown}
                />
              ))}
            </div>

            <div
              key={activeModule.id}
              id={`landing-module-panel-${activeModule.id}`}
              role="tabpanel"
              aria-labelledby={`landing-module-tab-${activeModule.id}`}
              className="landing-module-enter min-w-0 p-4 sm:p-6 lg:p-8"
            >
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-brand-600)]">
                    ماژول {activeModule.title}
                  </p>
                  <h3 className="mt-2 text-2xl font-black text-[var(--text-primary)] md:text-3xl">
                    {activeModule.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">
                    {activeModule.description}
                  </p>
                </div>
                {activeModule.price && (
                  <p className="border-r-2 border-[var(--color-brand-500)] pe-3 text-xs leading-6 text-[var(--text-tertiary)] lg:max-w-44">
                    قیمت فعلی کاتالوگ
                    <strong className="block text-sm text-[var(--text-primary)]">{activeModule.price}</strong>
                  </p>
                )}
              </div>

              <ProductWorkspace module={activeModule} />

              <div className="mt-5 border-t border-[var(--border-primary)] pt-5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">امکانات ثبت‌شده برای این ماژول</p>
                {activeModule.capabilities.length > 0 ? (
                  <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
                    {activeModule.capabilities.map((capability) => (
                      <li key={capability} className="flex items-start gap-2 text-xs leading-6 text-[var(--text-secondary)]">
                        <Check size={14} className="mt-1 shrink-0 text-[var(--color-brand-600)]" aria-hidden="true" />
                        {capability}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs leading-6 text-[var(--text-tertiary)]">
                    جزئیات امکانات این ماژول در کاتالوگ عمومی درج نشده است.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductWorkspace({ module }: { module: ModuleShowcaseItem }) {
  const config = WORKSPACES[module.id] ?? {
    title: `محیط کار ${module.title}`,
    action: 'عملیات جدید',
    columns: ['عنوان', 'شرح', 'وضعیت', 'عملیات'],
  };
  const Icon = module.icon;

  return (
    <div className="mt-7 overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-primary)] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[color-mix(in_oklch,var(--color-brand-500)_10%,var(--bg-secondary))] text-[var(--color-brand-600)]">
            <Icon size={16} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">{config.title}</p>
            <p className="mt-0.5 text-[9px] text-[var(--text-tertiary)]">نمای نزدیک از ساختار محیط محصول</p>
          </div>
        </div>
        <span className="rounded-md bg-[var(--color-brand-600)] px-3 py-2 text-[10px] font-semibold text-white">
          {config.action}
        </span>
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-2.5">
        <span className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2.5 text-[10px] text-[var(--text-quaternary)] sm:max-w-64">
          <Search size={13} aria-hidden="true" />
          جست‌وجو در فهرست
        </span>
        <span className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2.5 text-[10px] text-[var(--text-secondary)]">
          <SlidersHorizontal size={12} aria-hidden="true" />
          فیلترها
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[36rem]">
          <div
            className="grid border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-2.5 text-[9px] font-semibold text-[var(--text-secondary)]"
            style={{ gridTemplateColumns: `repeat(${config.columns.length}, minmax(0, 1fr))` }}
          >
            {config.columns.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid min-h-11 items-center border-b border-[var(--border-primary)] px-4 last:border-b-0"
              style={{ gridTemplateColumns: `repeat(${config.columns.length}, minmax(0, 1fr))` }}
            >
              {config.columns.map((column, columnIndex) => (
                <span
                  key={column}
                  className={cn(
                    'h-2 rounded-full bg-[var(--bg-tertiary)]',
                    columnIndex === 0 ? (row % 2 === 0 ? 'w-3/4' : 'w-1/2') : 'w-2/5'
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const ModuleTab = forwardRef<
  HTMLButtonElement,
  {
    module: ModuleShowcaseItem;
    isActive: boolean;
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  }
>(function ModuleTab({ module, isActive, onClick, onKeyDown }, ref) {
  const Icon = module.icon;

  return (
    <button
      ref={ref}
      id={`landing-module-tab-${module.id}`}
      type="button"
      role="tab"
      tabIndex={isActive ? 0 : -1}
      aria-selected={isActive}
      aria-controls={`landing-module-panel-${module.id}`}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cn(
        'group flex min-w-40 shrink-0 items-center gap-2.5 rounded-lg border-r-2 px-3 py-3 text-start transition-colors lg:w-full lg:min-w-0',
        isActive
          ? 'border-[var(--color-brand-500)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]'
      )}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
          isActive
            ? 'bg-[color-mix(in_oklch,var(--color-brand-500)_11%,var(--bg-secondary))] text-[var(--color-brand-600)]'
            : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]'
        )}
      >
        <Icon size={16} aria-hidden="true" />
      </span>
      <span className="whitespace-nowrap text-sm font-semibold">{module.title}</span>
    </button>
  );
});
