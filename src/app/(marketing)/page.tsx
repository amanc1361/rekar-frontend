import Link from 'next/link';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  LockKeyhole,
} from 'lucide-react';
import { LandingFAQ } from '@/components/marketing/LandingFAQ';
import { LandingModuleShowcase } from '@/components/marketing/LandingModuleShowcase';
import { LandingProductPreview } from '@/components/marketing/LandingProductPreview';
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
    <section className="overflow-hidden border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      <div className="mx-auto max-w-[1240px] px-4 pb-10 pt-14 sm:px-6 sm:pt-18 lg:pb-12 lg:pt-20">
        <div className="grid min-w-0 grid-cols-1 gap-7 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="relative pe-5 sm:pe-7 lg:col-span-8">
            <span className="absolute inset-y-1 right-0 w-1 bg-[var(--color-brand-600)]" aria-hidden="true" />
            <h1 className="max-w-[51rem] text-balance text-[2.3rem] font-bold leading-[1.32] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[2.8rem] lg:text-[3.25rem]">
              هر عملیات، یک‌بار ثبت می‌شود و تا گزارش مالی قابل پیگیری می‌ماند.
            </h1>
          </div>

          <div className="lg:col-span-4 lg:pb-1">
            <p className="max-w-xl text-base leading-8 text-[var(--text-secondary)]">
              ریکار فروش، انبار، حسابداری و خزانه‌داری را در یک محیط ابری به هم متصل می‌کند؛ تا تیم شما به‌جای تکرار اطلاعات، ادامه‌ی همان جریان را ببیند.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
              <Link href="/register" className="sm:min-w-44">
                <Button size="lg" className="w-full" iconEnd={<ArrowLeft size={17} />}>
                  {LANDING_PAGE_COPY.primaryAction}
                </Button>
              </Link>
              <Link
                href="#modules"
                className="inline-flex min-h-11 items-center justify-center px-4 text-sm font-semibold text-[var(--text-secondary)] underline decoration-[var(--border-secondary)] underline-offset-8 transition-colors hover:text-[var(--text-primary)]"
              >
                دیدن محیط ماژول‌ها
              </Link>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <CheckCircle2 size={14} className="text-[var(--success)]" aria-hidden="true" />
              {LANDING_PAGE_COPY.trialNote}
            </p>
          </div>
        </div>

        <LandingProductPreview />
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="border-b border-[var(--border-primary)] bg-[var(--bg-primary)]">
      <div className="mx-auto flex max-w-[1240px] flex-col px-4 sm:px-6 lg:flex-row lg:items-center">
        <p className="border-b border-[var(--border-primary)] py-4 text-xs font-bold text-[var(--text-primary)] lg:w-56 lg:border-b-0 lg:border-l lg:pe-5">
          برای کنترل روزمره‌ی کسب‌وکار
        </p>
        <div className="grid flex-1 grid-cols-2 sm:grid-cols-4">
          {TRUST_ITEMS.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="flex min-h-14 items-center gap-2.5 border-l border-[var(--border-primary)] px-3 py-3 text-xs font-medium text-[var(--text-secondary)] last:border-l-0 sm:justify-center sm:last:border-l"
            >
              <Icon size={15} className="text-[var(--color-brand-600)]" aria-hidden="true" />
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
    <section id="features" className="py-18 md:py-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h2 className="max-w-3xl text-balance text-3xl font-bold leading-[1.4] tracking-[-0.025em] text-[var(--text-primary)] md:text-4xl lg:col-span-7">
            ابزارهای مالی وقتی دقیق‌ترند که از هم جدا نباشند.
          </h2>
          <p className="max-w-xl text-sm leading-7 text-[var(--text-secondary)] md:text-base md:leading-8 lg:col-span-5">
            ساختار ریکار کمک می‌کند عملیات، دسترسی‌ها و گزارش‌ها در یک محیط هماهنگ بمانند؛ بدون پراکندگی بین فایل‌ها و نرم‌افزارهای جدا.
          </p>
        </div>

        <div className="mt-10 border-t border-[var(--border-secondary)]">
          {LANDING_FEATURES.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="grid gap-3 border-b border-[var(--border-secondary)] py-5 sm:grid-cols-12 sm:items-center sm:gap-6 sm:py-6"
            >
              <div className="flex items-center gap-4 sm:col-span-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--color-brand-600)]">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
              </div>
              <p className="text-sm leading-7 text-[var(--text-secondary)] sm:col-span-8">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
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
      className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-24"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <LandingSectionHeading
          title={LANDING_PAGE_COPY.pricingTitle}
          description={LANDING_PAGE_COPY.pricingDescription}
          align="start"
          className="mb-10"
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
    <section className="bg-[var(--color-brand-700)] text-white">
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-8 px-4 py-14 sm:px-6 md:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-white/70">
            <ClipboardCheck size={15} aria-hidden="true" />
            آماده برای شروع حسابداری منظم
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight tracking-tight md:text-4xl">
            {LANDING_PAGE_COPY.ctaTitle}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75 md:text-base">
            {LANDING_PAGE_COPY.ctaDescription}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <Link href="/register" className="min-w-48">
            <Button
              size="lg"
              fullWidth
              className="!bg-white !text-[var(--color-brand-700)] hover:!bg-white/90"
              iconEnd={<ArrowLeft size={16} />}
            >
              {LANDING_PAGE_COPY.ctaAction}
            </Button>
          </Link>
          <Link href="/login" className="text-center text-sm font-medium text-white/75 underline underline-offset-4 hover:text-white">
            قبلاً حساب ساخته‌اید؟ ورود
          </Link>
        </div>
      </div>
    </section>
  );
}
