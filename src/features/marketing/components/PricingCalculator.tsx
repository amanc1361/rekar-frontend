'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Info, Sparkles } from 'lucide-react';
import type { PublicModulePrice, PublicPeriod } from '@/features/marketing/publicCatalog';

type Props = { modules: PublicModulePrice[]; periods: PublicPeriod[]; vat: { enabled: boolean; rate_percent: string } };

const faDigits = (s: string | number) =>
  String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

/** ریال به تومان، با جداکننده‌ی فارسی */
const toman = (rial: number) =>
  faDigits(new Intl.NumberFormat('en-US').format(Math.floor(rial / 10)));

/**
 * PricingCalculator — کاربر ماژول‌های موردنیازش را تیک می‌زند و قیمت
 * واقعی را همان‌جا می‌بیند، بدون ثبت‌نام و بدون تماس.
 *
 * محاسبه سمت مرورگر انجام می‌شود تا با هر تیک بی‌درنگ به‌روز شود.
 * همان منطق موتور قیمت سرور: پیش‌نیازها بسته می‌شوند و ضریب دوره
 * روی جمع اعمال می‌گردد. هنگام خرید واقعی، سرور دوباره حساب می‌کند.
 */
export function PricingCalculator({ modules, periods, vat }: Props) {
  const withVAT = (amount: number) => vat.enabled ? Math.round(amount * (1 + Number(vat.rate_percent || 0) / 100)) : amount;
  const core = useMemo(() => modules.filter((m) => m.is_core), [modules]);
  const optional = useMemo(() => modules.filter((m) => !m.is_core), [modules]);

  const [picked, setPicked] = useState<string[]>([]);
  const [periodCode, setPeriodCode] = useState(
    periods.find((p) => p.code === 'monthly')?.code ?? periods[0]?.code ?? 'monthly',
  );

  // بستن بازگشتی پیش‌نیازها — همان کاری که سرور می‌کند
  const resolved = useMemo(() => {
    const byCode = new Map(modules.map((m) => [m.code, m]));
    const inCart = new Set<string>(core.map((m) => m.code));
    picked.forEach((c) => inCart.add(c));
    for (let i = 0; i < modules.length + 1; i++) {
      let changed = false;
      inCart.forEach((code) => {
        byCode.get(code)?.requires.forEach((req) => {
          if (!inCart.has(req)) {
            inCart.add(req);
            changed = true;
          }
        });
      });
      if (!changed) break;
    }
    return inCart;
  }, [picked, modules, core]);

  const period = periods.find((p) => p.code === periodCode);
  const months = period?.months ?? 1;
  const discount = Number(period?.discount_percent ?? 0);

  const monthlySum = useMemo(
    () =>
      modules
        .filter((m) => resolved.has(m.code))
        // همان قاعده‌ی سرور: قیمت ماهانه × (۱ − تخفیف ثابت ماژول)
        .reduce((s, m) => s + Number(m.monthly_price || 0) * (1 - Math.min(100, Number(m.discount_percent || 0)) / 100), 0),
    [resolved, modules],
  );

  // ضریب دوره از تخفیف بازسازی می‌شود: ماه × (۱ − تخفیف)
  const periodTotal = Math.round(monthlySum * months * (1 - discount / 100));
  const vatAmount = vat.enabled ? Math.round(periodTotal * Number(vat.rate_percent || 0) / 100) : 0;
  const finalTotal = periodTotal + vatAmount;
  const perMonth = months > 0 ? Math.round(finalTotal / months) : monthlySum;

  const toggle = (code: string) =>
    setPicked((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));

  const autoAdded = (code: string) => resolved.has(code) && !picked.includes(code);

  if (modules.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_22rem] gap-6">
      {/* انتخاب ماژول */}
      <div className="space-y-4">
        {core.length > 0 && (
          <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-4">
            <p className="mb-2 text-xs text-[var(--text-secondary)]">
              همیشه شامل است
            </p>
            <div className="flex flex-wrap gap-2">
              {core.map((m) => (
                <span
                  key={m.code}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-primary)] px-2.5 py-1 text-xs"
                >
                  <Check size={11} className="text-[var(--success)]" />
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {optional.map((m) => {
            const on = picked.includes(m.code);
            const auto = autoAdded(m.code);
            return (
              <button
                key={m.code}
                type="button"
                onClick={() => toggle(m.code)}
                className={[
                  'rounded-xl border p-4 text-start transition-all',
                  on
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                    : auto
                      ? 'border-dashed border-[var(--color-brand-600)]/50 bg-[var(--color-brand-500)]/5'
                      : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                  {on ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-600)]">
                      <Check size={11} className="text-white" />
                    </span>
                  ) : auto ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-[var(--color-brand-600)]">
                      <Sparkles size={9} />
                      پیش‌نیاز
                    </span>
                  ) : (
                    <span className="h-5 w-5 shrink-0 rounded-full border border-[var(--border-primary)]" />
                  )}
                </div>
                {m.description && (
                  <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                    {m.description}
                  </p>
                )}
                <div className="mt-2 text-sm tabular-nums text-[var(--text-secondary)]">
                  {toman(withVAT(Number(m.monthly_price)))}
                  <span className="text-xs text-[var(--text-secondary)]"> تومان / ماه</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* جمع */}
      <aside className="lg:sticky lg:top-24 h-fit rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-1.5">
          {periods.map((p) => (
            <button
              key={p.code}
              type="button"
              onClick={() => setPeriodCode(p.code)}
              className={[
                'rounded-lg border px-2.5 py-1 text-xs transition-colors',
                periodCode === p.code
                  ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
                  : 'border-[var(--border-primary)] text-[var(--text-secondary)]',
              ].join(' ')}
            >
              {p.name}
              {Number(p.discount_percent) > 0 && (
                <span
                  className={
                    periodCode === p.code
                      ? 'ms-1 text-[10px] text-white'
                      : 'ms-1 text-[10px] text-[var(--text-secondary)]'
                  }
                >
                  {faDigits(p.discount_percent)}٪−
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="text-3xl font-bold tabular-nums text-[var(--text-primary)]">
          {toman(finalTotal)}
          <span className="ms-1 text-sm font-normal text-[var(--text-secondary)]">تومان</span>
        </div>
        {months > 1 && (
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            برای {faDigits(months)} ماه — معادل ماهی {toman(perMonth)} تومان
          </p>
        )}
        {vat.enabled && (
          <div className="mt-3 space-y-1 text-xs text-[var(--text-secondary)]">
            <div className="flex justify-between"><span>قیمت قبل از مالیات</span><span>{toman(periodTotal)} تومان</span></div>
            <div className="flex justify-between"><span>مالیات ارزش افزوده ({faDigits(vat.rate_percent)}٪)</span><span>{toman(vatAmount)} تومان</span></div>
          </div>
        )}

        <div className="my-4 h-px bg-[var(--border-primary)]" />

        <p className="mb-2 text-xs text-[var(--text-secondary)]">
          {faDigits(resolved.size)} ماژول انتخاب شده
        </p>
        <div className="max-h-44 space-y-1 overflow-y-auto">
          {modules
            .filter((m) => resolved.has(m.code))
            .map((m) => (
              <div key={m.code} className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={
                    autoAdded(m.code)
                      ? 'text-[var(--color-brand-600)]'
                      : 'text-[var(--text-secondary)]'
                  }
                >
                  {m.name}
                  {autoAdded(m.code) && ' (پیش‌نیاز)'}
                </span>
                <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                  {toman(withVAT(Number(m.monthly_price)))}
                </span>
              </div>
            ))}
        </div>

        {optional.some((m) => autoAdded(m.code)) && (
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-[var(--text-secondary)]">
            <Info size={11} className="mt-0.5 shrink-0" />
            ماژول‌های نشان‌دار پیش‌نیاز انتخاب شما هستند و خودکار اضافه شدند.
          </p>
        )}

        <Link href="/register" className="mt-5 block">
          <span className="block rounded-xl bg-[var(--color-brand-600)] px-4 py-3 text-center text-sm font-medium text-white transition-opacity hover:opacity-90">
            شروع رایگان ۱۵ روزه
          </span>
        </Link>
        <p className="mt-2 text-center text-[10px] text-[var(--text-secondary)]">
          بدون نیاز به کارت بانکی — همه‌ی ماژول‌ها در دوره‌ی آزمایشی باز است
        </p>
      </aside>
    </div>
  );
}
