'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { Check, Info, Loader2, Lock, RefreshCw, Sparkles } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { moduleQuoteAction, purchaseModulesAction } from '@/features/subscription/actions';
import type { ModuleCatalogItem, ModuleQuoteResult } from '@/features/subscription/api';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { TERMS_VERSION } from '@/constants/terms';
import { PurchaseAgreement } from './PurchaseAgreement';

// قیمت‌ها در دیتابیس ریال‌اند؛ در رابط کاربری تومان نشان داده می‌شوند
const toman = (rial: string | number) => formatNumber(String(Math.floor(Number(rial || 0) / 10)));
const day = (iso: string | null) => (iso ? formatIsoJalali(iso.slice(0, 10)) : '');

type Period = { code: string; name: string; months: number; discount_percent: string };
export type OwnedModule = { code: string; expires_at: string | null; is_trial: boolean };

type Props = {
  tenantId: string;
  catalog: ModuleCatalogItem[];
  periods: Period[];
  /** ماژول‌های فعال شرکت با پایان طرح فعلی هر کدام — تمدید از همان تاریخ شروع می‌شود */
  owned: OwnedModule[];
  /** خرید و تمدید فقط برای مالک/مدیر (subscription:buy)؛ اعضا پرداختی ندارند */
  canBuy: boolean;
  vat: { enabled: boolean; rate_percent: string };
};

/**
 * ModuleStore — خرید و تمدید ماژول‌های شرکت.
 *
 * اشتراک مال شرکت است: مالک/مدیر می‌خرد و همه‌ی اعضای شرکت تا پایان طرح از ماژول استفاده می‌کنند.
 * ماژول فعال را می‌توان پیش از پایان تمدید کرد؛ دوره‌ی تازه از پایان طرح فعلی شروع می‌شود.
 * پیش‌نیازها خودکار اضافه و شفاف نشان داده می‌شوند.
 */
export function ModuleStore({ tenantId, catalog, periods, owned, canBuy, vat }: Props) {
  const priceWithVAT = (amount: string | number) => vat.enabled
    ? Math.round(Number(amount || 0) * (1 + Number(vat.rate_percent || 0) / 100))
    : Number(amount || 0);
  const [selected, setSelected] = useState<string[]>([]);
  // دوره‌ها از کوتاه به بلند (در RTL «ماهانه» نخستین از راست)؛ پیش‌فرض ماهانه
  const sortedPeriods = [...periods].sort((a, b) => a.months - b.months);
  const [periodCode, setPeriodCode] = useState(() => sortedPeriods.find((p) => p.code === 'monthly')?.code ?? sortedPeriods[0]?.code ?? 'monthly');
  const activePeriod = sortedPeriods.find((p) => p.code === periodCode);
  const [quote, setQuote] = useState<ModuleQuoteResult | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [pending, start] = useTransition();
  const ownedBy = new Map(owned.map((o) => [o.code, o]));

  useEffect(() => {
    if (!canBuy || selected.length === 0) {
      setQuote(null);
      return;
    }
    let alive = true;
    setQuoting(true);
    setQuote(null);
    setError(null);
    moduleQuoteAction(tenantId, { module_codes: selected, period_code: periodCode })
      .then((r) => {
        if (!alive) return;
        if (r.status === 'success') setQuote(r.data);
        else setError(r.message);
      })
      .finally(() => alive && setQuoting(false));
    return () => {
      alive = false;
    };
  }, [selected, periodCode, tenantId, canBuy]);

  const toggle = (code: string) =>
    setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));

  const checkout = () =>
    start(async () => {
      setError(null);
      const r = await purchaseModulesAction(tenantId, { module_codes: selected, period_code: periodCode }, acceptedTerms ? TERMS_VERSION : '');
      if (r.status === 'success') window.location.href = r.data.redirect_url;
      else setError(r.message);
    });

  const autoCodes = new Set((quote?.lines ?? []).filter((l) => l.auto_added).map((l) => l.module_code));

  return (
    <div className="space-y-6">
      {ownedBy.has('RETAIL') && <Link href={`/retail/${tenantId}`} className="inline-flex rounded-lg bg-[var(--color-brand-600)] px-4 py-2 text-sm text-white">ورود به نسخه فروشگاهی</Link>}
      {!canBuy && (
        <Alert variant="info">
          خرید و تمدید اشتراک توسط مالک یا مدیر شرکت انجام می‌شود. تا زمانی که طرح شرکت فعال است، همه‌ی اعضا از ماژول‌های آن استفاده می‌کنند.
        </Alert>
      )}

      {canBuy && (
        <div className="flex flex-wrap items-center gap-2">
          {sortedPeriods.map((p) => (
            <button
              key={p.code}
              type="button"
              onClick={() => setPeriodCode(p.code)}
              className={cn(
                'rounded-xl border px-4 py-2 text-sm transition-colors',
                periodCode === p.code
                  ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
                  : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
              )}
            >
              {p.name}
              {Number(p.discount_percent) > 0 && (
                <span className={cn('ms-1.5 text-[11px]', periodCode === p.code ? 'text-white/80' : 'text-[var(--success)]')}>
                  {toFa(p.discount_percent)}٪ تخفیف
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className={cn('grid grid-cols-1 gap-6', canBuy && 'lg:grid-cols-[1fr_20rem]')}>
        {/* ماژول‌ها: ماژول فعال هم قابل انتخاب است (تمدید) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 h-fit">
          {catalog.map((m) => {
            const own = ownedBy.get(m.code);
            const picked = selected.includes(m.code);
            const auto = autoCodes.has(m.code) && !picked;
            const discount = Number(m.discount_percent || 0);
            return (
              <button
                key={m.code}
                type="button"
                disabled={!canBuy}
                onClick={() => toggle(m.code)}
                className={cn(
                  'rounded-xl border p-4 text-start transition-all disabled:cursor-default',
                  picked
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                    : auto
                      ? 'border-dashed border-[var(--color-brand-600)]/60 bg-[var(--color-brand-500)]/5'
                      : 'border-[var(--border-primary)] enabled:hover:border-[var(--text-tertiary)]',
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
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums text-[var(--text-secondary)]">
                  <span>
                    {toman(priceWithVAT(m.monthly_price))}
                    <span className="text-xs text-[var(--text-tertiary)]"> تومان / ماه{vat.enabled ? ' با مالیات' : ''}</span>
                  </span>
                  {discount > 0 && <span className="text-xs text-[var(--success)]">{toFa(m.discount_percent)}٪ تخفیف</span>}
                </div>
                {own && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--success)]/10 px-2 py-0.5 text-[11px] text-[var(--success)]">
                    <Check size={10} />
                    {own.is_trial ? 'آزمایشی' : 'فعال'}
                    {own.expires_at ? ` تا ${day(own.expires_at)}` : ''}
                    {picked && own.expires_at && <> — تمدید از {day(own.expires_at)}</>}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* سبد — فقط مالک/مدیر */}
        {canBuy && (
          <aside className="lg:sticky lg:top-4 h-fit rounded-xl border border-[var(--border-primary)] p-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">سبد خرید / تمدید</h2>
            {activePeriod && (
              <p className="mb-3 mt-1 text-xs text-[var(--text-secondary)]">
                طرح زمانی: <span className="font-semibold text-[var(--text-primary)]">{activePeriod.name}</span>
                {Number(activePeriod.discount_percent) > 0 && (
                  <span className="ms-1.5 text-[var(--success)]">({toFa(activePeriod.discount_percent)}٪ تخفیف)</span>
                )}
              </p>
            )}
            {selected.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-tertiary)]">ماژول‌های موردنیاز یا ماژول‌هایی که تمدید می‌کنید را انتخاب کنید</p>
            ) : quoting && !quote ? (
              <div className="py-6 text-center">
                <Loader2 size={16} className="mx-auto animate-spin text-[var(--text-tertiary)]" />
              </div>
            ) : quote ? (
              <>
                {quote.lines.some((l) => l.auto_added) && (
                  <Alert variant="info" className="mb-3 text-[11px]">
                    <Info size={11} className="inline" /> ماژول‌های نشان‌دار پیش‌نیاز انتخاب شما هستند و خودکار اضافه شدند.
                  </Alert>
                )}
                <div className="space-y-1.5">
                  {quote.lines.map((l) => {
                    const own = ownedBy.get(l.module_code);
                    return (
                      <div key={l.module_code} className="flex items-center justify-between gap-2 text-sm">
                        <span className={cn('min-w-0 truncate', l.auto_added ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-primary)]')}>
                          {l.module_name}
                          {own && !l.auto_added && (
                            <span className="ms-1 inline-flex items-center gap-0.5 text-[10px] text-[var(--text-tertiary)]">
                              <RefreshCw size={9} /> تمدید
                            </span>
                          )}
                          {l.auto_added && <span className="text-[10px]"> (پیش‌نیاز)</span>}
                          {l.auto_added && l.covered && <span className="ms-1 text-[10px] text-[var(--success)]">پوشش کافی؛ بدون هزینه</span>}
                          {l.auto_added && !l.covered && l.existing_until && l.grant_until && (
                            <span className="ms-1 text-[10px] text-[var(--text-tertiary)]">تکمیل پوشش تا {day(l.grant_until)}؛ فقط بازهٔ باقی‌مانده</span>
                          )}
                          {Number(l.module_discount) > 0 && (
                            <span className="ms-1 text-[10px] text-[var(--success)]">{toFa(l.module_discount)}٪−</span>
                          )}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">{toman(l.line_total)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 border-t border-[var(--border-primary)] pt-3">
                  {quote.vat_enabled && Number(quote.vat_amount) > 0 && (
                    <>
                      <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                        <span>جمع قبل از مالیات</span><span>{toman(quote.subtotal)} تومان</span>
                      </div>
                      <div className="mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
                        <span>مالیات بر ارزش افزوده ({toFa(quote.vat_rate_percent)}٪)</span><span>{toman(quote.vat_amount)} تومان</span>
                      </div>
                    </>
                  )}
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">مبلغ قابل پرداخت</span>
                    <span className="text-lg font-bold tabular-nums text-[var(--color-brand-600)]">{toman(quote.total)}</span>
                  </div>
                  {quote.months > 1 && (
                    <p className="mt-0.5 text-end text-[11px] text-[var(--text-tertiary)]">معادل ماهی {toman(quote.monthly_equivalent)} تومان</p>
                  )}
                </div>
                {vat.enabled && <p className="mt-2 text-center text-[10px] text-[var(--text-tertiary)]">قیمت نهایی شامل {toFa(vat.rate_percent)}٪ مالیات بر ارزش افزوده است.</p>}
                {error && (
                  <Alert variant="danger" className="mt-3 text-xs">
                    {error}
                  </Alert>
                )}
                <PurchaseAgreement accepted={acceptedTerms} onChange={setAcceptedTerms} />
                <Button onClick={checkout} disabled={!acceptedTerms || quoting || Number(quote.total) <= 0} loading={pending} className="mt-4 w-full">
                  <Lock size={14} />
                  <span className="ms-1">پرداخت و فعال‌سازی</span>
                </Button>
                <p className="mt-2 text-center text-[10px] leading-4 text-[var(--text-tertiary)]">
                  ماژول جدید بلافاصله پس از پرداخت فعال می‌شود؛ تمدید ماژول فعال از پایان طرح فعلی آن شروع می‌شود.
                </p>
              </>
            ) : null}
            {error && !quote && <Alert variant="danger" className="mt-3 text-xs">{error}</Alert>}
          </aside>
        )}
      </div>
    </div>
  );
}
