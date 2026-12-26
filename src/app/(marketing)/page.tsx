import Link from 'next/link';
import type { Metadata } from 'next';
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
import { LANDING_FEATURES, LANDING_PAGE_COPY } from '@/constants/app';
import {
  fetchPublicCatalog,
  type PublicCatalogModule,
  type PublicCatalogPlan, type PublicModulePrice, type PublicPeriod } from '@/features/marketing/publicCatalog';
import { PricingCalculator } from '@/features/marketing/components/PricingCalculator';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';
import styles from '@/components/marketing/PublicExperience.module.css';
import { DEFAULT_DESCRIPTION, SITE_URL, organizationJsonLd, safeJsonLd, websiteJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'نرم‌افزار حسابداری ابری و آنلاین',
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: `${SITE_URL}/`,
    title: 'نرم‌افزار حسابداری ابری ریکار',
    description: DEFAULT_DESCRIPTION,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ریکار، نرم‌افزار حسابداری ابری' }],
  },
};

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
    <div className={styles.experience}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd([organizationJsonLd, websiteJsonLd]) }} />
      <HeroSection />
      <TrustStrip />
      <FeaturesSection />
      <LandingModuleShowcase modules={catalog.modules} />
      <PricingSection
        plans={catalog.plans}
        modules={catalog.modules}
        pricing={catalog.pricing}
        periods={catalog.periods}
        vat={catalog.vat}
      />
      <LandingFAQ />
      <FinalCTA />
    </div>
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
    <section className={styles.hero}>
      <div className={styles.shell}>
        <h1 className={styles.heroTitle}>حسابداری و عملیات کسب‌وکار، در یک محیط هماهنگ.</h1>
        <div className={styles.heroIntro}>
          <p>از فاکتور فروش و گردش انبار تا دریافت و سند حسابداری؛ ریکار ارتباط عملیات روزانه را در یک فضای ابری حفظ می‌کند.</p>
          <div className={styles.actions}>
            <Link href="/register" className={styles.primaryLink}>{LANDING_PAGE_COPY.primaryAction}<ArrowLeft size={17} aria-hidden="true" /></Link>
            <Link href="#modules" className={styles.secondaryLink}>آشنایی با ماژول‌ها</Link>
          </div>
        </div>
        <LandingProductPreview />
        <div className={styles.heroFoot}>
          <p className={styles.trial}><CheckCircle2 size={15} aria-hidden="true" />{LANDING_PAGE_COPY.trialNote}</p>
          <Link href="#features">برای تیم مالی، مدیران و صاحبان کسب‌وکار<ArrowLeft size={15} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className={styles.trust}>
      <div className={styles.shell}>
        <div className={styles.trustItems}>
          {TRUST_ITEMS.map(({ label, icon: Icon }) => (
            <div
              key={label}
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
    <section id="features" className={styles.features}>
      <div className={styles.shell}>
        <div className={styles.sectionIntro}>
          <h2 className={styles.sectionTitle}>
            ابزارهای دقیق، برای کار مالیِ روزمره
          </h2>
          <p>
            ساختار ریکار کمک می‌کند تیم شما بدون پراکندگی بین فایل‌ها و نرم‌افزارهای جدا، کنترل لازم را روی عملیات و دسترسی‌ها داشته باشد.
          </p>
        </div>

        <div className={styles.featureList}>
          {LANDING_FEATURES.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className={styles.featureRow}
            >
              <Icon size={21} aria-hidden="true" />
              <div><h3>{title}</h3><p>{description}</p></div>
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
  vat,
}: {
  plans: PublicCatalogPlan[];
  modules: PublicCatalogModule[];
  pricing: PublicModulePrice[];
  periods: PublicPeriod[];
  vat: { enabled: boolean; rate_percent: string };
}) {
  const mapped = mapCatalogPlans(plans, modules);
  const displayPlans: readonly LandingPricingPlan[] = mapped;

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

        {/* قیمت‌ها فقط از کاتالوگ عمومی خوانده می‌شوند. */}
        {pricing.length > 0 ? (
          <PricingCalculator modules={pricing} periods={periods} vat={vat} />
        ) : displayPlans.length > 0 ? (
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
        ) : <p className="text-center text-sm text-[var(--text-secondary)]">اطلاعات تعرفه فعلاً در دسترس نیست. برای دریافت تعرفه فعلی با ما تماس بگیرید.</p>}

        <p className="mt-8 text-center text-xs text-[var(--text-secondary)]">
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
    <section className={styles.closing}>
      <div className={`${styles.shell} ${styles.closingInner}`}>
        <div>
          <h2>
            {LANDING_PAGE_COPY.ctaTitle}
          </h2>
          <p>
            {LANDING_PAGE_COPY.ctaDescription}
          </p>
        </div>

        <div className={styles.actions}>
          <Link href="/register" className={styles.primaryLink}>{LANDING_PAGE_COPY.ctaAction}<ArrowLeft size={16} aria-hidden="true" /></Link>
          <Link href="/login" className={styles.secondaryLink}>ورود به حساب</Link>
        </div>
      </div>
    </section>
  );
}
