'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LANDING_FAQ_ITEMS } from '@/constants/app';
import { cn } from '@/lib/utils';
import styles from './PublicExperience.module.css';

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className={styles.faqSection}
    >
      <div className={`${styles.shell} ${styles.faqGrid}`}>
        <div>
          <h2 className={styles.sectionTitle}>پاسخ کوتاه به سوال‌های شروع کار</h2>
          <p className={styles.faqDescription}>پیش از ساخت حساب، پاسخ پرتکرارترین پرسش‌ها درباره شروع کار با ریکار را اینجا ببینید.</p>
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
                  id={`landing-faq-trigger-${index}`}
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
                    aria-hidden="true"
                    className={cn(
                      'shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 group-hover:text-[var(--text-primary)]',
                      isOpen && 'rotate-180 text-[var(--color-brand-500)]'
                    )}
                  />
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={`landing-faq-trigger-${index}`}
                  hidden={!isOpen}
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
