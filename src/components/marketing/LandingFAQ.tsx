'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LANDING_FAQ_ITEMS } from '@/constants/app';
import { cn } from '@/lib/utils';
import { LandingSectionHeading } from './LandingSectionHeading';

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="border-t border-[var(--border-primary)] py-20 md:py-24"
    >
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
        <div>
          <LandingSectionHeading
            title="پاسخ کوتاه به سوال‌های شروع کار"
            description="پیش از ساخت حساب، پاسخ پرتکرارترین پرسش‌ها درباره شروع کار با ریکار را اینجا ببینید."
            align="start"
          />
        </div>
        <div className="border-t border-[var(--border-secondary)]">
          {LANDING_FAQ_ITEMS.map((item, index) => {
            const isOpen = index === openIndex;
            const panelId = `landing-faq-panel-${index}`;

            return (
              <div
                key={item.question}
                className="border-b border-[var(--border-secondary)]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  className="group flex w-full items-center gap-4 py-5 text-start sm:py-6"
                >
                  <span className="flex-1 text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {item.question}
                  </span>
                  <ChevronDown
                    size={18}
                    className={cn(
                      'shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 group-hover:text-[var(--text-primary)]',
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
                    <p className="max-w-2xl pb-6 pe-10 text-sm leading-7 text-[var(--text-secondary)]">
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
