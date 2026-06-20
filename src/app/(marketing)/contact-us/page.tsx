import { Building2, Headphones, MessageSquare, Users } from 'lucide-react';
import { CONTACT_PAGE_COPY } from '@/constants/app';
import { ContactForm } from './ContactForm';

export const metadata = { title: CONTACT_PAGE_COPY.metadataTitle };

const METHOD_ICONS = [MessageSquare, Headphones, Building2] as const;

export default function ContactUsPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-[var(--border-primary)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,color-mix(in_oklch,var(--accent)_14%,transparent),transparent_30%),radial-gradient(circle_at_82%_52%,color-mix(in_oklch,var(--color-brand-500)_12%,transparent),transparent_34%)]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-28">
          <div className="max-w-3xl space-y-6 text-center mx-auto">
            <p className="text-xs font-semibold text-[var(--color-brand-600)]">{CONTACT_PAGE_COPY.eyebrow}</p>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight text-[var(--text-primary)]">
              {CONTACT_PAGE_COPY.title}
            </h1>
            <p className="text-base md:text-lg leading-8 text-[var(--text-secondary)]">
              {CONTACT_PAGE_COPY.description}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-4">
              {CONTACT_PAGE_COPY.contactMethods.map((method, index) => {
                const Icon = METHOD_ICONS[index] ?? Users;
                return (
                  <article
                    key={method.title}
                    className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                        <Icon size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[var(--text-primary)]">{method.title}</h2>
                        <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{method.description}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-xs">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">{CONTACT_PAGE_COPY.formTitle}</h2>
                <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{CONTACT_PAGE_COPY.note}</p>
              </div>

              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
