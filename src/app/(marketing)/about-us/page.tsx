import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Cloud,
  Eye,
  FileCheck2,
  Fingerprint,
  Globe,
  Layers3,
  Quote,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { ABOUT_PAGE_COPY, COMPANY_IDENTITY, COMPANY_NAME_EN } from '@/constants/app';

export const metadata = {
  title: ABOUT_PAGE_COPY.metadataTitle,
  description: ABOUT_PAGE_COPY.description,
};

const MODEL_ICONS = [Cloud, Layers3, Building2, Globe] as const;
const VALUE_ICONS = [ShieldCheck, Fingerprint, FileCheck2, Sparkles, TrendingUp] as const;

/**
 * اطلاعات هویتی که مقدار دارند. فیلد خالی نمایش داده نمی‌شود تا صفحه هیچ
 * ادعای ساختگی (سال، نشانی، شماره‌ی ثبت) نداشته باشد.
 */
const IDENTITY_ROWS = [
  { label: 'سال تأسیس', value: COMPANY_IDENTITY.foundedYear },
  { label: 'شماره ثبت', value: COMPANY_IDENTITY.registrationNumber },
  { label: 'شناسه ملی', value: COMPANY_IDENTITY.nationalId },
  { label: 'نشانی', value: COMPANY_IDENTITY.address },
  { label: 'تلفن', value: COMPANY_IDENTITY.phone, ltr: true },
  { label: 'ایمیل', value: COMPANY_IDENTITY.email, ltr: true },
  { label: 'ساعات پاسخ‌گویی', value: COMPANY_IDENTITY.supportHours },
].filter((r) => r.value);

export default function AboutUsPage() {
  return (
    <div className="overflow-hidden">
      <section className="relative border-b border-[var(--border-primary)]">
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_18%,color-mix(in_oklch,var(--color-brand-500)_11%,transparent),transparent_34%),linear-gradient(to_bottom,color-mix(in_oklch,var(--bg-secondary)_68%,transparent),transparent)]"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:px-6 md:py-18 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16">
          <div>
            <span className="mb-5 block h-1 w-12 rounded-full bg-[var(--color-brand-500)]" aria-hidden="true" />
            <h1 className="max-w-3xl text-4xl font-black leading-[1.3] tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
              ریکار، محصول گروه نرم‌افزاری{' '}
              <bdi dir="ltr" className="inline-block whitespace-nowrap text-[var(--color-brand-600)]">{COMPANY_NAME_EN}</bdi>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--text-secondary)]">
              {ABOUT_PAGE_COPY.description}
            </p>
          </div>

          <div className="w-full border-y border-[var(--border-primary)] py-6 lg:border-y-0 lg:border-s lg:py-2 lg:ps-10">
            <div>
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-brand-600)] text-lg font-black text-white" aria-hidden="true">
                  DI
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--text-tertiary)]">گروه نرم‌افزاری</p>
                  <p className="mt-0.5 text-xl font-black text-[var(--text-primary)]" dir="ltr">{COMPANY_NAME_EN}</p>
                </div>
              </div>
              <dl className="mt-6 space-y-3 border-t border-[var(--border-primary)] pt-5 text-sm">
                <IdentityRow label="محصول" value="ریکار — نرم‌افزار مالی ابری" />
                <IdentityRow label="وب‌سایت" value="rekar.ir" ltr />
                <IdentityRow label="حوزه‌ی کار" value="حسابداری، فروش، انبار، خزانه‌داری و پشتیبانی" />
                {IDENTITY_ROWS.slice(0, 2).map((r) => (
                  <IdentityRow key={r.label} label={r.label} value={r.value} ltr={'ltr' in r && r.ltr} />
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold text-[var(--color-brand-600)]">{ABOUT_PAGE_COPY.storyEyebrow}</p>
            <h2 className="mt-3 text-3xl font-black leading-[1.4] tracking-[-0.02em] text-[var(--text-primary)] md:text-4xl">
              {ABOUT_PAGE_COPY.storyTitle}
            </h2>
          </div>
          <div className="space-y-5 text-base leading-8 text-[var(--text-secondary)]">
            {ABOUT_PAGE_COPY.story.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            <figure className="relative mt-8 border-s-4 border-[var(--color-brand-500)] bg-[var(--bg-secondary)] px-6 py-5">
              <Quote size={22} className="absolute -top-3 start-5 bg-[var(--bg-primary)] p-0.5 text-[var(--color-brand-500)]" aria-hidden="true" />
              <blockquote className="text-lg font-bold leading-8 text-[var(--text-primary)]">
                {ABOUT_PAGE_COPY.philosophy}
              </blockquote>
              <figcaption className="mt-2 text-xs text-[var(--text-tertiary)]">
                — گروه نرم‌افزاری <bdi dir="ltr">{COMPANY_NAME_EN}</bdi>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-16 md:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-black leading-[1.35] tracking-[-0.02em] text-[var(--text-primary)] md:text-4xl">
              {ABOUT_PAGE_COPY.modelTitle}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-[var(--text-secondary)]">
              ساختار ریکار برای استفاده‌ی روزمره، رشد تدریجی و مدیریت دقیق چند کسب‌وکار طراحی شده است.
            </p>
          </div>
          <div className="grid border-t border-[var(--border-primary)] sm:grid-cols-2">
            {ABOUT_PAGE_COPY.model.map((item, i) => {
              const Icon = MODEL_ICONS[i] ?? Cloud;
              return (
                <article key={item.title} className="border-b border-[var(--border-primary)] py-6 sm:px-6 sm:odd:border-e sm:odd:pe-0 sm:even:ps-0">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-4 font-bold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 md:grid-cols-2 md:gap-0">
          <VisionItem icon={Eye} title={ABOUT_PAGE_COPY.visionTitle} text={ABOUT_PAGE_COPY.vision} />
          <VisionItem icon={Target} title={ABOUT_PAGE_COPY.missionTitle} text={ABOUT_PAGE_COPY.mission} divider />
        </div>
      </section>

      <section className="border-t border-[var(--border-primary)] py-16 md:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-black leading-[1.35] tracking-[-0.02em] text-[var(--text-primary)] md:text-4xl">
              {ABOUT_PAGE_COPY.principlesTitle}
            </h2>
          </div>
          <div className="grid border-t border-[var(--border-primary)] sm:grid-cols-2">
            {ABOUT_PAGE_COPY.principles.map((item, i) => {
              const Icon = VALUE_ICONS[i] ?? ShieldCheck;
              return (
                <article
                  key={item.title}
                  className="border-b border-[var(--border-primary)] py-5 sm:px-6 sm:odd:border-e sm:odd:pe-0 sm:even:ps-0"
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} className="text-[var(--color-brand-600)]" aria-hidden="true" />
                    <h3 className="font-bold text-[var(--text-primary)]">{item.title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {IDENTITY_ROWS.length > 0 && (
        <section className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] py-16">
          <div className="mx-auto max-w-[900px] px-4 sm:px-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
              <ScrollText size={20} className="text-[var(--color-brand-600)]" />
              {ABOUT_PAGE_COPY.identityTitle}
            </h2>
            <dl className="mt-6 grid gap-x-8 gap-y-4 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 text-sm sm:grid-cols-2">
              <IdentityRow label="نام" value={`گروه نرم‌افزاری ${COMPANY_NAME_EN}`} />
              {IDENTITY_ROWS.map((r) => (
                <IdentityRow key={r.label} label={r.label} value={r.value} ltr={'ltr' in r && r.ltr} />
              ))}
            </dl>
          </div>
        </section>
      )}

      <section className="bg-[var(--color-brand-700)] text-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-4 py-14 sm:px-6 md:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <h2 className="text-3xl font-black tracking-tight md:text-4xl">{ABOUT_PAGE_COPY.closingTitle}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75 md:text-base">{ABOUT_PAGE_COPY.closingDescription}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="min-w-44">
              <Button size="lg" fullWidth className="!bg-white !text-[var(--color-brand-700)] hover:!bg-white/90" iconEnd={<ArrowLeft size={17} />}>
                شروع رایگان
              </Button>
            </Link>
            <Link href="/contact-us" className="min-w-40">
              <Button variant="outline" size="lg" fullWidth iconStart={<Users size={17} />} className="border-white/40 text-white hover:bg-white/10">
                تماس با ما
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function IdentityRow({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-[var(--text-tertiary)]">{label}</dt>
      <dd className="text-end font-medium text-[var(--text-primary)]" dir={ltr ? 'ltr' : undefined}>{value}</dd>
    </div>
  );
}

function VisionItem({
  icon: Icon,
  title,
  text,
  divider = false,
}: {
  icon: typeof Eye;
  title: string;
  text: string;
  divider?: boolean;
}) {
  return (
    <article className={`py-2 md:px-10 ${divider ? 'md:border-s md:border-[var(--border-primary)]' : ''}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
        <Icon size={22} />
      </span>
      <h2 className="mt-5 text-xl font-bold text-[var(--text-primary)]">{title}</h2>
      <p className="mt-3 text-base leading-8 text-[var(--text-secondary)]">{text}</p>
    </article>
  );
}
