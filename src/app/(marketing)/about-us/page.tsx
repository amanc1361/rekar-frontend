import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Layers3, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { ABOUT_PAGE_COPY } from '@/constants/app';

export const metadata = { title: ABOUT_PAGE_COPY.metadataTitle };

const PRINCIPLE_ICONS = [Sparkles, Layers3, ShieldCheck] as const;

export default function AboutUsPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-[var(--border-primary)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_78%_20%,color-mix(in_oklch,var(--color-brand-500)_14%,transparent),transparent_32%)]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-28">
          <div className="max-w-3xl space-y-6 text-center mx-auto">
            <p className="text-xs font-semibold text-[var(--color-brand-600)]">{ABOUT_PAGE_COPY.eyebrow}</p>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight text-[var(--text-primary)]">
              {ABOUT_PAGE_COPY.title}
            </h1>
            <p className="text-base md:text-lg leading-8 text-[var(--text-secondary)]">
              {ABOUT_PAGE_COPY.description}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">{ABOUT_PAGE_COPY.principlesTitle}</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {ABOUT_PAGE_COPY.principles.map((item, index) => {
              const Icon = PRINCIPLE_ICONS[index] ?? CheckCircle2;
              return (
                <article
                  key={item.title}
                  className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-xs"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                    <Icon size={21} />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)] py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">{ABOUT_PAGE_COPY.workflowTitle}</h2>
              <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">{ABOUT_PAGE_COPY.closingDescription}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ABOUT_PAGE_COPY.workflow.map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
                  <CheckCircle2 size={18} className="text-[var(--color-brand-500)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">{ABOUT_PAGE_COPY.closingTitle}</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">{ABOUT_PAGE_COPY.closingDescription}</p>
          <div className="mt-7">
            <Link href="/contact-us">
              <Button iconEnd={<ArrowLeft size={16} />}>تماس با ما</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
