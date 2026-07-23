import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  FileText,
  LockKeyhole,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { LandingFAQ } from '@/components/marketing/LandingFAQ';
import { LandingModuleShowcase } from '@/components/marketing/LandingModuleShowcase';
import { LandingSectionHeading } from '@/components/marketing/LandingSectionHeading';
import { Button } from '@/components/ui';
import { LANDING_FEATURES, LANDING_PAGE_COPY, LANDING_PRICING_PLANS } from '@/constants/app';
import {
  fetchPublicCatalog,
  type PublicCatalogModule,
  type PublicCatalogPlan,
} from '@/features/marketing/publicCatalog';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';

const TRUST_ITEMS = [
  { label: 'چندشرکتی', icon: Building2 },
  { label: 'تقویم شمسی', icon: CalendarDays },
  { label: 'گزارش‌های مالی', icon: BarChart3 },
  { label: 'امنیت دسترسی', icon: LockKeyhole },
] as const;

const HERO_METRICS = [
  { label: 'فروش ماه', value: '۱۲۸ م', change: '+۱۸٪', icon: TrendingUp },
  { label: 'مانده حساب‌ها', value: '۸۴ م', change: 'به‌روز', icon: CircleDollarSign },
  { label: 'اسناد امروز', value: '۲۶', change: 'آماده ثبت', icon: FileText },
  { label: 'وضعیت شرکت', value: 'فعال', change: 'دوره مالی ۱۴۰۳', icon: ShieldCheck },
] as const;

const HERO_ACTIVITY = [
  'فاکتور فروش شماره ۱۰۲۴ آماده بررسی است',
  'موجودی کالای پرفروش به نقطه سفارش رسید',
  'سند حسابداری امروز بدون مغایرت ثبت شد',
] as const;

const MODULE_LABELS: Record<string, string> = {
  ACC: 'حسابداری',
  INV: 'انبارداری',
  SAL: 'فروش',
  PURCHASES: 'خرید',
  TREASURY: 'خزانه‌داری',
  FA: 'دارایی ثابت',
  PAY: 'حقوق و دستمزد',
  PRD: 'تولید',
  VISITOR_PORTAL: 'ویزیتور موبایل',
  STOREFRONT: 'فروشگاه آنلاین',
};

export default async function LandingPage() {
  const catalog = await fetchPublicCatalog();

  return (
    <>
      <HeroSection />
      <TrustStrip />
      <FeaturesSection />
      <LandingModuleShowcase modules={catalog.modules} />
      <PricingSection plans={catalog.plans} modules={catalog.modules} />
      <LandingFAQ />
      <FinalCTA />
    </>
  );
}

/** قیمت ریال → رشته عدد فارسی به تومان (بدون پسوند). صفر یعنی رایگان. */
function rialToTomanDigits(priceIrr: number): string {
  return toPersianDigits(new Intl.NumberFormat('fa-IR').format(Math.floor(priceIrr / 10)));
}

/** دوره پلن → متن نمایش کنار قیمت. */
function planPeriodLabel(durationDays: number): string {
  if (durationDays === 30 || durationDays === 31) return 'ماهانه';
  if (durationDays === 365 || durationDays === 366) return 'سالانه';
  return `${toPersianDigits(durationDays)} روزه`;
}

type LandingPricingPlan = {
  name: string;
  price: string;
  period: string;
  description: string;
  features: readonly string[];
  highlighted: boolean;
};

/** پلن‌های واقعی کاتالوگ → شکل کارت قیمت‌گذاری لندینگ. */
function mapCatalogPlans(
  plans: PublicCatalogPlan[],
  modules: PublicCatalogModule[]
): LandingPricingPlan[] {
  const moduleNameByCode = new Map(modules.map((m) => [m.code, m.name]));
  const sorted = plans
    .filter((plan) => plan.is_active)
    .sort((a, b) => a.display_order - b.display_order);
  // مانند طرح ثابت، پلن قبل از آخر به‌عنوان «پیشنهادی» برجسته می‌شود.
  const highlightIndex = sorted.length >= 3 ? sorted.length - 2 : -1;

  return sorted.map((plan, index) => {
    const isFree = plan.price_irr <= 0;
    const features: string[] = [];
    if (plan.max_users === -1) {
      features.push('کاربر نامحدود');
    } else if (plan.max_users > 0) {
      features.push(`تا ${toPersianDigits(plan.max_users)} کاربر`);
    }

    const moduleLabels = plan.modules
      .map((code) => moduleNameByCode.get(code) ?? MODULE_LABELS[code] ?? code)
      .filter((label, labelIndex, labels) => labels.indexOf(label) === labelIndex);

    features.push(...moduleLabels.slice(0, 4));
    if (moduleLabels.length > 4) {
      features.push(`+ ${toPersianDigits(moduleLabels.length - 4)} ماژول دیگر`);
    }

    return {
      name: plan.name,
      price: isFree ? 'رایگان' : rialToTomanDigits(plan.price_irr),
      period: isFree ? '' : planPeriodLabel(plan.duration_days),
      description: plan.description,
      features,
      highlighted: index === highlightIndex,
    };
  });
}

function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden border-b border-[var(--border-primary)]">
      <HeroBackground />
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 sm:py-18 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div className="relative z-10 text-center lg:text-start">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-brand-500)]/20 bg-[color-mix(in_oklch,var(--color-brand-500)_8%,var(--bg-elevated))] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-sm">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-brand-500)] opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-brand-500)]" />
              </span>
              <span>{LANDING_PAGE_COPY.badge}</span>
            </div>

            <div className="mt-7 space-y-5">
              <h1 className="text-[2.65rem] font-black leading-[1.18] tracking-[-0.035em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.6rem]">
                <span className="block">{LANDING_PAGE_COPY.headingTop}</span>
                <span className="mt-1 block bg-gradient-to-l from-[var(--color-brand-600)] via-[var(--color-brand-500)] to-[var(--accent)] bg-clip-text text-transparent">
                  {LANDING_PAGE_COPY.headingAccent}
                </span>
              </h1>

              <p className="mx-auto max-w-xl text-base leading-8 text-[var(--text-secondary)] sm:text-lg lg:mx-0">
                {LANDING_PAGE_COPY.description}
              </p>
            </div>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
              <Link href="/register" className="sm:min-w-40">
                <Button
                  size="lg"
                  className="w-full shadow-lg shadow-[var(--color-brand-500)]/20"
                  iconEnd={<ArrowLeft size={17} />}
                >
                  {LANDING_PAGE_COPY.primaryAction}
                </Button>
              </Link>
              <Link href="#features" className="sm:min-w-40">
                <Button variant="outline" size="lg" className="w-full bg-[var(--bg-elevated)]/70">
                  {LANDING_PAGE_COPY.secondaryAction}
                </Button>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--text-tertiary)] lg:justify-start">
              {[LANDING_PAGE_COPY.trialNote, 'راه‌اندازی سریع برای تیم‌های مالی'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-[var(--success)]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <HeroPreviewCard />
        </div>
      </div>
    </section>
  );
}

function HeroBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_22%,color-mix(in_oklch,var(--color-brand-500)_16%,transparent),transparent_31%),radial-gradient(circle_at_12%_78%,color-mix(in_oklch,var(--accent)_12%,transparent),transparent_28%)]" />
      <div className="absolute -right-32 top-8 h-80 w-80 rounded-full border border-[var(--color-brand-500)]/10" />
      <div className="absolute -right-20 top-20 h-56 w-56 rounded-full border border-[var(--color-brand-500)]/10" />
      <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(var(--border-primary)_1px,transparent_1px),linear-gradient(90deg,var(--border-primary)_1px,transparent_1px)] [background-size:52px_52px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[var(--bg-primary)] to-transparent" />
    </div>
  );
}

function HeroPreviewCard() {
  return (
    <div className="relative mx-auto w-full max-w-2xl lg:mx-0">
      <div
        className="absolute -inset-6 rounded-[2.5rem] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,transparent)] blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -left-5 -top-5 hidden h-28 w-28 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)]/60 shadow-lg backdrop-blur md:block"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-6 -right-6 hidden h-36 w-36 rounded-full border border-[var(--color-brand-500)]/15 bg-[color-mix(in_oklch,var(--color-brand-500)_6%,var(--bg-elevated))] md:block"
        aria-hidden="true"
      />

      <div className="relative rounded-[1.75rem] border border-[var(--border-primary)] bg-[var(--bg-primary)]/80 p-2 shadow-[0_30px_80px_-32px_color-mix(in_oklch,var(--color-brand-700)_45%,transparent)] backdrop-blur">
        <div className="overflow-hidden rounded-[1.35rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)]">
          <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-brand-600)] text-white shadow-sm">
                <BarChart3 size={18} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">پیشخوان مالی ریکار</h2>
                <p className="mt-0.5 text-[11px] text-[var(--text-tertiary)]">تصویر یکپارچه از کسب‌وکار</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-full bg-[var(--success-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--success)] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                به‌روز
              </span>
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-secondary)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--warning)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" />
              </div>
            </div>
          </div>

          <div className="space-y-3 p-3 sm:p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {HERO_METRICS.map((metric) => (
                <PreviewMetricCard key={metric.label} {...metric} />
              ))}
            </div>

            <div className="grid gap-3 md:grid-cols-[1.25fr_0.75fr]">
              <div className="relative overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-tertiary)]">روند درآمد</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <p className="text-xl font-bold text-[var(--text-primary)]">۶ ماه اخیر</p>
                      <span className="text-xs font-medium text-[var(--success)]">روند پایدار</span>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
                    <TrendingUp size={16} />
                  </span>
                </div>

                <div className="relative mt-5 h-32" aria-hidden="true">
                  <div className="absolute inset-0 flex flex-col justify-between">
                    {[0, 1, 2, 3].map((line) => (
                      <span key={line} className="border-t border-dashed border-[var(--border-primary)]" />
                    ))}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 flex h-full items-end gap-2.5 px-1">
                    {[38, 54, 46, 72, 62, 88, 78].map((height, index) => (
                      <span
                        key={height + index}
                        className="relative flex-1 rounded-t-lg bg-gradient-to-t from-[var(--color-brand-600)] to-[var(--color-brand-400)] opacity-90"
                        style={{ height: `${height}%` }}
                      >
                        {index === 5 && (
                          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[var(--color-brand-600)] ring-4 ring-[var(--color-brand-500)]/15" />
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-tertiary)]">فعالیت‌های امروز</p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">همه چیز زیر نظر شماست</p>
                  </div>
                  <ClipboardCheck size={17} className="text-[var(--color-brand-500)]" />
                </div>
                <div className="mt-3 divide-y divide-[var(--border-primary)]">
                  {HERO_ACTIVITY.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2 py-2.5 text-[11px] leading-5 text-[var(--text-secondary)] first:pt-0 last:pb-0"
                    >
                      <CheckCircle2
                        size={14}
                        className="mt-0.5 shrink-0 text-[var(--color-brand-500)]"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewMetricCard({
  label,
  value,
  change,
  icon: Icon,
}: {
  label: string;
  value: string;
  change: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 transition-colors hover:border-[var(--color-brand-500)]/40">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
          <Icon size={14} />
        </span>
        <span className="truncate text-[11px] text-[var(--text-tertiary)]">{label}</span>
      </div>
      <p className="mt-2.5 text-lg font-bold text-[var(--text-primary)]">{value}</p>
      <p className="mt-0.5 truncate text-[10px] text-[var(--text-secondary)]">{change}</p>
    </div>
  );
}

function TrustStrip() {
  return (
    <section className="relative z-10 -mt-px bg-[var(--bg-primary)]">
      <div className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6">
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-sm md:grid-cols-4 md:divide-x md:divide-x-reverse md:divide-[var(--border-primary)]">
          {TRUST_ITEMS.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="group flex items-center justify-center gap-2.5 border-b border-[var(--border-primary)] px-3 py-4 text-sm font-medium text-[var(--text-secondary)] transition-colors odd:border-l md:border-0 md:odd:border-l-0 md:hover:bg-[var(--interactive-hover)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color-mix(in_oklch,var(--color-brand-500)_8%,var(--bg-secondary))] text-[var(--color-brand-500)] transition-transform group-hover:scale-105">
                <Icon size={16} />
              </span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="relative overflow-hidden py-24 md:py-32">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.13] [background-image:radial-gradient(var(--color-brand-500)_0.7px,transparent_0.7px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
        <LandingSectionHeading
          eyebrow="قابلیت‌های کلیدی"
          title={LANDING_PAGE_COPY.featuresTitle}
          description={LANDING_PAGE_COPY.featuresDescription}
          className="mb-14 md:mb-16"
        />

        <div className="grid gap-4 md:grid-cols-6">
          {LANDING_FEATURES.map((feature, index) => (
            <FeatureCard key={feature.title} {...feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({
  title,
  description,
  icon: Icon,
  index,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  index: number;
}) {
  const isWide = index < 2;

  return (
    <article
      className={cn(
        'group relative min-h-56 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-brand-500)]/35 hover:shadow-xl',
        isWide ? 'md:col-span-3 md:p-8' : 'md:col-span-2'
      )}
    >
      <div
        className="absolute -left-12 -top-12 h-36 w-36 rounded-full bg-[color-mix(in_oklch,var(--color-brand-500)_9%,transparent)] blur-2xl transition-transform duration-500 group-hover:scale-125"
        aria-hidden="true"
      />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--color-brand-600)] shadow-sm transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
            <Icon size={22} />
          </div>
          <span className="text-xs font-medium tabular-nums text-[var(--text-quaternary)]">
            ۰{toPersianDigits(index + 1)}
          </span>
        </div>
        <div className="mt-auto pt-8">
          <h3 className={cn('font-bold text-[var(--text-primary)]', isWide ? 'text-xl' : 'text-lg')}>
            {title}
          </h3>
          <p className="mt-3 max-w-lg text-sm leading-7 text-[var(--text-secondary)]">
            {description}
          </p>
        </div>
      </div>
    </article>
  );
}

function PricingSection({
  plans,
  modules,
}: {
  plans: PublicCatalogPlan[];
  modules: PublicCatalogModule[];
}) {
  const mapped = mapCatalogPlans(plans, modules);
  // در صورت خالی بودن کاتالوگ (بک‌اند خاموش یا بدون پلن) به محتوای ثابت برگرد.
  const displayPlans: readonly LandingPricingPlan[] =
    mapped.length > 0 ? mapped : LANDING_PRICING_PLANS;

  return (
    <section
      id="pricing"
      className="relative overflow-hidden border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-24 md:py-32"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,color-mix(in_oklch,var(--accent)_12%,transparent),transparent_28%),radial-gradient(circle_at_82%_78%,color-mix(in_oklch,var(--color-brand-500)_10%,transparent),transparent_26%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6">
        <LandingSectionHeading
          eyebrow="پلن‌ها"
          title={LANDING_PAGE_COPY.pricingTitle}
          description={LANDING_PAGE_COPY.pricingDescription}
          className="mb-14 md:mb-16"
        />

        <div className="flex flex-wrap justify-center gap-5">
          {displayPlans.map((plan) => (
            <div
              key={plan.name}
              className="w-full md:w-[calc(50%-0.625rem)] xl:w-[calc(33.333%-0.875rem)]"
            >
              <PricingCard {...plan} />
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-[var(--text-tertiary)]">
          {LANDING_PAGE_COPY.pricingNote}
        </p>
      </div>
    </section>
  );
}

function PricingCard({
  name,
  price,
  period,
  description,
  features,
  highlighted = false,
}: {
  name: string;
  price: string;
  period: string;
  description: string;
  features: readonly string[];
  highlighted?: boolean;
}) {
  return (
    <article
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl md:p-7',
        highlighted
          ? 'border-[var(--color-brand-500)] bg-[linear-gradient(145deg,color-mix(in_oklch,var(--color-brand-500)_7%,var(--bg-elevated)),var(--bg-elevated)_45%)] ring-4 ring-[color-mix(in_oklch,var(--color-brand-500)_9%,transparent)]'
          : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]'
      )}
    >
      {highlighted && (
        <div className="absolute left-0 top-0 rounded-br-2xl bg-[var(--color-brand-600)] px-4 py-2 text-xs font-semibold text-white">
          انتخاب پیشنهادی
        </div>
      )}

      <div className={cn('min-h-32', highlighted && 'pe-2 pt-2')}>
        <h3 className="text-xl font-bold text-[var(--text-primary)]">{name}</h3>
        <p className="mt-3 line-clamp-3 text-sm leading-7 text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      <div className="flex min-h-24 items-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-4">
        {price === 'رایگان' ? (
          <div>
            <p className="text-xs text-[var(--text-tertiary)]">هزینه استفاده</p>
            <span className="mt-1 block text-3xl font-black text-[var(--text-primary)]">{price}</span>
          </div>
        ) : (
          <div>
            <p className="mb-1 text-xs text-[var(--text-tertiary)]">هزینه اشتراک</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
              <span className="text-3xl font-black tabular-nums text-[var(--text-primary)]">
                {price}
              </span>
              <span className="text-sm font-medium text-[var(--text-secondary)]">تومان</span>
              {period && (
                <span className="text-xs text-[var(--text-tertiary)]">/ {period}</span>
              )}
            </div>
          </div>
        )}
      </div>

      <ul className="flex-1 space-y-3 py-6">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--color-brand-500)_10%,var(--bg-secondary))] text-[var(--color-brand-500)]">
              <CheckCircle2 size={13} />
            </span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link href="/register">
        <Button variant={highlighted ? 'primary' : 'outline'} fullWidth iconEnd={<ArrowLeft size={15} />}>
          {LANDING_PAGE_COPY.primaryAction}
        </Button>
      </Link>
    </article>
  );
}

function FinalCTA() {
  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-[var(--color-brand-700)] px-6 py-12 text-white shadow-[0_28px_80px_-36px_var(--color-brand-800)] sm:px-10 md:py-16 lg:px-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.18),transparent_28%),radial-gradient(circle_at_12%_85%,color-mix(in_oklch,var(--accent)_32%,transparent),transparent_32%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="text-center lg:text-start">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white/85">
                <ClipboardCheck size={14} />
                آماده برای شروع حسابداری منظم
              </span>
              <h2 className="mt-5 text-3xl font-black leading-tight tracking-tight md:text-5xl">
                {LANDING_PAGE_COPY.ctaTitle}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-8 text-white/75 md:text-base">
                {LANDING_PAGE_COPY.ctaDescription}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:p-6">
              <div className="flex flex-col gap-3">
                <Link href="/register">
                  <Button
                    size="lg"
                    fullWidth
                    className="!rounded-xl !bg-white !text-[var(--color-brand-700)] shadow-lg hover:!bg-white/90"
                    iconEnd={<ArrowLeft size={16} />}
                  >
                    {LANDING_PAGE_COPY.ctaAction}
                  </Button>
                </Link>
                <Link href="/login">
                  <Button
                    variant="outline"
                    size="lg"
                    fullWidth
                    className="!rounded-xl border-white/20 bg-transparent text-white hover:bg-white/10"
                  >
                    ورود به حساب
                  </Button>
                </Link>
              </div>
              <p className="mt-4 text-center text-xs leading-6 text-white/65">
                بدون نصب، بدون کارت بانکی، قابل استفاده برای چند شرکت.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
