'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { LANDING_FAQ_ITEMS } from '@/constants/app';
import { cn } from '@/lib/utils';
import { toPersianDigits } from '@/lib/utils/jalali';
import { LandingSectionHeading } from './LandingSectionHeading';

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="relative overflow-hidden border-t border-[var(--border-primary)] py-24 md:py-32"
    >
      <div
        className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full border border-[var(--color-brand-500)]/10"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1240px] gap-12 px-4 sm:px-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
        <div>
          <LandingSectionHeading
            eyebrow="پرسش‌های متداول"
            title="پاسخ کوتاه به سوال‌های شروع کار"
            description="پیش از ساخت حساب، پاسخ پرتکرارترین پرسش‌ها درباره شروع کار با ریکار را اینجا ببینید."
            align="start"
          />
          <div className="mt-8 hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 lg:block">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--color-brand-500)]">
              <HelpCircle size={21} />
            </span>
            <p className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
              شروع ساده، بدون ابهام
            </p>
            <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">
              حساب اولیه را بدون کارت بانکی بسازید و محیط محصول را بررسی کنید.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {LANDING_FAQ_ITEMS.map((item, index) => {
            const isOpen = index === openIndex;
            const panelId = `landing-faq-panel-${index}`;

            return (
              <div
                key={item.question}
                className={cn(
                  'overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] shadow-sm transition-all',
                  isOpen
                    ? 'border-[var(--color-brand-500)]/35 shadow-md'
                    : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]'
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  className="flex w-full items-center gap-4 px-5 py-5 text-start sm:px-6"
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums',
                      isOpen
                        ? 'bg-[var(--color-brand-600)] text-white'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]'
                    )}
                  >
                    {toPersianDigits(index + 1)}
                  </span>
                  <span className="flex-1 font-semibold text-[var(--text-primary)]">
                    {item.question}
                  </span>
                  <ChevronDown
                    size={18}
                    className={cn(
                      'shrink-0 text-[var(--text-tertiary)] transition-transform',
                      isOpen && 'rotate-180 text-[var(--color-brand-500)]'
                    )}
                  />
                </button>
                <div
                  id={panelId}
                  className={cn(
                    'grid transition-all duration-200',
                    isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-[var(--border-primary)] px-5 pb-5 pt-4 text-sm leading-7 text-[var(--text-secondary)] sm:px-[4.5rem]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
