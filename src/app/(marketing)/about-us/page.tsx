import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Cloud,
  Compass,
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
import { LandingSectionHeading } from '@/components/marketing/LandingSectionHeading';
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
      {/* ── معرفی ── */}
      <section className="relative border-b border-[var(--border-primary)]">
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_18%,color-mix(in_oklch,var(--color-brand-500)_14%,transparent),transparent_34%),linear-gradient(to_bottom,color-mix(in_oklch,var(--bg-secondary)_72%,transparent),transparent)]"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-[1240px] gap-12 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full border border-[var(--color-brand-500)]/20 bg-[var(--color-brand-500)]/8 px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-600)]">
              {ABOUT_PAGE_COPY.eyebrow}
            </p>
            <h1 className="mt-6 text-4xl font-black leading-[1.3] tracking-tight text-[var(--text-primary)] sm:text-5xl">
              ریکار، محصول گروه نرم‌افزاری{' '}
              <bdi dir="ltr" className="text-[var(--color-brand-600)]">{COMPANY_NAME_EN}</bdi>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--text-secondary)] md:text-lg md:leading-9">
              {ABOUT_PAGE_COPY.description}
            </p>
          </div>

          {/* کارت هویت */}
          <div className="relative mx-auto w-full max-w-md lg:mx-0">
            <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[var(--color-brand-500)]/8 blur-2xl" aria-hidden="true" />
            <div className="rounded-[1.75rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)]/95 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.5)] backdrop-blur sm:p-8">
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

      {/* ── ما که هستیم ── */}
      <section className="py-20 md:py-24">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <LandingSectionHeading
            eyebrow={ABOUT_PAGE_COPY.storyEyebrow}
            title={ABOUT_PAGE_COPY.storyTitle}
            align="start"
          />
          <div className="space-y-5 text-base leading-8 text-[var(--text-secondary)]">
            {ABOUT_PAGE_COPY.story.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            <figure className="relative mt-8 rounded-2xl border-s-4 border-[var(--color-brand-500)] bg-[var(--bg-secondary)] p-6">
              <Quote size={22} className="absolute -top-3 start-5 rounded-md bg-[var(--bg-primary)] p-0.5 text-[var(--color-brand-500)]" aria-hidden="true" />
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

      {/* ── ریکار چطور کار می‌کند ── */}
      <section className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <LandingSectionHeading eyebrow="مدل ارائه" title={ABOUT_PAGE_COPY.modelTitle} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ABOUT_PAGE_COPY.model.map((item, i) => {
              const Icon = MODEL_ICONS[i] ?? Cloud;
              return (
                <article key={item.title} className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-sm">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-5 font-bold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── چشم‌انداز و مأموریت ── */}
      <section className="py-20 md:py-24">
        <div className="mx-auto grid max-w-[1240px] gap-5 px-4 sm:px-6 md:grid-cols-2">
          <VisionCard icon={Eye} title={ABOUT_PAGE_COPY.visionTitle} text={ABOUT_PAGE_COPY.vision} />
          <VisionCard icon={Target} title={ABOUT_PAGE_COPY.missionTitle} text={ABOUT_PAGE_COPY.mission} />
        </div>
      </section>

      {/* ── ارزش‌ها ── */}
      <section className="border-t border-[var(--border-primary)] py-20 md:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <LandingSectionHeading eyebrow="ارزش‌ها" title={ABOUT_PAGE_COPY.principlesTitle} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ABOUT_PAGE_COPY.principles.map((item, i) => {
              const Icon = VALUE_ICONS[i] ?? ShieldCheck;
              return (
                <article
                  key={item.title}
                  className="group rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[var(--color-brand-500)]/30 hover:shadow-lg"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-5 font-bold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── اطلاعات گروه — فقط وقتی اطلاعات واقعی وارد شده باشد ── */}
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

      {/* ── دعوت ── */}
      <section className="px-4 py-20 sm:px-6 md:py-28">
        <div className="relative mx-auto max-w-[1120px] overflow-hidden rounded-[2rem] bg-[var(--color-brand-700)] px-6 py-12 text-center shadow-[0_30px_80px_-45px_rgba(37,99,235,0.75)] sm:px-10 md:py-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.16),transparent_30%),radial-gradient(circle_at_88%_85%,rgba(255,255,255,0.1),transparent_28%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-2xl font-black text-white md:text-4xl">{ABOUT_PAGE_COPY.closingTitle}</h2>
            <p className="mt-4 text-sm leading-7 text-white/75 md:text-base">{ABOUT_PAGE_COPY.closingDescription}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/register">
                <Button variant="secondary" size="lg" iconEnd={<ArrowLeft size={17} />}>شروع رایگان</Button>
              </Link>
              <Link href="/contact-us">
                <Button variant="outline" size="lg" iconStart={<Users size={17} />} className="border-white/40 text-white hover:bg-white/10">
                  تماس با ما
                </Button>
              </Link>
            </div>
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

function VisionCard({ icon: Icon, title, text }: { icon: typeof Compass; title: string; text: string }) {
  return (
    <article className="relative overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-7 shadow-sm sm:p-9">
      <span className="absolute -end-8 -top-8 h-28 w-28 rounded-full bg-[var(--color-brand-500)]/6" aria-hidden="true" />
      <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
        <Icon size={22} />
      </span>
      <h2 className="relative mt-6 text-xl font-bold text-[var(--text-primary)]">{title}</h2>
      <p className="relative mt-3 text-base leading-8 text-[var(--text-secondary)]">{text}</p>
    </article>
  );
}
