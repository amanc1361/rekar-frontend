import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  LockKeyhole,
  Package,
  Receipt,
  WalletCards,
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
  type PublicCatalogPlan, type PublicModulePrice, type PublicPeriod } from '@/features/marketing/publicCatalog';
import { PricingCalculator } from '@/features/marketing/components/PricingCalculator';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';

const TRUST_ITEMS = [
  { label: 'چندشرکتی', icon: Building2 },
  { label: 'ثبت قابل پیگیری', icon: ClipboardCheck },
  { label: 'گزارش‌های مالی', icon: BarChart3 },
  { label: 'امنیت دسترسی', icon: LockKeyhole },
] as const;

const HERO_MODULES = [
  { title: 'حسابداری', description: 'اسناد، دفاتر و گزارش‌ها', icon: BookOpen },
  { title: 'فروش', description: 'فاکتور، مشتری و دریافت', icon: Receipt },
  { title: 'انبار', description: 'کالا، موجودی و کاردکس', icon: Package },
  { title: 'خزانه‌داری', description: 'بانک، صندوق و چک', icon: WalletCards },
] as const;

const HERO_WORKFLOW = [
  'ثبت عملیات',
  'کنترل و تایید',
  'اثر مالی و گزارش',
] as const;

const HERO_CONTROLS = [
  'دسترسی نقش‌محور اعضای تیم',
  'گردش کار یکپارچه بین ماژول‌ها',
  'ثبت رویدادهای قابل پیگیری',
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
      <PricingSection
        plans={catalog.plans}
        modules={catalog.modules}
        pricing={catalog.pricing}
        periods={catalog.periods}
      />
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
  originalPrice?: string;
  discountPercent?: number;
  period: string;
  description: string;
  features: readonly string[];
  additionalFeatureCount?: number;
  highlighted: boolean;
};

/** پلن‌های واقعی کاتالوگ → شکل کارت قیمت‌گذاری لندینگ. */
function mapCatalogPlans(
  plans: PublicCatalogPlan[],
  modules: PublicCatalogModule[]
): LandingPricingPlan[] {
  const moduleNameByCode = new Map(modules.map((m) => [m.code, m.name]));
  const featureNameByCode = new Map<string, string>();

  modules.forEach((module) => {
    module.features.forEach((feature) => {
      featureNameByCode.set(feature.feature_code, feature.name);
      featureNameByCode.set(
        `${feature.module_code}.${feature.feature_code}`,
        feature.name
      );
      featureNameByCode.set(feature.id, feature.name);
    });
  });

  const sorted = plans
    .filter((plan) => plan.is_active)
    .sort((a, b) => a.display_order - b.display_order);

  return sorted.map((plan) => {
    const usesReducedFinalPrice =
      plan.price_irr > 0 &&
      plan.final_price >= 0 &&
      plan.final_price < plan.price_irr;
    const payablePriceIrr = usesReducedFinalPrice
      ? plan.final_price
      : plan.price_irr;
    const isFree = payablePriceIrr <= 0;
    const details: string[] = [];

    if (plan.max_users <= 0) {
      details.push('کاربر نامحدود');
    } else if (plan.max_users > 0) {
      details.push(`تا ${toPersianDigits(plan.max_users)} کاربر`);
    }

    const moduleLabels = plan.modules
      .map((code) => moduleNameByCode.get(code) ?? MODULE_LABELS[code])
      .filter((label): label is string => Boolean(label));
    const featureLabels = plan.features
      .map((code) => featureNameByCode.get(code))
      .filter((label): label is string => Boolean(label));
    const uniqueDetails = [...details, ...moduleLabels, ...featureLabels].filter(
      (detail, index, allDetails) =>
        detail.trim().length > 0 && allDetails.indexOf(detail) === index
    );
    // پنج ردیف، تناسب عمودی کارت‌های مرجع را حفظ می‌کند؛ باقی موارد فقط شمارش می‌شوند.
    const visibleDetails = uniqueDetails.slice(0, 5);

    return {
      name: plan.name,
      price: isFree ? 'رایگان' : rialToTomanDigits(payablePriceIrr),
      originalPrice: usesReducedFinalPrice
        ? rialToTomanDigits(plan.price_irr)
        : undefined,
      discountPercent:
        usesReducedFinalPrice && plan.discount_percent > 0
          ? plan.discount_percent
          : undefined,
      period: isFree ? '' : planPeriodLabel(plan.duration_days),
      description: plan.description,
      features: visibleDetails,
      additionalFeatureCount: Math.max(
        0,
        uniqueDetails.length - visibleDetails.length
      ),
      // کاتالوگ عمومی فیلد «پیشنهادی» ندارد؛ از ساختن این ادعا خودداری می‌کنیم.
      highlighted: false,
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
              <span className="hidden items-center gap-1.5 rounded-full bg-[color-mix(in_oklch,var(--color-brand-500)_8%,var(--bg-secondary))] px-2.5 py-1 text-[11px] font-medium text-[var(--color-brand-600)] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                محیط یکپارچه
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
              {HERO_MODULES.map((module) => (
                <PreviewModuleCard key={module.title} {...module} />
              ))}
            </div>

            <div className="grid gap-3 md:grid-cols-[1.25fr_0.75fr]">
              <div className="relative overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-tertiary)]">جریان کاری هماهنگ</p>
                    <p className="mt-1.5 text-base font-bold text-[var(--text-primary)]">
                      از عملیات روزانه تا گزارش مالی
                    </p>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
                    <BarChart3 size={16} />
                  </span>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                  {HERO_WORKFLOW.map((item, index) => (
                    <div
                      key={item}
                      className="relative flex items-center gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklch,var(--color-brand-500)_10%,var(--bg-secondary))] text-xs font-bold text-[var(--color-brand-600)]">
                        {toPersianDigits(index + 1)}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--text-primary)]">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-[var(--color-brand-500)]/25 bg-[color-mix(in_oklch,var(--color-brand-500)_5%,var(--bg-elevated))] px-3 py-2.5 text-[11px] leading-5 text-[var(--text-secondary)]">
                  <CheckCircle2 size={14} className="shrink-0 text-[var(--color-brand-500)]" />
                  اطلاعات میان بخش‌های مرتبط در یک محیط در دسترس می‌ماند.
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-tertiary)]">کنترل و پیگیری</p>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      پایه‌های کار مطمئن
                    </p>
                  </div>
                  <ClipboardCheck size={17} className="text-[var(--color-brand-500)]" />
                </div>
                <div className="mt-3 divide-y divide-[var(--border-primary)]">
                  {HERO_CONTROLS.map((item) => (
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

function PreviewModuleCard({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 transition-colors hover:border-[var(--color-brand-500)]/40">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
          <Icon size={14} />
        </span>
        <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">{title}</span>
      </div>
      <p className="mt-2.5 text-[10px] leading-5 text-[var(--text-secondary)]">
        {description}
      </p>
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
  pricing,
  periods,
}: {
  plans: PublicCatalogPlan[];
  modules: PublicCatalogModule[];
  pricing: PublicModulePrice[];
  periods: PublicPeriod[];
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

        {/* قیمت ماژولی: کاربر تیک می‌زند و قیمت واقعی را می‌بیند.
            اگر کاتالوگ قیمت نیامده باشد، به کارت‌های ثابت برمی‌گردیم. */}
        {pricing.length > 0 ? (
          <PricingCalculator modules={pricing} periods={periods} />
        ) : (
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
        )}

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
  originalPrice,
  discountPercent,
  period,
  description,
  features,
  additionalFeatureCount = 0,
  highlighted = false,
}: {
  name: string;
  price: string;
  originalPrice?: string;
  discountPercent?: number;
  period: string;
  description: string;
  features: readonly string[];
  additionalFeatureCount?: number;
  highlighted?: boolean;
}) {
  const isFree = price === 'رایگان';

  return (
    <article
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl md:p-7',
        highlighted
          ? 'rounded-[1.75rem] border-2 border-[var(--color-brand-500)]/25 bg-[linear-gradient(155deg,color-mix(in_oklch,var(--color-brand-500)_7%,var(--bg-elevated)),var(--bg-elevated)_52%)] shadow-[0_18px_50px_-32px_var(--color-brand-700)] ring-4 ring-[color-mix(in_oklch,var(--color-brand-500)_10%,transparent)]'
          : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]'
      )}
    >
      {highlighted && (
        <div className="absolute -left-0.5 -top-0.5 rounded-br-[1.35rem] bg-[var(--color-brand-600)] px-5 py-2.5 text-xs font-bold text-white shadow-sm">
          انتخاب پیشنهادی
        </div>
      )}

      <div className={cn('min-h-32', highlighted && 'pe-2 pt-3')}>
        <h3 className="text-xl font-bold text-[var(--text-primary)]">{name}</h3>
        <p className="mt-3 line-clamp-3 text-sm leading-7 text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      <div
        className={cn(
          'flex min-h-24 items-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-4',
          highlighted &&
            'rounded-2xl bg-[color-mix(in_oklch,var(--color-brand-500)_3%,var(--bg-secondary))] px-5'
        )}
      >
        {isFree ? (
          <div>
            <p className="text-xs text-[var(--text-tertiary)]">
              {originalPrice ? 'قیمت نهایی' : 'هزینه استفاده'}
            </p>
            <span className="mt-1 block text-3xl font-black text-[var(--text-primary)]">
              {price}
            </span>
            {originalPrice && (
              <div className="mt-1.5 flex items-center gap-2 text-xs">
                <span className="tabular-nums text-[var(--text-tertiary)] line-through">
                  {originalPrice} تومان
                </span>
                {discountPercent !== undefined && (
                  <span className="font-semibold text-[var(--danger)]">
                    {toPersianDigits(discountPercent)}٪ تخفیف
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs text-[var(--text-tertiary)]">
                {originalPrice ? 'قیمت نهایی' : 'هزینه اشتراک'}
              </p>
              {discountPercent !== undefined && (
                <span className="text-[11px] font-semibold text-[var(--danger)]">
                  {toPersianDigits(discountPercent)}٪ تخفیف
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
              <span className="text-3xl font-black tabular-nums text-[var(--text-primary)]">
                {price}
              </span>
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                تومان
              </span>
              {period && (
                <span className="text-xs text-[var(--text-tertiary)]">/ {period}</span>
              )}
            </div>
            {originalPrice && (
              <p className="mt-1 text-xs tabular-nums text-[var(--text-tertiary)] line-through">
                {originalPrice} تومان
              </p>
            )}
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
        {additionalFeatureCount > 0 && (
          <li className="ps-7 text-xs font-medium text-[var(--text-tertiary)]">
            + {toPersianDigits(additionalFeatureCount)} جزئیات دیگر در این پلن
          </li>
        )}
      </ul>

      <Link href="/register">
        <Button
          variant={highlighted ? 'primary' : 'outline'}
          size={highlighted ? 'lg' : 'md'}
          fullWidth
          className={highlighted ? 'rounded-xl shadow-md' : undefined}
          iconEnd={<ArrowLeft size={15} />}
        >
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
