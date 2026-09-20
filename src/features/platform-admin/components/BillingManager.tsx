'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2, Save, TrendingDown } from 'lucide-react';
import {
  updateModulePriceAction,
  updateBillingPeriodAction,
} from '@/features/platform-admin/actions';
import type { BillingPeriodItem, ModulePrice } from '@/features/platform-admin/types';

type Props = { modules: ModulePrice[]; periods: BillingPeriodItem[] };

const fa = (v: string | number) => Number(v || 0).toLocaleString('fa-IR');
const digits = (v: string) => v.replace(/[^\d]/g, '');

/** ریال ذخیره‌شده → تومان برای نمایش */
const toToman = (rial: string) => (rial ? String(Math.floor(Number(rial) / 10)) : '');
/** تومان واردشده → ریال برای ذخیره */
const toRial = (toman: string) => (toman ? String(Number(toman) * 10) : '');

/**
 * BillingManager — قیمت ماژول‌ها و ضریب دوره‌ها.
 *
 * قیمت‌ها به تومان وارد و نمایش داده می‌شوند؛ در دیتابیس به ریال ذخیره
 * می‌شوند (×۱۰) چون واحد رسمی حسابداری ریال است و درگاه پرداخت هم ریال
 * می‌گیرد. معادل سالانه‌ی هر ماژول زیر فیلد نشان
 * داده می‌شود تا مدیر بدون ماشین‌حساب بفهمد مشتری سالانه چقدر می‌پردازد.
 */
export function BillingManager({ modules, periods }: Props) {
  return (
    <div className="space-y-8">
      <ModulesTable modules={modules} periods={periods} />
      <PeriodsTable periods={periods} />
    </div>
  );
}

// ── ماژول‌ها ──────────────────────────────────────────────────────

function ModulesTable({ modules, periods }: Props) {
  const annual = periods.find((p) => p.code === 'annual');
  const annualFactor = Number(annual?.price_factor ?? 12);

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-[var(--text-primary)]">ماژول‌ها</h2>
      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr>
              <th className="px-3 py-2.5 text-start font-medium">ماژول</th>
              <th className="px-3 py-2.5 text-start font-medium">ماهانه (تومان)</th>
              <th className="px-3 py-2.5 text-start font-medium">دائمی (تومان)</th>
              <th className="px-3 py-2.5 text-start font-medium">پشتیبانی سالانه</th>
              <th className="px-3 py-2.5 text-center font-medium">هسته</th>
              <th className="px-3 py-2.5 text-center font-medium">فروختنی</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {modules.map((m) => (
              <ModuleRow key={m.code} module={m} annualFactor={annualFactor} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-[var(--text-tertiary)]">
        ماژول هسته اجباری است و مشتری نمی‌تواند از سبد حذفش کند. «فروختنی» را
        برای ماژول در حال توسعه خاموش کنید تا در فهرست خرید نیاید.
      </p>
    </section>
  );
}

function ModuleRow({ module: m, annualFactor }: { module: ModulePrice; annualFactor: number }) {
  const [monthly, setMonthly] = useState(toToman(m.monthly_price ?? '0'));
  const [lifetime, setLifetime] = useState(toToman(m.lifetime_price ?? ''));
  const [support, setSupport] = useState(toToman(m.annual_support_fee ?? ''));
  const [isCore, setIsCore] = useState(m.is_core);
  const [purchasable, setPurchasable] = useState(m.is_purchasable);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dirty =
    monthly !== toToman(m.monthly_price ?? '0') ||
    lifetime !== toToman(m.lifetime_price ?? '') ||
    support !== toToman(m.annual_support_fee ?? '') ||
    isCore !== m.is_core ||
    purchasable !== m.is_purchasable;

  const save = () => {
    setError(null);
    start(async () => {
      const r = await updateModulePriceAction(m.code, {
        monthly_price: toRial(monthly) || '0',
        lifetime_price: lifetime ? toRial(lifetime) : null,
        annual_support_fee: support ? toRial(support) : null,
        is_core: isCore,
        is_purchasable: purchasable,
      });
      if (r.status === 'success') {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        setError(r.message);
      }
    });
  };

  const annualEquivalent = Math.round(Number(monthly || 0) * annualFactor);

  return (
    <tr className="border-t border-[var(--border-primary)]">
      <td className="px-3 py-2.5">
        <div className="font-medium text-[var(--text-primary)]">{m.name}</div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]">
          <span className="font-mono">{m.code}</span>
          {m.requires.length > 0 && <span>· نیاز به {m.requires.join('، ')}</span>}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <input
          value={monthly}
          onChange={(e) => setMonthly(digits(e.target.value))}
          dir="ltr"
          inputMode="numeric"
          className="h-9 w-28 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
        />
        {Number(monthly) > 0 && (
          <div className="mt-0.5 text-[10px] text-[var(--text-tertiary)]">
            سالانه ≈ {fa(annualEquivalent)}
          </div>
        )}
      </td>
      <td className="px-3 py-2.5">
        <input
          value={lifetime}
          onChange={(e) => setLifetime(digits(e.target.value))}
          dir="ltr"
          inputMode="numeric"
          placeholder="ندارد"
          className="h-9 w-28 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
        />
      </td>
      <td className="px-3 py-2.5">
        <input
          value={support}
          onChange={(e) => setSupport(digits(e.target.value))}
          dir="ltr"
          inputMode="numeric"
          placeholder="ندارد"
          className="h-9 w-28 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
        />
      </td>
      <td className="px-3 py-2.5 text-center">
        <input type="checkbox" checked={isCore} onChange={(e) => setIsCore(e.target.checked)} />
      </td>
      <td className="px-3 py-2.5 text-center">
        <input type="checkbox" checked={purchasable} onChange={(e) => setPurchasable(e.target.checked)} />
      </td>
      <td className="px-3 py-2.5">
        {error ? (
          <span className="text-[11px] text-[var(--danger)]">{error}</span>
        ) : saved ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--success)]">
            <Check size={12} /> ذخیره شد
          </span>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={!dirty || pending}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-primary)] px-2.5 py-1 text-xs disabled:opacity-40"
          >
            {pending ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            ذخیره
          </button>
        )}
      </td>
    </tr>
  );
}

// ── دوره‌ها ───────────────────────────────────────────────────────

function PeriodsTable({ periods }: { periods: BillingPeriodItem[] }) {
  return (
    <section>
      <h2 className="mb-1 text-lg font-semibold text-[var(--text-primary)]">دوره‌های صورتحساب</h2>
      <p className="mb-3 text-sm text-[var(--text-secondary)]">
        ضریب یعنی قیمت ماهانه در چند ضرب شود. ضریب کمتر از تعداد ماه، تخفیف
        پیش‌پرداخت است — مثلاً ۱۰٫۲ برای دوازده ماه یعنی ۱۵٪ تخفیف.
      </p>
      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr>
              <th className="px-3 py-2.5 text-start font-medium">دوره</th>
              <th className="px-3 py-2.5 text-start font-medium">ماه</th>
              <th className="px-3 py-2.5 text-start font-medium">ضریب</th>
              <th className="px-3 py-2.5 text-start font-medium">تخفیف</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <PeriodRow key={p.code} period={p} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PeriodRow({ period: p }: { period: BillingPeriodItem }) {
  const [factor, setFactor] = useState(p.price_factor);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const discount = (() => {
    const f = Number(factor || 0);
    if (!p.months || f <= 0 || f >= p.months) return 0;
    return Math.round(((p.months - f) / p.months) * 100);
  })();

  const save = () =>
    start(async () => {
      const r = await updateBillingPeriodAction(p.code, {
        name: p.name,
        months: p.months,
        price_factor: factor,
        sort_order: 0,
      });
      if (r.status === 'success') {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });

  return (
    <tr className="border-t border-[var(--border-primary)]">
      <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">{p.name}</td>
      <td className="px-3 py-2.5 tabular-nums">{fa(p.months)}</td>
      <td className="px-3 py-2.5">
        <input
          value={factor}
          onChange={(e) => setFactor(e.target.value.replace(/[^\d.]/g, ''))}
          dir="ltr"
          className="h-9 w-20 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
        />
      </td>
      <td className="px-3 py-2.5">
        {discount > 0 ? (
          <span className="inline-flex items-center gap-1 text-[var(--success)]">
            <TrendingDown size={12} />
            {fa(discount)}٪
          </span>
        ) : (
          <span className="text-[var(--text-tertiary)]">—</span>
        )}
      </td>
      <td className="px-3 py-2.5">
        {saved ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--success)]">
            <Check size={12} /> ذخیره شد
          </span>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={factor === p.price_factor || pending}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-primary)] px-2.5 py-1 text-xs disabled:opacity-40"
          >
            {pending ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            ذخیره
          </button>
        )}
      </td>
    </tr>
  );
}
