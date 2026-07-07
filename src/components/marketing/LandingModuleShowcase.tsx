'use client';

import { useState } from 'react';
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
    const capabilities =
      m.features.length > 0 ? m.features.map((f) => f.name) : [m.name];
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
      { label: 'گزارش آماده', value: '۸' },
      { label: 'کنترل مغایرت', value: 'فعال' },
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
      { label: 'انبار فعال', value: '۳' },
      { label: 'هشدار موجودی', value: '۱۲' },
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
      { label: 'فاکتور امروز', value: '۲۶' },
      { label: 'دریافت پیگیری', value: '۹' },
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
      { label: 'فاکتور آماده', value: '۱۴' },
      { label: 'پرداخت پیگیری', value: '۶' },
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
      { label: 'صندوق فعال', value: '۲' },
      { label: 'چک در جریان', value: '۱۱' },
    ],
  },
] as const satisfies readonly ModuleShowcaseItem[];

export function LandingModuleShowcase({ modules }: { modules?: PublicCatalogModule[] }) {
  // در صورت خالی بودن کاتالوگ (بک‌اند خاموش) به ماژول‌های ثابت برگرد.
  const items: readonly ModuleShowcaseItem[] =
    modules && modules.length > 0 ? mapCatalogModules(modules) : MODULES;

  const [activeId, setActiveId] = useState<string>(items[0].id);
  const activeModule = items.find((module) => module.id === activeId) ?? items[0];
  const AccentIcon = activeModule.accentIcon;

  return (
    <section className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div className="space-y-4 text-center lg:text-start">
            <p className="text-xs font-semibold text-[var(--color-brand-600)]">ماژول‌ها</p>
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
              پنج بخش اصلی کسب‌وکار، در یک محیط یکپارچه
            </h2>
            <p className="text-sm md:text-base leading-8 text-[var(--text-secondary)]">
              ریکار برای تیم‌های مالی طراحی شده تا حسابداری، انبار، فروش، خرید و خزانه‌داری با هم هماهنگ بمانند.
            </p>

            <div className="grid gap-3 pt-4">
              {items.map((module) => (
                <ModuleTab
                  key={module.id}
                  module={module}
                  isActive={module.id === activeModule.id}
                  onClick={() => setActiveId(module.id)}
                />
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 shadow-lg">
            <div className="flex flex-col gap-4 border-b border-[var(--border-primary)] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-tertiary))] text-[var(--color-brand-600)]">
                  <AccentIcon size={24} />
                </div>
                <div>
                  <p className="text-xs text-[var(--text-tertiary)]">پیش‌نمایش ماژول</p>
                  <h3 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {activeModule.title}
                  </h3>
                </div>
              </div>
              <span className="w-fit rounded-full bg-[var(--success-bg)] px-3 py-1 text-xs font-medium text-[var(--success)]">
                آماده استفاده
              </span>
            </div>

            <p className="mt-5 text-sm leading-7 text-[var(--text-secondary)]">
              {activeModule.description}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {activeModule.capabilities.map((capability) => (
                <div
                  key={capability}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-3 text-sm font-medium text-[var(--text-primary)]"
                >
                  <CheckCircle2 size={16} className="text-[var(--color-brand-500)]" />
                  <span>{capability}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {activeModule.stats.map((stat) => (
                <div key={stat.label} className="rounded-xl bg-[var(--bg-secondary)] p-4">
                  <p className="text-xs text-[var(--text-tertiary)]">{stat.label}</p>
                  <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-[var(--text-primary)]">جریان کاری</span>
                <FileText size={17} className="text-[var(--text-tertiary)]" />
              </div>
              <div className="space-y-2">
                {activeModule.capabilities.slice(0, 3).map((capability, index) => (
                  <div key={capability} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs font-bold text-[var(--color-brand-600)]">
                      {index + 1}
                    </span>
                    <span className="h-2 flex-1 rounded-full bg-[color-mix(in_oklch,var(--color-brand-500)_18%,var(--bg-tertiary))]" />
                    <span className="min-w-20 text-xs text-[var(--text-secondary)]">{capability}</span>
                  </div>
                ))}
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
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        'group flex w-full items-center gap-3 rounded-xl border p-4 text-start transition-all',
        isActive
          ? 'border-[var(--color-brand-500)] bg-[var(--bg-elevated)] shadow-sm'
          : 'border-[var(--border-primary)] bg-[var(--bg-primary)] hover:-translate-y-0.5 hover:border-[var(--border-secondary)] hover:bg-[var(--bg-elevated)]'
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors',
          isActive
            ? 'bg-[var(--color-brand-500)] text-white'
            : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
        )}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-[var(--text-primary)]">{module.title}</span>
        <span className="mt-1 block text-xs leading-5 text-[var(--text-secondary)]">
          {module.capabilities.join('، ')}
        </span>
      </span>
    </button>
  );
}
