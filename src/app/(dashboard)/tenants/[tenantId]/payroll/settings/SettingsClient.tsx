'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Plus, Trash2, Calendar, AlertCircle } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { saveSettingsAction } from '@/features/payroll/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { PayrollSettings, TaxBracket } from '@/features/payroll/types';

type Props = {
  tenantId: string;
  year: number;
  initialSettings: PayrollSettings;
  availableYears: number[];
};

type BracketRow = {
  uid: string;
  up_to_amount: string;
  rate: string;
};

function newBracket(): BracketRow {
  return {
    uid: Math.random().toString(36).slice(2),
    up_to_amount: '',
    rate: '',
  };
}

export function SettingsClient({ tenantId, year, initialSettings, availableYears }: Props) {
  const router = useRouter();
  const [currentYear, setCurrentYear] = useState(year);

  // مقادیر کلی
  const [minWage, setMinWage] = useState(initialSettings.minimum_wage_monthly);
  const [minHousing, setMinHousing] = useState(initialSettings.minimum_housing);
  const [minFood, setMinFood] = useState(initialSettings.minimum_food);
  const [childAllow, setChildAllow] = useState(initialSettings.child_allowance_default);

  // بیمه
  const [insEmp, setInsEmp] = useState(initialSettings.insurance_employee_rate);
  const [insEmpr, setInsEmpr] = useState(initialSettings.insurance_employer_rate);
  const [unempRate, setUnempRate] = useState(initialSettings.unemployment_rate);

  // مالیات
  const [taxExempt, setTaxExempt] = useState(initialSettings.tax_exemption_monthly);
  const [brackets, setBrackets] = useState<BracketRow[]>(() =>
    initialSettings.tax_brackets.map((b) => ({
      uid: Math.random().toString(36).slice(2),
      up_to_amount: b.up_to_amount,
      rate: b.rate,
    })),
  );

  // اضافه‌کاری
  const [overtimeMult, setOvertimeMult] = useState(initialSettings.overtime_rate_multiplier);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function changeYear(newYear: number) {
    setCurrentYear(newYear);
    router.push(`/tenants/${tenantId}/payroll/settings?year=${newYear}`);
  }

  function updateBracket(uid: string, patch: Partial<BracketRow>) {
    setBrackets((rows) => rows.map((b) => (b.uid === uid ? { ...b, ...patch } : b)));
  }

  function removeBracket(uid: string) {
    setBrackets((rows) => rows.filter((b) => b.uid !== uid));
  }

  function addBracket() {
    setBrackets((rows) => [...rows, newBracket()]);
  }

  function onSave() {
    setError(null);
    setSuccess(null);

    // اعتبارسنجی پلکان: مرتب از کوچک به بزرگ، نرخ‌ها بین ۰ تا ۱۰۰
    const cleanBrackets: TaxBracket[] = [];
    for (const b of brackets) {
      const upTo = Number(b.up_to_amount || '0');
      const rate = Number(b.rate || '0');
      if (rate < 0 || rate > 100) {
        setError('نرخ مالیات باید بین ۰ تا ۱۰۰ باشد');
        return;
      }
      if (upTo < 0) {
        setError('سقف پله نمی‌تواند منفی باشد');
        return;
      }
      cleanBrackets.push({
        up_to_amount: b.up_to_amount.trim() || '0',
        rate: b.rate.trim() || '0',
      });
    }

    startTransition(async () => {
      const r = await saveSettingsAction(tenantId, currentYear, {
        minimum_wage_monthly: minWage,
        minimum_housing: minHousing,
        minimum_food: minFood,
        child_allowance_default: childAllow,
        insurance_employee_rate: insEmp,
        insurance_employer_rate: insEmpr,
        unemployment_rate: unempRate,
        tax_exemption_monthly: taxExempt,
        tax_brackets: cleanBrackets,
        overtime_rate_multiplier: overtimeMult,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setSuccess(`تنظیمات سال ${toFa(currentYear)} با موفقیت ذخیره شد`);
      router.refresh();
    });
  }

  // محاسبه نمونه مالیات بر اساس پلکان فعلی (برای پیش‌نمایش)
  function previewTax(taxableIncome: number): { tax: number; effective: number } {
    let tax = 0;
    let prevCap = 0;
    for (const b of brackets) {
      const upTo = Number(b.up_to_amount || '0');
      const rate = Number(b.rate || '0') / 100;
      const cap = upTo > 0 ? upTo : Infinity;
      if (taxableIncome <= prevCap) break;
      const slice = Math.min(taxableIncome, cap) - prevCap;
      if (slice > 0) tax += slice * rate;
      prevCap = cap;
      if (taxableIncome <= cap) break;
    }
    const effective = taxableIncome > 0 ? (tax / taxableIncome) * 100 : 0;
    return { tax, effective };
  }

  const sampleIncomes = [50_000_000, 150_000_000, 300_000_000, 500_000_000];

  return (
    <div className="space-y-5">
      {/* انتخاب سال */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-3 flex-wrap">
            <Calendar size={18} className="text-[var(--brand-primary)]" />
            <span className="font-semibold">سال جاری:</span>
            <Badge variant="info" size="md">{toFa(currentYear)}</Badge>
            <span className="text-sm text-[var(--text-tertiary)] me-auto">
              برای تغییر سال، یکی از سال‌های زیر را انتخاب کنید یا سال جدیدی ایجاد کنید
            </span>
          </div>
          <div className="mt-3 flex gap-2 flex-wrap items-center">
            {[currentYear, ...availableYears.filter((y) => y !== currentYear)]
              .slice(0, 8)
              .map((y) => (
                <button
                  key={y}
                  onClick={() => changeYear(y)}
                  className={
                    y === currentYear
                      ? 'px-3 py-1.5 rounded-md text-sm font-medium bg-[var(--brand-primary)] text-white tabular-nums'
                      : 'px-3 py-1.5 rounded-md text-sm border border-[var(--border-primary)] hover:bg-[var(--interactive-hover)] tabular-nums'
                  }
                >
                  {toFa(y)}
                </button>
              ))}
            {/* اضافه کردن سال جدید */}
            <YearAdder onChange={changeYear} currentYear={currentYear} />
          </div>
        </CardContent>
      </Card>

      {/* حداقل‌های قانونی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">حداقل‌های قانونی (ماهانه)</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            مقادیر به <strong>ریال</strong>. این مقادیر سالانه توسط دولت تعیین می‌شود و باید هر سال به‌روزرسانی شود.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="حداقل حقوق ماهانه">
              <Input type="number" value={minWage} onChange={(e) => setMinWage(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="حق مسکن">
              <Input type="number" value={minHousing} onChange={(e) => setMinHousing(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="بن خواروبار">
              <Input type="number" value={minFood} onChange={(e) => setMinFood(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="حق اولاد (به ازای هر فرزند)">
              <Input type="number" value={childAllow} onChange={(e) => setChildAllow(e.target.value)} dir="ltr" min={0} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* نرخ‌های بیمه */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">نرخ‌های بیمه تأمین اجتماعی</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            مقادیر به <strong>درصد</strong>. مقادیر استاندارد در ایران: کارمند ۷٪، کارفرما ۲۰٪، بیمه بیکاری ۳٪.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="سهم بیمه کارمند (٪)">
              <Input type="number" value={insEmp} onChange={(e) => setInsEmp(e.target.value)} dir="ltr" min={0} max={100} step="0.01" />
            </FormField>
            <FormField label="سهم بیمه کارفرما (٪)">
              <Input type="number" value={insEmpr} onChange={(e) => setInsEmpr(e.target.value)} dir="ltr" min={0} max={100} step="0.01" />
            </FormField>
            <FormField label="بیمه بیکاری — کارفرما (٪)">
              <Input type="number" value={unempRate} onChange={(e) => setUnempRate(e.target.value)} dir="ltr" min={0} max={100} step="0.01" />
            </FormField>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-secondary)] rounded-md p-3">
            <strong>توضیح:</strong> سهم بیمه کارمند از حقوق او کسر می‌شود (در فیش به‌عنوان کسورات). سهم کارفرما + بیمه بیکاری توسط شرکت پرداخت می‌شود و در حسابداری به عنوان هزینه ثبت می‌شود.
          </div>
        </CardContent>
      </Card>

      {/* پلکان مالیات */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">پلکان مالیات حقوق</h2>
            <Button size="sm" variant="outline" onClick={addBracket} iconStart={<Plus size={13} />}>
              افزودن پله
            </Button>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">
            مالیات به‌صورت پلکانی محاسبه می‌شود. ابتدا «سقف معافیت» از درآمد مشمول مالیات کسر می‌شود، سپس مازاد به ترتیب در پله‌ها قرار می‌گیرد. در آخرین پله، <strong>سقف = ۰</strong> یعنی نامحدود.
          </p>

          <FormField label="سقف معافیت مالیاتی ماهانه (ریال)">
            <Input type="number" value={taxExempt} onChange={(e) => setTaxExempt(e.target.value)} dir="ltr" min={0} />
          </FormField>

          <div className="rounded-md border border-[var(--border-secondary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                <tr>
                  <th className="text-right font-medium px-3 py-2 w-12">پله</th>
                  <th className="text-right font-medium px-3 py-2">سقف این پله (ریال) — ۰ = نامحدود</th>
                  <th className="text-right font-medium px-3 py-2 w-32">نرخ (٪)</th>
                  <th className="text-end font-medium px-3 py-2 w-12"></th>
                </tr>
              </thead>
              <tbody>
                {brackets.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-center text-sm text-[var(--text-tertiary)]">
                      هنوز پله‌ای تعریف نشده است
                    </td>
                  </tr>
                ) : (
                  brackets.map((b, idx) => (
                    <tr key={b.uid} className="border-t border-[var(--border-secondary)]">
                      <td className="px-3 py-2 text-[var(--text-tertiary)] tabular-nums">{toFa(idx + 1)}</td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          value={b.up_to_amount}
                          onChange={(e) => updateBracket(b.uid, { up_to_amount: e.target.value })}
                          dir="ltr"
                          min={0}
                          placeholder="0 = نامحدود"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          value={b.rate}
                          onChange={(e) => updateBracket(b.uid, { rate: e.target.value })}
                          dir="ltr"
                          min={0}
                          max={100}
                          step="0.01"
                        />
                      </td>
                      <td className="px-3 py-2 text-end">
                        <button
                          onClick={() => removeBracket(b.uid)}
                          className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)]"
                          title="حذف"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* پیش‌نمایش محاسبه */}
          {brackets.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <AlertCircle size={14} className="text-[var(--brand-primary)]" />
                پیش‌نمایش محاسبه مالیات (روی درآمد مشمول)
              </h4>
              <div className="rounded-md border border-[var(--border-secondary)] overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                    <tr>
                      <th className="text-right font-medium px-3 py-2">درآمد مشمول مالیات (ریال)</th>
                      <th className="text-end font-medium px-3 py-2">مالیات محاسبه‌شده</th>
                      <th className="text-end font-medium px-3 py-2">نرخ مؤثر</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleIncomes.map((inc) => {
                      const { tax, effective } = previewTax(inc);
                      return (
                        <tr key={inc} className="border-t border-[var(--border-secondary)]">
                          <td className="px-3 py-2 tabular-nums">{formatNumber(inc)}</td>
                          <td className="px-3 py-2 text-end tabular-nums">{formatNumber(Math.round(tax))}</td>
                          <td className="px-3 py-2 text-end tabular-nums">{toFa(effective.toFixed(2))}٪</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--text-tertiary)] mt-2">
                در محاسبه واقعی، ابتدا سقف معافیت ({formatNumber(taxExempt || '0')} ریال) از درآمد کسر می‌شود و سپس مازاد در پلکان قرار می‌گیرد.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* اضافه‌کاری */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اضافه‌کاری</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            ضریب اضافه‌کاری — طبق قانون کار ایران، اضافه‌کاری <strong>۱.۴</strong> برابر دستمزد ساعتی عادی محاسبه می‌شود.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="ضریب اضافه‌کاری">
              <Input type="number" value={overtimeMult} onChange={(e) => setOvertimeMult(e.target.value)} dir="ltr" min={1} step="0.01" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="flex justify-end sticky bottom-4">
        <Button size="md" onClick={onSave} loading={pending} iconStart={<Save size={15} />} className="shadow-lg">
          ذخیره تنظیمات سال {toFa(currentYear)}
        </Button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function YearAdder({ onChange, currentYear }: { onChange: (y: number) => void; currentYear: number }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(String(currentYear + 1));

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-md text-sm border border-dashed border-[var(--border-primary)] hover:bg-[var(--interactive-hover)] flex items-center gap-1"
      >
        <Plus size={12} />
        سال جدید
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        value={year}
        onChange={(e) => setYear(e.target.value)}
        className="w-24 h-8 px-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm tabular-nums"
        dir="ltr"
        min={1300}
        max={1500}
      />
      <Button
        size="sm"
        onClick={() => {
          const y = parseInt(year);
          if (y >= 1300 && y <= 1500) onChange(y);
        }}
      >
        برو
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>لغو</Button>
    </div>
  );
}
