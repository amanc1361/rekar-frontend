'use client';

import { useMemo, useState, useTransition } from 'react';
import { RotateCcw, Save, TrendingDown } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import {
  updateModulePriceAction,
  updateBillingPeriodAction,
} from '@/features/platform-admin/actions';
import { toEn, toFa } from '@/lib/utils';
import type { BillingPeriodItem, ModulePrice } from '@/features/platform-admin/types';

type Props = { modules: ModulePrice[]; periods: BillingPeriodItem[] };

const fa = (v: string | number) => Number(v || 0).toLocaleString('fa-IR');

/** ریال ذخیره‌شده → تومان برای نمایش */
const toToman = (rial: string) => (rial ? String(Math.floor(Number(rial) / 10)) : '');
/** تومان واردشده → ریال برای ذخیره */
const toRial = (toman: string) => (toman ? String(Number(toman) * 10) : '');

/** ورودی مبلغ فقط عدد صحیح — MoneyInput اعشار هم می‌پذیرد */
const intOnly = (v: string) => v.replace(/\./g, '').replace(/^0+(?=\d)/, '');

type ModuleDraft = {
  monthly: string;
  lifetime: string;
  support: string;
  isCore: boolean;
  purchasable: boolean;
};

function moduleDraft(m: ModulePrice): ModuleDraft {
  return {
    monthly: toToman(m.monthly_price ?? '0'),
    lifetime: toToman(m.lifetime_price ?? ''),
    support: toToman(m.annual_support_fee ?? ''),
    isCore: m.is_core,
    purchasable: m.is_purchasable,
  };
}

function moduleDirty(d: ModuleDraft, m: ModulePrice) {
  const o = moduleDraft(m);
  return (
    d.monthly !== o.monthly ||
    d.lifetime !== o.lifetime ||
    d.support !== o.support ||
    d.isCore !== o.isCore ||
    d.purchasable !== o.purchasable
  );
}

/**
 * BillingManager — قیمت ماژول‌ها و ضریب دوره‌ها.
 *
 * قیمت‌ها به تومان وارد و نمایش داده می‌شوند؛ در دیتابیس به ریال ذخیره
 * می‌شوند (×۱۰) چون واحد رسمی حسابداری ریال است و درگاه پرداخت هم ریال
 * می‌گیرد. مبالغ هنگام تایپ سه‌رقم‌سه‌رقم جدا می‌شوند تا صفر اضافه/کم
 * وارد نشود، و همه‌ی تغییرات با یک دکمه‌ی واحد ذخیره می‌شوند.
 */
export function BillingManager({ modules: initialModules, periods: initialPeriods }: Props) {
  // مقدار مبنا (آخرین چیزی که روی سرور ذخیره شده) — بعد از هر ذخیره به‌روز می‌شود
  const [modules, setModules] = useState(initialModules);
  const [periods, setPeriods] = useState(initialPeriods);

  const [moduleDrafts, setModuleDrafts] = useState<Record<string, ModuleDraft>>(() =>
    Object.fromEntries(initialModules.map((m) => [m.code, moduleDraft(m)])),
  );
  const [factors, setFactors] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialPeriods.map((p) => [p.code, p.price_factor])),
  );
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();

  const annualFactor = Number(factors['annual'] ?? periods.find((p) => p.code === 'annual')?.price_factor ?? 12);

  const dirtyModules = useMemo(
    () => modules.filter((m) => moduleDirty(moduleDrafts[m.code] ?? moduleDraft(m), m)),
    [modules, moduleDrafts],
  );
  const dirtyPeriods = useMemo(
    () => periods.filter((p) => (factors[p.code] ?? p.price_factor) !== p.price_factor),
    [periods, factors],
  );
  const dirtyCount = dirtyModules.length + dirtyPeriods.length;

  function patchModule(code: string, patch: Partial<ModuleDraft>) {
    setModuleDrafts((prev) => ({ ...prev, [code]: { ...prev[code], ...patch } }));
  }

  function resetAll() {
    setModuleDrafts(Object.fromEntries(modules.map((m) => [m.code, moduleDraft(m)])));
    setFactors(Object.fromEntries(periods.map((p) => [p.code, p.price_factor])));
    setMsg(null);
  }

  function saveAll() {
    if (!dirtyCount || saving) return;
    setSaving(true);
    setMsg(null);

    startTransition(async () => {
      const errors: string[] = [];
      const savedModules: string[] = [];
      const savedPeriods: string[] = [];

      for (const m of dirtyModules) {
        const d = moduleDrafts[m.code];
        const r = await updateModulePriceAction(m.code, {
          monthly_price: toRial(d.monthly) || '0',
          lifetime_price: d.lifetime ? toRial(d.lifetime) : null,
          annual_support_fee: d.support ? toRial(d.support) : null,
          is_core: d.isCore,
          is_purchasable: d.purchasable,
        });
        if (r.status === 'success') savedModules.push(m.code);
        else errors.push(`«${m.name}»: ${r.message}`);
      }

      for (const p of dirtyPeriods) {
        const r = await updateBillingPeriodAction(p.code, {
          name: p.name,
          months: p.months,
          price_factor: factors[p.code],
          sort_order: 0,
        });
        if (r.status === 'success') savedPeriods.push(p.code);
        else errors.push(`دوره‌ی «${p.name}»: ${r.message}`);
      }

      // ردیف‌های ذخیره‌شده دیگر «تغییر ذخیره‌نشده» نیستند؛ مقدار مبنا را با
      // پیش‌نویسی که سرور پذیرفت هم‌تراز می‌کنیم (ردیف‌های ناموفق dirty می‌مانند).
      if (savedModules.length) {
        const next = modules.map((m) => {
          if (!savedModules.includes(m.code)) return m;
          const d = moduleDrafts[m.code];
          return {
            ...m,
            monthly_price: toRial(d.monthly) || '0',
            lifetime_price: d.lifetime ? toRial(d.lifetime) : null,
            annual_support_fee: d.support ? toRial(d.support) : null,
            is_core: d.isCore,
            is_purchasable: d.purchasable,
          };
        });
        setModules(next);
        // پیش‌نویس را از مقدار مبنا بازسازی کن تا شکل‌های هم‌ارز («» و «۰»)
        // ردیف را برای همیشه «تغییرکرده» نشان ندهند
        setModuleDrafts((prev) => {
          const out = { ...prev };
          for (const m of next) if (savedModules.includes(m.code)) out[m.code] = moduleDraft(m);
          return out;
        });
      }
      if (savedPeriods.length) {
        setPeriods((prev) =>
          prev.map((p) => (savedPeriods.includes(p.code) ? { ...p, price_factor: factors[p.code] } : p)),
        );
      }

      setMsg(
        errors.length
          ? { type: 'error', text: `برخی تغییرات ذخیره نشد — ${errors.join('؛ ')}` }
          : { type: 'success', text: `${toFa(dirtyCount)} تغییر با موفقیت ذخیره شد` },
      );
      setSaving(false);
    });
  }

  return (
    <div className="space-y-8">
      {msg && <Alert variant={msg.type === 'error' ? 'danger' : 'success'}>{msg.text}</Alert>}

      <ModulesTable
        modules={modules}
        drafts={moduleDrafts}
        annualFactor={annualFactor}
        disabled={saving}
        onPatch={patchModule}
      />

      <PeriodsTable
        periods={periods}
        factors={factors}
        disabled={saving}
        onChange={(code, v) => setFactors((prev) => ({ ...prev, [code]: v }))}
      />

      {/* نوار ذخیره‌ی یکجا — تا وقتی تغییری هست چسبیده به پایین صفحه می‌ماند */}
      {dirtyCount > 0 && (
        <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-xl border border-[var(--warning)] bg-[var(--bg-elevated)] px-4 py-3 shadow-lg">
          <span className="text-sm text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{toFa(dirtyCount)}</strong> تغییر ذخیره‌نشده
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={resetAll}
              disabled={saving}
              iconStart={<RotateCcw size={16} />}
            >
              انصراف
            </Button>
            <Button
              type="button"
              size="sm"
              loading={saving}
              onClick={saveAll}
              iconStart={<Save size={16} />}
            >
              ذخیره‌ی همه‌ی تغییرات
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ماژول‌ها ──────────────────────────────────────────────────────

function ModulesTable({
  modules, drafts, annualFactor, disabled, onPatch,
}: {
  modules: ModulePrice[];
  drafts: Record<string, ModuleDraft>;
  annualFactor: number;
  disabled: boolean;
  onPatch: (code: string, patch: Partial<ModuleDraft>) => void;
}) {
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
            </tr>
          </thead>
          <tbody>
            {modules.map((m) => (
              <ModuleRow
                key={m.code}
                module={m}
                draft={drafts[m.code] ?? moduleDraft(m)}
                annualFactor={annualFactor}
                disabled={disabled}
                onPatch={(patch) => onPatch(m.code, patch)}
              />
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

function ModuleRow({
  module: m, draft, annualFactor, disabled, onPatch,
}: {
  module: ModulePrice;
  draft: ModuleDraft;
  annualFactor: number;
  disabled: boolean;
  onPatch: (patch: Partial<ModuleDraft>) => void;
}) {
  const dirty = moduleDirty(draft, m);
  const annualEquivalent = Math.round(Number(draft.monthly || 0) * annualFactor);

  return (
    <tr
      className="border-t border-[var(--border-primary)]"
      style={dirty ? { backgroundColor: 'var(--warning-bg)' } : undefined}
    >
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
          {dirty && <span className="text-[11px] text-[var(--warning)]">● ذخیره‌نشده</span>}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]">
          <span className="font-mono">{m.code}</span>
          {m.requires.length > 0 && <span>· نیاز به {m.requires.join('، ')}</span>}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="w-32">
          <MoneyInput
            value={draft.monthly}
            onChange={(v) => onPatch({ monthly: intOnly(v) })}
            disabled={disabled}
          />
        </div>
        {Number(draft.monthly) > 0 && (
          <div className="mt-0.5 text-[10px] text-[var(--text-tertiary)]">
            سالانه ≈ {fa(annualEquivalent)}
          </div>
        )}
      </td>
      <td className="px-3 py-2.5">
        <div className="w-32">
          <MoneyInput
            value={draft.lifetime}
            onChange={(v) => onPatch({ lifetime: intOnly(v) })}
            placeholder="ندارد"
            disabled={disabled}
          />
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="w-32">
          <MoneyInput
            value={draft.support}
            onChange={(v) => onPatch({ support: intOnly(v) })}
            placeholder="ندارد"
            disabled={disabled}
          />
        </div>
      </td>
      <td className="px-3 py-2.5 text-center">
        <input
          type="checkbox"
          checked={draft.isCore}
          disabled={disabled}
          onChange={(e) => onPatch({ isCore: e.target.checked })}
        />
      </td>
      <td className="px-3 py-2.5 text-center">
        <input
          type="checkbox"
          checked={draft.purchasable}
          disabled={disabled}
          onChange={(e) => onPatch({ purchasable: e.target.checked })}
        />
      </td>
    </tr>
  );
}

// ── دوره‌ها ───────────────────────────────────────────────────────

function PeriodsTable({
  periods, factors, disabled, onChange,
}: {
  periods: BillingPeriodItem[];
  factors: Record<string, string>;
  disabled: boolean;
  onChange: (code: string, value: string) => void;
}) {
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
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <PeriodRow
                key={p.code}
                period={p}
                factor={factors[p.code] ?? p.price_factor}
                disabled={disabled}
                onChange={(v) => onChange(p.code, v)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PeriodRow({
  period: p, factor, disabled, onChange,
}: {
  period: BillingPeriodItem;
  factor: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const dirty = factor !== p.price_factor;

  const discount = (() => {
    const f = Number(factor || 0);
    if (!p.months || f <= 0 || f >= p.months) return 0;
    return Math.round(((p.months - f) / p.months) * 100);
  })();

  return (
    <tr
      className="border-t border-[var(--border-primary)]"
      style={dirty ? { backgroundColor: 'var(--warning-bg)' } : undefined}
    >
      <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
        <span className="flex items-center gap-1.5">
          {p.name}
          {dirty && <span className="text-[11px] text-[var(--warning)]">● ذخیره‌نشده</span>}
        </span>
      </td>
      <td className="px-3 py-2.5 tabular-nums">{fa(p.months)}</td>
      <td className="px-3 py-2.5">
        <input
          value={toFa(factor)}
          onChange={(e) => onChange(toEn(e.target.value).replace(/[^\d.]/g, ''))}
          dir="ltr"
          inputMode="decimal"
          disabled={disabled}
          className="h-9 w-20 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm text-center tabular-nums disabled:opacity-50"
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
    </tr>
  );
}
