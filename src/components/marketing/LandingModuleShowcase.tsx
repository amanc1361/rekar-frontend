'use client';

import { useMemo, useState } from 'react';
import {
  BadgeDollarSign,
  BarChart3,
  Blocks,
  BookOpen,
  Boxes,
  Building,
  CheckCircle2,
  Factory,
  FileText,
  Globe,
  Landmark,
  Package,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Wallet,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import type { PublicCatalogModule } from '@/features/marketing/publicCatalog';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';
import { LandingSectionHeading } from './LandingSectionHeading';

type ModuleShowcaseItem = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accentIcon: LucideIcon;
  capabilities: readonly string[];
  stats: readonly { label: string; value: string }[];
};

/** آیکن هر ماژول بر اساس کد آن (مطابق ماژول‌های بک‌اند). */
const MODULE_ICONS: Record<string, { icon: LucideIcon; accentIcon: LucideIcon }> = {
  ACC: { icon: BookOpen, accentIcon: BarChart3 },
  INV: { icon: Package, accentIcon: Boxes },
  SAL: { icon: Receipt, accentIcon: ShoppingCart },
  PURCHASES: { icon: ShoppingBag, accentIcon: Truck },
  TREASURY: { icon: Wallet, accentIcon: Landmark },
  PRD: { icon: Factory, accentIcon: Boxes },
  PAY: { icon: BadgeDollarSign, accentIcon: WalletCards },
  FA: { icon: Building, accentIcon: BarChart3 },
  STOREFRONT: { icon: Globe, accentIcon: ShoppingBag },
};

/** قیمت ریال → عدد فارسی به تومان (بدون پسوند). */
function rialToTomanDigits(priceIrr: number): string {
  return toPersianDigits(new Intl.NumberFormat('fa-IR').format(Math.floor(priceIrr / 10)));
}

/** ماژول‌های واقعی کاتالوگ → آیتم‌های نمایشی showcase. */
function mapCatalogModules(modules: PublicCatalogModule[]): ModuleShowcaseItem[] {
  return modules.map((m) => {
    const icons = MODULE_ICONS[m.code] ?? { icon: Blocks, accentIcon: Blocks };
    const capabilities = m.features
      .map((feature) => feature.name.trim())
      .filter(
        (featureName, index, featureNames) =>
          featureName.length > 0 && featureNames.indexOf(featureName) === index
      );
    const priceValue = m.final_price > 0 ? `${rialToTomanDigits(m.final_price)} تومان` : 'رایگان';

    return {
      id: m.code,
      title: m.name,
      description: m.description,
      icon: icons.icon,
      accentIcon: icons.accentIcon,
      capabilities,
      stats: [
        { label: 'قیمت ماژول', value: priceValue },
        { label: 'امکانات', value: toPersianDigits(m.features.length) },
      ],
    };
  });
}

const MODULES = [
  {
    id: 'accounting',
    title: 'حسابداری',
    description: 'سرفصل‌ها، اسناد و گزارش‌های مالی را در یک جریان منظم مدیریت کنید.',
    icon: BookOpen,
    accentIcon: BarChart3,
    capabilities: ['سرفصل‌ها', 'اسناد', 'گزارش‌ها', 'دوره مالی'],
    stats: [
      { label: 'ثبت عملیات', value: 'ساخت‌یافته' },
      { label: 'گزارش‌ها', value: 'مالی و مدیریتی' },
    ],
  },
  {
    id: 'inventory',
    title: 'انبار',
    description: 'موجودی کالا، گردش انبار و کاردکس را با دید دقیق‌تری دنبال کنید.',
    icon: Package,
    accentIcon: Boxes,
    capabilities: ['کالاها', 'انبارها', 'موجودی', 'کاردکس'],
    stats: [
      { label: 'ردیابی کالا', value: 'کاردکس' },
      { label: 'تمرکز', value: 'کنترل موجودی' },
    ],
  },
  {
    id: 'sales',
    title: 'فروش',
    description: 'از مشتری تا پیش‌فاکتور، فاکتور و دریافت‌ها را ساده‌تر پیگیری کنید.',
    icon: Receipt,
    accentIcon: ShoppingCart,
    capabilities: ['مشتریان', 'پیش‌فاکتور', 'فاکتور', 'دریافت‌ها'],
    stats: [
      { label: 'جریان', value: 'فاکتور تا دریافت' },
      { label: 'تمرکز', value: 'مشتری‌محور' },
    ],
  },
  {
    id: 'purchases',
    title: 'خرید',
    description: 'تأمین‌کنندگان، سفارش‌ها، فاکتورهای خرید و پرداخت‌ها را یکپارچه پیگیری کنید.',
    icon: ShoppingBag,
    accentIcon: Truck,
    capabilities: ['تأمین‌کنندگان', 'سفارش خرید', 'فاکتور خرید', 'پرداخت‌ها'],
    stats: [
      { label: 'جریان', value: 'خرید تا پرداخت' },
      { label: 'تمرکز', value: 'اسناد خرید' },
    ],
  },
  {
    id: 'treasury',
    title: 'خزانه‌داری',
    description: 'صندوق، حساب‌های بانکی، چک‌ها و انتقال‌های داخلی را کنار جریان مالی ببینید.',
    icon: WalletCards,
    accentIcon: Landmark,
    capabilities: ['صندوق‌ها', 'حساب بانکی', 'چک‌ها', 'تراکنش‌ها'],
    stats: [
      { label: 'پوشش', value: 'بانک، صندوق و چک' },
      { label: 'اتصال', value: 'ثبت مالی' },
    ],
  },
] as const satisfies readonly ModuleShowcaseItem[];

export function LandingModuleShowcase({ modules }: { modules?: PublicCatalogModule[] }) {
  const items = useMemo<readonly ModuleShowcaseItem[]>(() => {
    const activeCatalogModules = (modules ?? [])
      .filter((module) => module.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
    const catalogItems = mapCatalogModules(activeCatalogModules);

    // در صورت نبود ماژول فعال یا خاموش بودن بک‌اند، به توضیحات ثابت و غیرآماری برگرد.
    return catalogItems.length > 0 ? catalogItems : MODULES;
  }, [modules]);

  // با تغییر مجموعه ماژول‌ها، محتوای تب‌ها remount می‌شود تا activeId قدیمی باقی نماند.
  const itemSetKey = items.map((module) => module.id).join('|');

  return <ModuleShowcaseContent key={itemSetKey} items={items} />;
}

function ModuleShowcaseContent({
  items,
}: {
  items: readonly ModuleShowcaseItem[];
}) {
  const [activeId, setActiveId] = useState<string>(items[0].id);
  const activeModule = items.find((module) => module.id === activeId) ?? items[0];
  const AccentIcon = activeModule.accentIcon;

  return (
    <section
      id="modules"
      className="relative overflow-hidden border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-24 md:py-32"
    >
      <div
        className="pointer-events-none absolute -left-32 top-12 h-96 w-96 rounded-full bg-[color-mix(in_oklch,var(--accent)_10%,transparent)] blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
        <LandingSectionHeading
          eyebrow="ماژول‌ها"
          title="یک سیستم، برای تمام جریان‌های اصلی کسب‌وکار"
          description="ماژول‌های ریکار جداگانه فعال می‌شوند، اما داده‌ها و فرآیندهای مالی را در یک محیط هماهنگ نگه می‌دارند."
          className="mb-12 md:mb-14"
        />

        <div
          role="tablist"
          aria-label="ماژول‌های ریکار"
          className="mb-5 flex gap-2 overflow-x-auto rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 shadow-sm lg:flex-wrap lg:justify-center"
        >
          {items.map((module) => (
            <ModuleTab
              key={module.id}
              module={module}
              isActive={module.id === activeModule.id}
              onClick={() => setActiveId(module.id)}
            />
          ))}
        </div>

        <div
          id="landing-module-panel"
          role="tabpanel"
          className="overflow-hidden rounded-[2rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl"
        >
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative p-6 sm:p-8 lg:p-10">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[color-mix(in_oklch,var(--color-brand-500)_9%,transparent)] blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-brand-600)] text-white shadow-lg shadow-[var(--color-brand-500)]/20">
                    <AccentIcon size={26} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-bg)] px-3 py-1.5 text-xs font-medium text-[var(--success)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    آماده استفاده
                  </span>
                </div>

                <p className="mt-7 text-xs font-semibold text-[var(--color-brand-600)]">
                  ماژول {activeModule.title}
                </p>
                <h3 className="mt-2 text-3xl font-black text-[var(--text-primary)]">
                  {activeModule.title}
                </h3>
                <p className="mt-4 max-w-xl text-sm leading-8 text-[var(--text-secondary)]">
                  {activeModule.description}
                </p>

                <div className="mt-7 grid grid-cols-2 gap-3">
                  {activeModule.stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4"
                    >
                      <p className="text-xs text-[var(--text-tertiary)]">{stat.label}</p>
                      <p className="mt-2 text-lg font-bold leading-7 text-[var(--text-primary)] sm:text-xl">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 sm:p-7 lg:border-r lg:border-t-0 lg:p-8">
              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border-primary)] pb-4">
                  <div>
                    <p className="text-xs text-[var(--text-tertiary)]">امکانات این ماژول</p>
                    <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                      ابزارهای آماده برای جریان کاری شما
                    </p>
                  </div>
                  <FileText size={18} className="text-[var(--color-brand-500)]" />
                </div>

                {activeModule.capabilities.length > 0 ? (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {activeModule.capabilities.map((capability, index) => (
                      <div
                        key={`${capability}-${index}`}
                        className="group flex min-h-12 items-center gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3.5 py-3 transition-colors hover:border-[var(--color-brand-500)]/30"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[11px] font-bold tabular-nums text-[var(--color-brand-600)]">
                          {toPersianDigits(index + 1)}
                        </span>
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {capability}
                        </span>
                        <CheckCircle2
                          size={14}
                          className="ms-auto shrink-0 text-[var(--color-brand-500)]"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-[var(--bg-secondary)] px-4 py-5 text-sm leading-7 text-[var(--text-secondary)]">
                    جزئیات امکانات این ماژول در کاتالوگ عمومی درج نشده است.
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-[var(--color-brand-500)]/25 bg-[color-mix(in_oklch,var(--color-brand-500)_6%,var(--bg-elevated))] p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
                  <Blocks size={19} />
                </span>
                <p className="text-xs leading-6 text-[var(--text-secondary)]">
                  این ماژول در کنار سایر بخش‌های ریکار، اطلاعات را بدون ورود دوباره داده‌ها در دسترس نگه می‌دارد.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ModuleTab({
  module,
  isActive,
  onClick,
}: {
  module: ModuleShowcaseItem;
  isActive: boolean;
  onClick: () => void;
}) {
  const Icon = module.icon;

  return (
    <button
      type="button"
      role="tab"
      aria-pressed={isActive}
      aria-selected={isActive}
      aria-controls="landing-module-panel"
      onClick={onClick}
      className={cn(
        'group flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-start transition-all',
        isActive
          ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-600)] text-white shadow-md shadow-[var(--color-brand-500)]/15'
          : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-primary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
      )}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
          isActive
            ? 'bg-white/15 text-white'
            : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
        )}
      >
        <Icon size={16} />
      </span>
      <span className="whitespace-nowrap text-sm font-semibold">
        {module.title}
      </span>
    </button>
  );
}
