'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const FAQ_ITEMS = [
  {
    question: 'آیا برای شروع نیاز به کارت بانکی دارم؟',
    answer: 'خیر. می‌توانید حساب خود را بدون وارد کردن کارت بانکی بسازید و محصول را بررسی کنید.',
  },
  {
    question: 'آیا می‌توانم چند شرکت تعریف کنم؟',
    answer: 'بله. ریکار برای مدیریت چند شرکت طراحی شده و هر شرکت تنظیمات و اعضای خودش را دارد.',
  },
  {
    question: 'آیا ریکار از دوره مالی شمسی پشتیبانی می‌کند؟',
    answer: 'بله. تقویم شمسی و دوره مالی شمسی در جریان‌های حسابداری ریکار در نظر گرفته شده است.',
  },
  {
    question: 'آیا می‌توانم اعضای تیم را دعوت کنم؟',
    answer: 'بله. می‌توانید اعضا را اضافه کنید و دسترسی آن‌ها را بر اساس نقش کنترل کنید.',
  },
] as const;

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="border-t border-[var(--border-primary)] py-20 md:py-28">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-12 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-tertiary)] text-[var(--color-brand-500)]">
            <HelpCircle size={22} />
          </div>
          <p className="text-xs font-semibold text-[var(--color-brand-600)]">پرسش‌های متداول</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-[var(--text-primary)]">
            پاسخ کوتاه به سوال‌های شروع کار
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = index === openIndex;
            const panelId = `landing-faq-panel-${index}`;

            return (
              <div
                key={item.question}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xs transition-colors hover:border-[var(--border-secondary)]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{item.question}</span>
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
                    <p className="px-5 pb-5 text-sm leading-7 text-[var(--text-secondary)]">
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
