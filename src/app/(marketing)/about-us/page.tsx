import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Layers3,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LandingSectionHeading } from '@/components/marketing/LandingSectionHeading';
import { Button } from '@/components/ui';
import { ABOUT_PAGE_COPY } from '@/constants/app';
import { toPersianDigits } from '@/lib/utils/jalali';

export const metadata = { title: ABOUT_PAGE_COPY.metadataTitle };

const PRINCIPLE_ICONS = [Sparkles, Layers3, ShieldCheck] as const;

export default function AboutUsPage() {
  return (
    <div className="overflow-hidden">
      <section className="relative border-b border-[var(--border-primary)]">
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_18%,color-mix(in_oklch,var(--color-brand-500)_14%,transparent),transparent_34%),linear-gradient(to_bottom,color-mix(in_oklch,var(--bg-secondary)_72%,transparent),transparent)]"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-[1240px] gap-12 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full border border-[var(--color-brand-500)]/20 bg-[var(--color-brand-500)]/8 px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-600)]">
              {ABOUT_PAGE_COPY.eyebrow}
            </p>
            <h1 className="mt-6 text-4xl font-black leading-[1.25] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
              {ABOUT_PAGE_COPY.title}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--text-secondary)] md:text-lg md:leading-9">
              {ABOUT_PAGE_COPY.description}
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:mx-0">
            <div
              className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[var(--color-brand-500)]/8 blur-2xl"
              aria-hidden="true"
            />
            <div className="rounded-[1.75rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)]/95 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.5)] backdrop-blur sm:p-7">
              <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-5">
                <div>
                  <p className="text-xs font-medium text-[var(--text-tertiary)]">
                    نگاه ما به محصول
                  </p>
                  <p className="mt-1 font-bold text-[var(--text-primary)]">
                    یک جریان مالی پیوسته
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                  <Layers3 size={22} />
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {ABOUT_PAGE_COPY.workflow.map((item, index) => (
                  <div
                    key={item}
                    className="flex items-center gap-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/70 p-4"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-xs font-bold text-[var(--color-brand-600)] shadow-sm">
                      {toPersianDigits(index + 1)}
                    </span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {item}
                    </span>
                    <CheckCircle2
                      size={17}
                      className="ms-auto shrink-0 text-[var(--color-brand-500)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <LandingSectionHeading
            eyebrow="اصول طراحی ریکار"
            title={ABOUT_PAGE_COPY.principlesTitle}
            description="این سه اصل، معیار تصمیم‌گیری ما برای تجربه روزانه تیم‌های مالی هستند."
          />

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {ABOUT_PAGE_COPY.principles.map((item, index) => {
              const Icon = PRINCIPLE_ICONS[index] ?? CheckCircle2;

              return (
                <article
                  key={item.title}
                  className="group relative overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[var(--color-brand-500)]/30 hover:shadow-lg sm:p-7"
                >
                  <span
                    className="absolute -end-7 -top-7 h-24 w-24 rounded-full bg-[var(--color-brand-500)]/6 transition-transform duration-300 group-hover:scale-125"
                    aria-hidden="true"
                  />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                    <Icon size={22} />
                  </div>
                  <h2 className="relative mt-6 text-lg font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <p className="relative mt-3 text-sm leading-7 text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-20 md:py-24">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr] lg:items-center">
          <LandingSectionHeading
            eyebrow="از عملیات تا تصمیم"
            title={ABOUT_PAGE_COPY.workflowTitle}
            description={ABOUT_PAGE_COPY.closingDescription}
            align="start"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {ABOUT_PAGE_COPY.workflow.map((item, index) => (
              <div
                key={item}
                className="flex min-h-24 items-center gap-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 shadow-sm"
              >
                <span className="text-2xl font-black text-[var(--color-brand-500)]/30">
                  {toPersianDigits(index + 1).padStart(2, '۰')}
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 md:py-28">
        <div className="relative mx-auto max-w-[1120px] overflow-hidden rounded-[2rem] bg-[var(--color-brand-700)] px-6 py-12 text-center shadow-[0_30px_80px_-45px_rgba(37,99,235,0.75)] sm:px-10 md:py-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.16),transparent_30%),radial-gradient(circle_at_88%_85%,rgba(255,255,255,0.1),transparent_28%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-2xl font-black text-white md:text-4xl">
              {ABOUT_PAGE_COPY.closingTitle}
            </h2>
            <p className="mt-4 text-sm leading-7 text-white/75 md:text-base">
              {ABOUT_PAGE_COPY.closingDescription}
            </p>
            <div className="mt-8">
              <Link href="/contact-us">
                <Button
                  variant="secondary"
                  size="lg"
                  iconEnd={<ArrowLeft size={17} />}
                >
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
