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
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { LandingFAQ } from '@/components/marketing/LandingFAQ';
import { LandingModuleShowcase } from '@/components/marketing/LandingModuleShowcase';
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
    <section className="relative overflow-hidden border-b border-[var(--border-primary)]">
      <HeroBackground />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-28">
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-12 lg:gap-16 items-center">
          <div className="space-y-7 text-center lg:text-start">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)]/80 border border-[var(--border-primary)] text-xs text-[var(--text-secondary)] shadow-xs backdrop-blur">
              <Sparkles size={13} className="text-[var(--color-brand-500)]" />
              <span>{LANDING_PAGE_COPY.badge}</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
                {LANDING_PAGE_COPY.headingTop}
                <br />
                <span className="text-[var(--color-brand-600)]">
                  {LANDING_PAGE_COPY.headingAccent}
                </span>
              </h1>

              <p className="text-base md:text-lg text-[var(--text-secondary)] max-w-xl mx-auto lg:mx-0 leading-8">
                {LANDING_PAGE_COPY.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
              <Link href="/register">
                <Button size="lg" iconEnd={<ArrowLeft size={16} />}>
                  {LANDING_PAGE_COPY.primaryAction}
                </Button>
              </Link>
              <Link href="#features">
                <Button variant="outline" size="lg">
                  {LANDING_PAGE_COPY.secondaryAction}
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-[var(--text-tertiary)]">
              <span>{LANDING_PAGE_COPY.trialNote}</span>
              <span className="hidden sm:block h-1 w-1 rounded-full bg-[var(--text-quaternary)]" />
              <span>راه‌اندازی سریع برای تیم‌های مالی</span>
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
    <div className="absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,color-mix(in_oklch,var(--color-brand-500)_18%,transparent),transparent_34%),radial-gradient(circle_at_10%_72%,color-mix(in_oklch,var(--accent)_16%,transparent),transparent_30%)]" />
      <div className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(var(--border-primary)_1px,transparent_1px),linear-gradient(90deg,var(--border-primary)_1px,transparent_1px)] [background-size:44px_44px]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--bg-primary)] to-transparent" />
    </div>
  );
}

function HeroPreviewCard() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -inset-4 rounded-[2rem] bg-[color-mix(in_oklch,var(--color-brand-500)_10%,transparent)] blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <div>
            <p className="text-xs text-[var(--text-tertiary)]">نمای محصول</p>
            <h2 className="mt-1 text-base font-bold text-[var(--text-primary)]">پیشخوان مالی ریکار</h2>
          </div>
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--warning)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-secondary)]" />
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {HERO_METRICS.map((metric) => (
              <PreviewMetricCard key={metric.label} {...metric} />
            ))}
          </div>

          <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-3">
            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--text-tertiary)]">روند درآمد</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">۶ ماه اخیر</p>
                </div>
                <span className="rounded-full bg-[var(--success-bg)] px-2 py-1 text-xs font-medium text-[var(--success)]">
                  پایدار
                </span>
              </div>
              <div className="mt-5 flex h-24 items-end gap-2" aria-hidden="true">
                {[34, 48, 42, 68, 58, 84, 76].map((height, index) => (
                  <span
                    key={height + index}
                    className="flex-1 rounded-t-md bg-[color-mix(in_oklch,var(--color-brand-500)_76%,var(--bg-tertiary))]"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
              <p className="text-xs text-[var(--text-tertiary)]">فعالیت‌های امروز</p>
              <div className="mt-4 space-y-3">
                {HERO_ACTIVITY.map((item) => (
                  <div key={item} className="flex items-start gap-2 text-xs leading-6 text-[var(--text-secondary)]">
                    <CheckCircle2 size={15} className="mt-1 shrink-0 text-[var(--color-brand-500)]" />
                    <span>{item}</span>
                  </div>
                ))}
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
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3.5 transition-colors hover:border-[var(--color-brand-500)]/40">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-tertiary)]">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-3 text-xl font-bold text-[var(--text-primary)]">{value}</p>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{change}</p>
    </div>
  );
}

function TrustStrip() {
  return (
    <section className="border-b border-[var(--border-primary)] bg-[var(--bg-primary)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TRUST_ITEMS.map(({ label, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-3 text-sm font-medium text-[var(--text-secondary)] transition-all hover:-translate-y-0.5 hover:border-[var(--color-brand-500)]/40 hover:text-[var(--text-primary)] hover:shadow-sm"
            >
              <Icon size={17} className="text-[var(--color-brand-500)]" />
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
    <section id="features" className="py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow="قابلیت‌های کلیدی"
          title={LANDING_PAGE_COPY.featuresTitle}
          description={LANDING_PAGE_COPY.featuresDescription}
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {LANDING_FEATURES.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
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
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-brand-500)]/40 hover:shadow-lg">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[var(--color-brand-500)] via-[var(--accent)] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-primary)] transition-all group-hover:bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-tertiary))] group-hover:text-[var(--color-brand-600)]">
        <Icon size={21} />
      </div>
      <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">{description}</p>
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
    <section id="pricing" className="relative overflow-hidden border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_24%,color-mix(in_oklch,var(--accent)_12%,transparent),transparent_28%)]" />
      <div className="relative max-w-[96rem] mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow="پلن‌ها"
          title={LANDING_PAGE_COPY.pricingTitle}
          description={LANDING_PAGE_COPY.pricingDescription}
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 max-w-[90rem] mx-auto">
          {displayPlans.map((plan) => (
            <PricingCard key={plan.name} {...plan} />
          ))}
        </div>

        <p className="text-center text-xs text-[var(--text-tertiary)] mt-8">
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
        'relative grid h-full grid-rows-[28px_150px_100px_1fr_auto] rounded-xl border bg-[var(--bg-elevated)] p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-lg',
        highlighted
          ? 'border-[var(--color-brand-500)] ring-4 ring-[color-mix(in_oklch,var(--color-brand-500)_10%,transparent)]'
          : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]'
      )}
    >
      <div className="flex items-start">
        {highlighted && (
        <div className="w-fit rounded-full bg-[var(--text-primary)] px-3 py-1 text-xs font-medium text-[var(--bg-primary)]">
          پیشنهادی
        </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">{name}</h3>
        <p className="mt-2 line-clamp-4 text-sm leading-7 text-[var(--text-secondary)]">{description}</p>
      </div>

      <div className="flex items-center rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)] px-3 py-4">
        {price === 'رایگان' ? (
          <span className="text-3xl font-bold text-[var(--text-primary)]">{price}</span>
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <span className="text-3xl font-bold text-[var(--text-primary)] tabular-nums">{price}</span>
            <span className="text-sm font-medium text-[var(--text-secondary)]">تومان</span>
            {period && <span className="text-xs text-[var(--text-tertiary)]">/ {period}</span>}
          </div>
        )}
      </div>

      <ul className="space-y-3 py-6">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
            <CheckCircle2 size={17} className="shrink-0 text-[var(--color-brand-500)]" />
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
    <section className="py-20 md:py-28">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-8 text-center shadow-xl md:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,color-mix(in_oklch,var(--color-brand-500)_16%,transparent),transparent_32%),radial-gradient(circle_at_15%_85%,color-mix(in_oklch,var(--accent)_14%,transparent),transparent_30%)]" />
          <div className="relative mx-auto max-w-2xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)]/70 px-3 py-1 text-xs text-[var(--text-secondary)]">
              <ClipboardCheck size={14} className="text-[var(--color-brand-500)]" />
              آماده برای شروع حسابداری منظم
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
              {LANDING_PAGE_COPY.ctaTitle}
            </h2>
            <p className="text-[var(--text-secondary)] leading-7">
              {LANDING_PAGE_COPY.ctaDescription}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/register">
                <Button size="lg" iconEnd={<ArrowLeft size={16} />}>
                  {LANDING_PAGE_COPY.ctaAction}
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg">
                  ورود به حساب
                </Button>
              </Link>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">
              بدون نصب، بدون کارت بانکی، قابل استفاده برای چند شرکت.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
      <p className="text-xs font-semibold text-[var(--color-brand-600)]">{eyebrow}</p>
      <h2 className="text-3xl md:text-4xl font-bold text-[var(--text-primary)]">{title}</h2>
      <p className="text-sm md:text-base leading-7 text-[var(--text-secondary)]">{description}</p>
    </div>
  );
}
