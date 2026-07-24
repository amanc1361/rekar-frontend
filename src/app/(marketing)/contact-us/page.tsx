import {
  Building2,
  Headphones,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CONTACT_PAGE_COPY } from '@/constants/app';
import { ContactForm } from './ContactForm';

export const metadata = { title: CONTACT_PAGE_COPY.metadataTitle };

const METHOD_ICONS = [MessageSquare, Headphones, Building2] as const;

export default function ContactUsPage() {
  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem] bg-[radial-gradient(circle_at_16%_18%,color-mix(in_oklch,var(--accent)_13%,transparent),transparent_30%),radial-gradient(circle_at_83%_16%,color-mix(in_oklch,var(--color-brand-500)_14%,transparent),transparent_34%),linear-gradient(to_bottom,color-mix(in_oklch,var(--bg-secondary)_78%,transparent),transparent)]"
        aria-hidden="true"
      />

      <section className="mx-auto max-w-[1240px] px-4 pb-12 pt-20 sm:px-6 md:pb-16 md:pt-28">
        <div className="mx-auto max-w-4xl text-center">
          <p className="inline-flex rounded-full border border-[var(--color-brand-500)]/20 bg-[var(--color-brand-500)]/8 px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-600)]">
            {CONTACT_PAGE_COPY.eyebrow}
          </p>
          <h1 className="mt-6 text-4xl font-black leading-[1.25] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            {CONTACT_PAGE_COPY.title}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-[var(--text-secondary)] md:text-lg md:leading-9">
            {CONTACT_PAGE_COPY.description}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pb-20 sm:px-6 md:pb-28">
        <div className="grid gap-6 lg:grid-cols-[0.76fr_1.24fr] lg:items-start">
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/80 p-5 backdrop-blur sm:p-6">
              <div className="mb-5 flex items-center gap-3 border-b border-[var(--border-primary)] pb-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]">
                  <MessageSquare size={21} />
                </span>
                <div>
                  <h2 className="font-bold text-[var(--text-primary)]">
                    موضوع گفت‌وگو
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                    نزدیک‌ترین مسیر به نیازتان را انتخاب کنید
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {CONTACT_PAGE_COPY.contactMethods.map((method, index) => {
                  const Icon = METHOD_ICONS[index] ?? Users;

                  return (
                    <article
                      key={method.title}
                      className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-tertiary)] text-[var(--color-brand-600)]">
                          <Icon size={18} />
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-[var(--text-primary)]">
                            {method.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-6 text-[var(--text-secondary)]">
                            {method.description}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-brand-500)]/20 bg-[var(--color-brand-500)]/7 p-4">
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-[var(--color-brand-600)]"
              />
              <p className="text-xs leading-6 text-[var(--text-secondary)]">
                {CONTACT_PAGE_COPY.note}
              </p>
            </div>
          </aside>

          <div className="rounded-[1.75rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 shadow-[0_24px_70px_-42px_rgba(15,23,42,0.55)] sm:p-8 lg:p-10">
            <div className="mb-8 border-b border-[var(--border-primary)] pb-6">
              <p className="text-xs font-semibold text-[var(--color-brand-600)]">
                فرم تماس
              </p>
              <h2 className="mt-2 text-2xl font-black text-[var(--text-primary)]">
                {CONTACT_PAGE_COPY.formTitle}
              </h2>
              <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">
                اطلاعات ضروری را وارد کنید تا پیام شما با زمینه کافی ثبت شود.
              </p>
            </div>

            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
}
