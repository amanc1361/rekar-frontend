'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Store, Briefcase, Building2, Factory, Check, Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { runOnboardingAction, type OnboardingResult } from '@/features/tenant/actions';
import { cn } from '@/lib/utils';

type BusinessType = 'retail' | 'service' | 'company' | 'manufacturing';

const TYPES: Array<{
  value: BusinessType;
  title: string;
  desc: string;
  icon: typeof Store;
  mode: 'simple' | 'full';
  modeLabel: string;
}> = [
  {
    value: 'retail',
    title: 'فروشگاه',
    desc: 'خرده‌فروشی، سوپرمارکت، پوشاک، لوازم… فروش کالا به مشتری',
    icon: Store,
    mode: 'simple',
    modeLabel: 'نمای ساده — بدون درگیری با کدینگ حسابداری',
  },
  {
    value: 'service',
    title: 'خدماتی',
    desc: 'آموزشگاه، کلینیک، تعمیرگاه، مشاوره… ارائه‌ی خدمات',
    icon: Briefcase,
    mode: 'simple',
    modeLabel: 'نمای ساده — بدون درگیری با کدینگ حسابداری',
  },
  {
    value: 'company',
    title: 'شرکت / بازرگانی',
    desc: 'شرکت با حسابدار، عمده‌فروشی، بازرگانی',
    icon: Building2,
    mode: 'full',
    modeLabel: 'نمای کامل — دسترسی به همه‌ی ماژول‌های حسابداری',
  },
  {
    value: 'manufacturing',
    title: 'تولیدی',
    desc: 'کارگاه یا کارخانه با مواد اولیه و محصول',
    icon: Factory,
    mode: 'full',
    modeLabel: 'نمای کامل — شامل ماژول تولید',
  },
];

type Props = { tenantId: string; tenantName: string };

/**
 * OnboardingWizard — راه‌اندازی ۳ قدمی برای مستأجر جدید.
 * قدم ۱: انتخاب نوع کسب‌وکار → قدم ۲: راه‌اندازی خودکار → قدم ۳: آماده.
 * بعد از اتمام، کاربر بدون انتخاب هیچ حسابی می‌تواند فاکتور بزند.
 */
export function OnboardingWizard({ tenantId, tenantName }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [type, setType] = useState<BusinessType | null>(null);
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const chosen = TYPES.find((t) => t.value === type) ?? null;

  const run = () => {
    if (!type) return;
    setError(null);
    setStep(2);
    startTransition(async () => {
      const res = await runOnboardingAction(tenantId, type);
      if (res.status === 'success') {
        setResult(res.data);
        setStep(3);
      } else {
        setError(res.message);
        setStep(1);
      }
    });
  };

  return (
    <div className="max-w-3xl mx-auto py-10 px-6">
      {/* هدر */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)] mb-4">
          <Sparkles size={22} />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
          خوش آمدید به {tenantName}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          چند ثانیه راه‌اندازی — بعدش می‌توانید بلافاصله فاکتور بزنید.
        </p>
      </div>

      {/* نشانگر قدم‌ها */}
      <ol className="flex items-center justify-center gap-3 mb-8 text-xs" aria-label="مراحل">
        {(['انتخاب نوع کسب‌وکار', 'راه‌اندازی خودکار', 'آماده'] as const).map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const done = step > n;
          const active = step === n;
          return (
            <li key={label} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex items-center justify-center w-7 h-7 rounded-full border text-[11px] font-semibold',
                  done && 'bg-[var(--success)] border-[var(--success)] text-white',
                  active && 'border-[var(--color-brand-600)] text-[var(--color-brand-600)]',
                  !done && !active && 'border-[var(--border-primary)] text-[var(--text-tertiary)]',
                )}
              >
                {done ? <Check size={13} /> : n}
              </span>
              <span className={cn(active ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-tertiary)]')}>
                {label}
              </span>
              {i < 2 && <span className="w-8 h-px bg-[var(--border-primary)]" />}
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="mb-4 rounded-md border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {/* قدم ۱ */}
      {step === 1 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const selected = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    'text-start rounded-xl border p-4 transition-all',
                    selected
                      ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                      : 'border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--text-tertiary)]',
                  )}
                  aria-pressed={selected}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'shrink-0 w-10 h-10 rounded-lg flex items-center justify-center',
                        selected ? 'bg-[var(--color-brand-600)] text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]',
                      )}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)] mb-0.5">{t.title}</div>
                      <div className="text-xs text-[var(--text-secondary)] leading-5">{t.desc}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {chosen && (
            <p className="text-xs text-[var(--text-tertiary)] mb-4 text-center">{chosen.modeLabel} — هر زمان از پایین منو قابل تغییر است.</p>
          )}

          <div className="flex justify-center">
            <Button onClick={run} disabled={!type} iconEnd={<ArrowLeft size={15} />} size="lg">
              راه‌اندازی خودکار
            </Button>
          </div>
        </>
      )}

      {/* قدم ۲ */}
      {step === 2 && (
        <div className="text-center py-12">
          <Loader2 size={32} className="mx-auto animate-spin text-[var(--color-brand-600)] mb-4" />
          <p className="text-sm text-[var(--text-secondary)]">
            در حال آماده‌سازی سرفصل‌ها، انبار و تنظیمات…
          </p>
        </div>
      )}

      {/* قدم ۳ */}
      {step === 3 && result && (
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--success)]/10 text-[var(--success)] mb-4">
            <Check size={28} />
          </div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">همه‌چیز آماده است</h2>
          <ul className="inline-block text-start text-sm text-[var(--text-secondary)] space-y-1.5 mb-6">
            {result.chart_seeded && <li className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> سرفصل‌های استاندارد حسابداری ایران ساخته شد</li>}
            {result.warehouse_created && <li className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> انبار اصلی ساخته شد</li>}
            <li className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> {result.linked_accounts} تنظیم حسابداری به‌صورت خودکار وصل شد</li>
            <li className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> {result.ui_mode === 'simple' ? 'نمای ساده فعال شد' : 'نمای کامل فعال شد'}</li>
          </ul>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button onClick={() => { router.push(`/tenants/${tenantId}/store/invoices/sale/new`); router.refresh(); }} size="lg">
              اولین فاکتور را بزنید
            </Button>
            <Button variant="secondary" onClick={() => { router.push(`/tenants/${tenantId}/inventory/products/new`); router.refresh(); }}>
              افزودن کالا
            </Button>
            <Button variant="ghost" onClick={() => { router.push(`/tenants/${tenantId}`); router.refresh(); }}>
              رفتن به داشبورد
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
