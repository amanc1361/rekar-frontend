'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { Check, Info, Loader2, ShoppingCart, Sparkles } from 'lucide-react';
import {
  billingCatalogAction,
  billingQuoteAction,
  grantModulesAction,
} from '@/features/platform-admin/actions';
import type { BillingPeriodItem, BillingQuote, ModulePrice } from '@/features/platform-admin/types';

// قیمت‌ها در دیتابیس ریال‌اند؛ در رابط کاربری تومان نشان داده می‌شوند
const fa = (v: string | number) => Math.floor(Number(v || 0) / 10).toLocaleString('fa-IR');

type Props = {
  tenantId: string;
  /** ماژول‌هایی که این شرکت الان دارد */
  activeModules?: string[];
  onGranted?: () => void;
};

/**
 * ModuleGrantPanel — اعطای ماژول به یک شرکت از پنل ادمین.
 *
 * وقتی مشتری تماس می‌گیرد و پول واریز می‌کند، پشتیبان اینجا ماژول‌ها را
 * انتخاب و فعال می‌کند. پیش‌نیازها خودکار اضافه می‌شوند و با نشان
 * «خودکار» مشخص‌اند تا پشتیبان بداند چرا در سبد هستند.
 */
export function ModuleGrantPanel({ tenantId, activeModules = [], onGranted }: Props) {
  const [modules, setModules] = useState<ModulePrice[]>([]);
  const [periods, setPeriods] = useState<BillingPeriodItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [periodCode, setPeriodCode] = useState('annual');
  const [quote, setQuote] = useState<BillingQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    billingCatalogAction()
      .then((r) => {
        if (r.status === 'success') {
          setModules(r.data.modules);
          setPeriods(r.data.periods);
        } else setError(r.message);
      })
      .finally(() => setLoading(false));
  }, []);

  // هر تغییر در سبد → محاسبه‌ی قیمت از سرور (همان موتوری که خرید مشتری
  // استفاده می‌کند، تا عدد پنل و عدد مشتری یکی باشد)
  useEffect(() => {
    if (selected.length === 0) { setQuote(null); return; }
    let alive = true;
    setQuote(null);
    setError(null);
    billingQuoteAction({
      module_codes: selected,
      period_code: periodCode,
    }).then((r) => {
      if (!alive) return;
      if (r.status === 'success') setQuote(r.data);
      else setError(r.message);
    });
    return () => { alive = false; };
  }, [selected, periodCode]);

  const toggle = (code: string) =>
    setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));

  const grant = () =>
    start(async () => {
      setError(null);
      const r = await grantModulesAction(tenantId, {
        module_codes: selected,
        period_code: periodCode,
      });
      if (r.status === 'success') {
        setDone(true);
        setSelected([]);
        setQuote(null);
        onGranted?.();
        setTimeout(() => setDone(false), 3000);
      } else setError(r.message);
    });

  if (loading) {
    return (
      <div className="py-8 text-center">
        <Loader2 size={18} className="mx-auto animate-spin text-[var(--text-tertiary)]" />
      </div>
    );
  }

  const autoCodes = new Set((quote?.lines ?? []).filter((l) => l.auto_added).map((l) => l.module_code));

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-primary)] p-4">
      <div className="flex items-center gap-2">
        <ShoppingCart size={16} className="text-[var(--color-brand-600)]" />
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">اعطای اشتراک ماژول جدید</h2>
      </div>

      <p className="text-xs text-[var(--text-secondary)]">برای تمدید یا کاهش مدت ماژول‌های موجود، تاریخ پایان را در بخش بالا تغییر دهید. «نسخه فروشگاهی (RETAIL)» اختیاری است و فقط با انتخاب و فعال‌سازی برای همین شرکت اعطا می‌شود.</p>
      <Link href="/platform-admin/modules?tab=pricing#module-price-RETAIL" className="text-xs text-[var(--color-brand-600)] hover:underline">تنظیم قیمت نسخه فروشگاهی و سایر ماژول‌ها</Link>
      {/* انتخاب ماژول */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {modules.filter((m) => m.is_purchasable).map((m) => {
          const has = activeModules.includes(m.code);
          const picked = selected.includes(m.code);
          const auto = autoCodes.has(m.code);
          return (
            <button
              key={m.code}
              type="button"
              onClick={() => toggle(m.code)}
              disabled={has || pending}
              title={has ? 'تاریخ اشتراک این ماژول را در بخش بالا تغییر دهید' : undefined}
              className={`rounded-lg border p-2.5 text-start transition-colors disabled:opacity-60 ${
                picked
                  ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5'
                  : auto
                    ? 'border-dashed border-[var(--color-brand-600)]/50 bg-[var(--color-brand-500)]/5'
                    : 'border-[var(--border-primary)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">{m.name}</span>
                {has && (
                  <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] bg-[var(--success)]/10 text-[var(--success)]">
                    فعال
                  </span>
                )}
                {auto && !picked && (
                  <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] text-[var(--color-brand-600)]">
                    <Sparkles size={9} /> خودکار
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[var(--text-tertiary)]" dir="ltr">{m.code}</span>
              <div className="mt-0.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {`${fa(m.monthly_price)} تومان / ماه`}{Number(m.discount_percent) > 0 && ` · ${fa(m.discount_percent)}٪ تخفیف`}
              </div>
            </button>
          );
        })}
      </div>

      {/* دوره */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[var(--text-secondary)]">دوره:</span>
        {periods.map((p) => (
          <button
            key={p.code}
            type="button"
            onClick={() => setPeriodCode(p.code)}
            className={`rounded-lg border px-3 py-1.5 text-xs ${periodCode === p.code ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]' : 'border-[var(--border-primary)]'}`}
          >
            {p.name}
            {Number(p.discount_percent) > 0 && (
              <span className="ms-1 text-[10px] text-[var(--success)]">{fa(p.discount_percent)}٪−</span>
            )}
          </button>
        ))}
      </div>

      {/* خلاصه‌ی قیمت */}
      {quote && (
        <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-sm">
          {quote.lines.some((l) => l.auto_added) && (
            <p className="mb-2 flex items-start gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <Info size={11} className="mt-0.5 shrink-0" />
              ماژول‌های نشان‌دار پیش‌نیاز انتخاب شما هستند و خودکار اضافه شدند.
            </p>
          )}
          <div className="space-y-1">
            {quote.lines.map((l) => (
              <div key={l.module_code} className="flex items-center justify-between text-xs">
                <span className={l.auto_added ? 'text-[var(--color-brand-600)]' : ''}>
                  {l.module_name}
                  {l.auto_added && ' (خودکار)'}
                </span>
                <span className="tabular-nums">{fa(l.line_total)}</span>
              </div>
            ))}
          </div>
          {quote.vat_enabled && Number(quote.vat_amount) > 0 && (
            <div className="mt-2 space-y-1 border-t border-[var(--border-primary)] pt-2 text-xs text-[var(--text-secondary)]">
              <div className="flex justify-between"><span>جمع قبل از مالیات</span><span>{fa(quote.subtotal)} تومان</span></div>
              <div className="flex justify-between"><span>مالیات ارزش افزوده ({fa(quote.vat_rate_percent)}٪)</span><span>{fa(quote.vat_amount)} تومان</span></div>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between border-t border-[var(--border-primary)] pt-2 font-semibold">
            <span>
              مبلغ نهایی
              {quote.months > 1 && (
                <span className="ms-1.5 text-[11px] font-normal text-[var(--text-tertiary)]">
                  (ماهی {fa(quote.monthly_equivalent)})
                </span>
              )}
            </span>
            <span className="tabular-nums text-[var(--color-brand-600)]">{fa(quote.total)} تومان</span>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {done && (
        <p className="inline-flex items-center gap-1 text-sm text-[var(--success)]">
          <Check size={14} /> ماژول‌ها فعال شدند
        </p>
      )}

      <button
        type="button"
        onClick={grant}
        disabled={selected.length === 0 || !quote || pending}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        فعال‌سازی برای این شرکت
      </button>
    </div>
  );
}
