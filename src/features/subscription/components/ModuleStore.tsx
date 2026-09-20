'use client';

import { useEffect, useState, useTransition } from 'react';
import { Check, Info, Loader2, Lock, Sparkles } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { moduleQuoteAction, purchaseModulesAction } from '@/features/subscription/actions';
import type { ModuleCatalogItem, ModuleQuoteResult } from '@/features/subscription/api';
import { cn, formatNumber, toFa } from '@/lib/utils';

// قیمت‌ها در دیتابیس ریال‌اند؛ در رابط کاربری تومان نشان داده می‌شوند
const toman = (rial: string | number) => formatNumber(String(Math.floor(Number(rial || 0) / 10)));

type Period = { code: string; name: string; months: number; discount_percent: string };

type Props = {
  tenantId: string;
  catalog: ModuleCatalogItem[];
  periods: Period[];
  /** ماژول‌هایی که این شرکت الان دارد — دوباره خریده نمی‌شوند */
  activeModules: string[];
};

/**
 * ModuleStore — فروشگاه ماژول برای مشتری.
 *
 * مشتری ماژول‌های دلخواهش را انتخاب می‌کند و قیمت زنده می‌بیند.
 * پیش‌نیازها خودکار اضافه می‌شوند و شفاف نشان داده می‌شوند — به‌جای
 * پیام «اول باید X را بخرید» که خرید را متوقف می‌کند.
 */
export function ModuleStore({ tenantId, catalog, periods, activeModules }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [periodCode, setPeriodCode] = useState('annual');
  const [lifetime, setLifetime] = useState(false);
  const [withSupport, setWithSupport] = useState(true);
  const [quote, setQuote] = useState<ModuleQuoteResult | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (selected.length === 0) {
      setQuote(null);
      return;
    }
    let alive = true;
    setQuoting(true);
    moduleQuoteAction(tenantId, {
      module_codes: selected,
      period_code: lifetime ? undefined : periodCode,
      lifetime,
      with_support: withSupport,
    })
      .then((r) => {
        if (!alive) return;
        if (r.status === 'success') setQuote(r.data);
        else setError(r.message);
      })
      .finally(() => alive && setQuoting(false));
    return () => {
      alive = false;
    };
  }, [selected, periodCode, lifetime, withSupport, tenantId]);

  const toggle = (code: string) =>
    setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));

  const checkout = () =>
    start(async () => {
      setError(null);
      const r = await purchaseModulesAction(tenantId, {
        module_codes: selected,
        period_code: lifetime ? undefined : periodCode,
        lifetime,
        with_support: withSupport,
      });
      if (r.status === 'success') {
        window.location.href = r.data.redirect_url;
      } else {
        setError(r.message);
      }
    });

  const autoCodes = new Set((quote?.lines ?? []).filter((l) => l.auto_added).map((l) => l.module_code));
  const buyable = catalog.filter((m) => !activeModules.includes(m.code));
  const owned = catalog.filter((m) => activeModules.includes(m.code));

  return (
    <div className="space-y-6">
      {/* دوره */}
      <div className="flex flex-wrap items-center gap-2">
        {periods.map((p) => (
          <button
            key={p.code}
            type="button"
            onClick={() => {
              setLifetime(false);
              setPeriodCode(p.code);
            }}
            className={cn(
              'rounded-xl border px-4 py-2 text-sm transition-colors',
              !lifetime && periodCode === p.code
                ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
                : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
            )}
          >
            {p.name}
            {Number(p.discount_percent) > 0 && (
              <span
                className={cn(
                  'ms-1.5 text-[11px]',
                  !lifetime && periodCode === p.code ? 'text-white/80' : 'text-[var(--success)]',
                )}
              >
                {toFa(p.discount_percent)}٪ تخفیف
              </span>
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setLifetime(true)}
          className={cn(
            'rounded-xl border px-4 py-2 text-sm transition-colors',
            lifetime
              ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
              : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
          )}
        >
          خرید دائمی
        </button>
      </div>

      {lifetime && (
        <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={withSupport}
            onChange={(e) => setWithSupport(e.target.checked)}
          />
          پشتیبانی و به‌روزرسانی یک‌ساله
          <span className="text-xs text-[var(--text-tertiary)]">
            (اختیاری — بدون آن نرم‌افزار کار می‌کند ولی به‌روزرسانی نمی‌گیرد)
          </span>
        </label>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_20rem] gap-6">
        {/* ماژول‌ها */}
        <div className="space-y-3">
          {buyable.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {buyable.map((m) => {
                const picked = selected.includes(m.code);
                const auto = autoCodes.has(m.code) && !picked;
                const price = lifetime ? m.lifetime_price : m.monthly_price;
                const unavailable = lifetime && !m.lifetime_price;

                return (
                  <button
                    key={m.code}
                    type="button"
                    disabled={unavailable}
                    onClick={() => toggle(m.code)}
                    className={cn(
                      'rounded-xl border p-4 text-start transition-all disabled:opacity-40',
                      picked
                        ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                        : auto
                          ? 'border-dashed border-[var(--color-brand-600)]/60 bg-[var(--color-brand-500)]/5'
                          : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                      {picked && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-600)]">
                          <Check size={11} className="text-white" />
                        </span>
                      )}
                      {auto && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-[var(--color-brand-600)]">
                          <Sparkles size={9} />
                          پیش‌نیاز
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">{m.description}</p>
                    <div className="mt-2 text-sm tabular-nums text-[var(--text-secondary)]">
                      {unavailable ? (
                        <span className="text-xs">دائمی موجود نیست</span>
                      ) : (
                        <>
                          {toman(price ?? '0')}
                          <span className="text-xs text-[var(--text-tertiary)]">
                            {lifetime ? ' تومان' : ' تومان / ماه'}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {owned.length > 0 && (
            <div className="rounded-xl border border-[var(--border-primary)] p-3">
              <p className="mb-2 text-xs text-[var(--text-tertiary)]">ماژول‌های فعال شما</p>
              <div className="flex flex-wrap gap-2">
                {owned.map((m) => (
                  <span
                    key={m.code}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--success)]/10 px-2.5 py-1 text-xs text-[var(--success)]"
                  >
                    <Check size={11} />
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* سبد */}
        <aside className="lg:sticky lg:top-4 h-fit rounded-xl border border-[var(--border-primary)] p-4">
          <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">سبد خرید</h2>

          {selected.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--text-tertiary)]">
              ماژول‌های موردنیازتان را انتخاب کنید
            </p>
          ) : quoting && !quote ? (
            <div className="py-6 text-center">
              <Loader2 size={16} className="mx-auto animate-spin text-[var(--text-tertiary)]" />
            </div>
          ) : quote ? (
            <>
              {quote.lines.some((l) => l.auto_added) && (
                <Alert variant="info" className="mb-3 text-[11px]">
                  <Info size={11} className="inline" /> ماژول‌های نشان‌دار پیش‌نیاز انتخاب شما
                  هستند و خودکار اضافه شدند.
                </Alert>
              )}

              <div className="space-y-1.5">
                {quote.lines.map((l) => (
                  <div key={l.module_code} className="flex items-center justify-between gap-2 text-sm">
                    <span
                      className={cn(
                        'min-w-0 truncate',
                        l.auto_added ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-primary)]',
                      )}
                    >
                      {l.module_name}
                      {l.auto_added && <span className="text-[10px]"> (پیش‌نیاز)</span>}
                    </span>
                    <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                      {toman(l.line_total)}
                    </span>
                  </div>
                ))}
              </div>

              {Number(quote.support_total) > 0 && (
                <div className="mt-2 flex items-center justify-between border-t border-[var(--border-primary)] pt-2 text-sm">
                  <span className="text-[var(--text-secondary)]">پشتیبانی یک‌ساله</span>
                  <span className="tabular-nums">{toman(quote.support_total)}</span>
                </div>
              )}

              <div className="mt-3 border-t border-[var(--border-primary)] pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">جمع</span>
                  <span className="text-lg font-bold tabular-nums text-[var(--color-brand-600)]">
                    {toman(quote.total)}
                  </span>
                </div>
                {!quote.lifetime && quote.months > 1 && (
                  <p className="mt-0.5 text-end text-[11px] text-[var(--text-tertiary)]">
                    معادل ماهی {toman(quote.monthly_equivalent)} تومان
                  </p>
                )}
              </div>

              {error && (
                <Alert variant="danger" className="mt-3 text-xs">
                  {error}
                </Alert>
              )}

              <Button onClick={checkout} loading={pending} className="mt-4 w-full">
                <Lock size={14} />
                <span className="ms-1">پرداخت و فعال‌سازی</span>
              </Button>
              <p className="mt-2 text-center text-[10px] text-[var(--text-tertiary)]">
                پس از پرداخت موفق، ماژول‌ها بلافاصله فعال می‌شوند
              </p>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
