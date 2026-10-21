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
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(circle_at_16%_18%,color-mix(in_oklch,var(--accent)_10%,transparent),transparent_30%),radial-gradient(circle_at_83%_16%,color-mix(in_oklch,var(--color-brand-500)_11%,transparent),transparent_34%),linear-gradient(to_bottom,color-mix(in_oklch,var(--bg-secondary)_72%,transparent),transparent)]"
        aria-hidden="true"
      />

      <section className="border-b border-[var(--border-primary)]">
        <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-14 sm:px-6 md:py-18 lg:grid-cols-[1.12fr_0.88fr] lg:items-end lg:gap-16">
          <div>
            <span className="mb-5 block h-1 w-12 rounded-full bg-[var(--color-brand-500)]" aria-hidden="true" />
            <h1 className="max-w-3xl text-4xl font-black leading-[1.3] tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
              {CONTACT_PAGE_COPY.title}
            </h1>
          </div>
          <p className="max-w-xl text-base leading-8 text-[var(--text-secondary)] lg:pb-1">
            {CONTACT_PAGE_COPY.description}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 md:py-18">
        <div className="grid gap-8 lg:grid-cols-[1.18fr_0.82fr] lg:items-start lg:gap-12">
          <div className="rounded-[1.5rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 shadow-[0_24px_70px_-48px_rgba(15,23,42,0.5)] sm:p-8 lg:p-10">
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

          <aside className="lg:sticky lg:top-24">
            <div className="flex items-center gap-3 border-b border-[var(--border-primary)] pb-5">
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

            <div className="divide-y divide-[var(--border-primary)]">
              {CONTACT_PAGE_COPY.contactMethods.map((method, index) => {
                const Icon = METHOD_ICONS[index] ?? Users;

                return (
                  <article
                    key={method.title}
                    className="flex items-start gap-3.5 py-5"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--color-brand-600)]">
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
                  </article>
                );
              })}
            </div>

            <div className="mt-2 flex items-start gap-3 border-t border-[var(--border-primary)] pt-5">
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-[var(--color-brand-600)]"
              />
              <p className="text-xs leading-6 text-[var(--text-secondary)]">
                {CONTACT_PAGE_COPY.note}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
