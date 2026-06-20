'use client';

import { useState, useTransition } from 'react';
import { Calculator, Play, RefreshCw, FileText, AlertCircle } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { previewCalculationAction } from '@/features/payroll/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { Employee, CalculatorPreviewResult } from '@/features/payroll/types';

type Props = {
  tenantId: string;
  employees: Employee[];
  presetEmployeeId?: string;
};

export function CalculatorClient({ tenantId, employees, presetEmployeeId }: Props) {
  const [employeeId, setEmployeeId] = useState(presetEmployeeId ?? '');
  const [year, setYear] = useState('1404');

  const [workingDays, setWorkingDays] = useState('30');
  const [vacationDays, setVacationDays] = useState('0');
  const [sickDays, setSickDays] = useState('0');
  const [unpaidDays, setUnpaidDays] = useState('0');
  const [overtimeHours, setOvertimeHours] = useState('0');
  const [bonus, setBonus] = useState('0');
  const [loanDed, setLoanDed] = useState('0');
  const [advanceDed, setAdvanceDed] = useState('0');
  const [otherDed, setOtherDed] = useState('0');

  const [result, setResult] = useState<CalculatorPreviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onCalculate() {
    setError(null);
    if (!employeeId) {
      setError('انتخاب پرسنل الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await previewCalculationAction(tenantId, {
        employee_id: employeeId,
        year: parseInt(year) || undefined,
        working_days: workingDays || '0',
        vacation_days: vacationDays || '0',
        sick_days: sickDays || '0',
        unpaid_leave_days: unpaidDays || '0',
        overtime_hours: overtimeHours || '0',
        bonus: bonus || '0',
        loan_deduction: loanDed || '0',
        advance_deduction: advanceDed || '0',
        other_deductions: otherDed || '0',
      });
      if (r.status === 'error') {
        setError(r.message);
        setResult(null);
        return;
      }
      setResult(r.data);
    });
  }

  function onReset() {
    setWorkingDays('30');
    setVacationDays('0');
    setSickDays('0');
    setUnpaidDays('0');
    setOvertimeHours('0');
    setBonus('0');
    setLoanDed('0');
    setAdvanceDed('0');
    setOtherDed('0');
    setResult(null);
    setError(null);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Form */}
      <div className="space-y-4">
        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold">پارامترهای محاسبه</h2>
            <FormField label="پرسنل" required>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
                required
              >
                <option value="">انتخاب پرسنل...</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.full_name} — {e.personnel_code}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="سال محاسبه" hint="برای تنظیمات بیمه و پلکان مالیات">
              <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} dir="ltr" min={1300} max={1500} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold">روزها (مجموع نباید از روزهای ماه بیشتر باشد)</h2>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="روزهای کار">
                <Input type="number" value={workingDays} onChange={(e) => setWorkingDays(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
              <FormField label="مرخصی استحقاقی">
                <Input type="number" value={vacationDays} onChange={(e) => setVacationDays(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
              <FormField label="مرخصی استعلاجی">
                <Input type="number" value={sickDays} onChange={(e) => setSickDays(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
              <FormField label="مرخصی بدون حقوق">
                <Input type="number" value={unpaidDays} onChange={(e) => setUnpaidDays(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold">اضافه‌کاری و پاداش</h2>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="ساعات اضافه‌کاری">
                <Input type="number" value={overtimeHours} onChange={(e) => setOvertimeHours(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
              <FormField label="پاداش (ریال)">
                <Input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} dir="ltr" min={0} />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold">کسورات (ریال)</h2>
            <div className="grid grid-cols-1 gap-3">
              <FormField label="قسط وام">
                <Input type="number" value={loanDed} onChange={(e) => setLoanDed(e.target.value)} dir="ltr" min={0} />
              </FormField>
              <FormField label="مساعده">
                <Input type="number" value={advanceDed} onChange={(e) => setAdvanceDed(e.target.value)} dir="ltr" min={0} />
              </FormField>
              <FormField label="سایر کسورات">
                <Input type="number" value={otherDed} onChange={(e) => setOtherDed(e.target.value)} dir="ltr" min={0} />
              </FormField>
            </div>
          </CardContent>
        </Card>

        {error && <Alert variant="danger">{error}</Alert>}

        <div className="flex gap-2 sticky bottom-4">
          <Button onClick={onCalculate} loading={pending} iconStart={<Play size={14} />} className="flex-1 shadow-lg">
            محاسبه فیش
          </Button>
          <Button variant="outline" onClick={onReset} disabled={pending} iconStart={<RefreshCw size={14} />}>
            بازنشانی
          </Button>
        </div>
      </div>

      {/* Result */}
      <div>
        {!result ? (
          <Card className="sticky top-4">
            <CardContent className="p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
                <Calculator size={22} className="text-[var(--text-tertiary)]" />
              </div>
              <h3 className="mt-4 text-base font-semibold">آماده برای محاسبه</h3>
              <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
                پرسنل را انتخاب و پارامترها را وارد کنید، سپس روی «محاسبه فیش» کلیک کنید.
              </p>
            </CardContent>
          </Card>
        ) : (
          <PayrollSlipPreview result={result} />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function PayrollSlipPreview({ result }: { result: CalculatorPreviewResult }) {
  return (
    <Card className="sticky top-4">
      <CardContent className="p-0">
        {/* Header */}
        <div className="bg-[var(--bg-secondary)] border-b border-[var(--border-primary)] p-4 rounded-t-xl">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-[var(--brand-primary)]" />
            <h2 className="font-semibold">پیش‌نمایش فیش حقوقی</h2>
          </div>
          <div className="mt-2 text-sm">
            <span className="font-medium">{result.employee_name}</span>
            <span className="text-[var(--text-tertiary)] mr-2">•</span>
            <span className="text-[var(--text-tertiary)] tabular-nums">{result.employee_personnel_code}</span>
            <Badge variant="default" size="sm" className="mr-2">حکم {result.contract_no}</Badge>
          </div>
        </div>

        {/* روزها */}
        <div className="p-4 border-b border-[var(--border-secondary)] grid grid-cols-3 gap-2 text-center">
          <Stat label="روزهای کار" value={toFa(result.working_days)} />
          <Stat label="روزهای حقوق‌دار" value={toFa(result.payable_days)} />
          <Stat label="ساعات اضافه‌کار" value={toFa(result.overtime_hours)} />
        </div>

        {/* دریافتی‌ها و کسورات */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-secondary)]">
          {/* دریافتی */}
          <div className="p-4">
            <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-3 uppercase tracking-wide">
              دریافتی‌ها
            </h3>
            <dl className="space-y-1.5 text-sm">
              <Line label="حقوق پایه" value={result.base_salary_actual} />
              <Line label="حق مسکن" value={result.housing_allowance} />
              <Line label="بن خواروبار" value={result.food_allowance} />
              <Line label="حق اولاد" value={result.child_allowance} />
              <Line label="ایاب و ذهاب" value={result.transportation_allowance} />
              <Line label="سایر مزایا" value={result.other_allowances_total} />
              <Line label="اضافه‌کاری" value={result.overtime_amount} />
              <Line label="پاداش" value={result.bonus} />
            </dl>
            <div className="mt-3 pt-2 border-t-2 border-[var(--border-primary)] flex justify-between items-baseline">
              <span className="font-semibold text-sm">جمع دریافتی</span>
              <span className="font-bold tabular-nums">{formatNumber(result.total_earnings)}</span>
            </div>
          </div>

          {/* کسورات */}
          <div className="p-4 bg-[var(--bg-secondary)]/30">
            <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-3 uppercase tracking-wide">
              کسورات
            </h3>
            <dl className="space-y-1.5 text-sm">
              <Line label="بیمه (سهم کارمند ۷٪)" value={result.insurance_employee_share} negative />
              <Line label="مالیات بر حقوق" value={result.tax} negative />
              <Line label="قسط وام" value={result.loan_deduction} negative />
              <Line label="مساعده" value={result.advance_deduction} negative />
              <Line label="سایر کسورات" value={result.other_deductions} negative />
            </dl>
            <div className="mt-3 pt-2 border-t-2 border-[var(--border-primary)] flex justify-between items-baseline">
              <span className="font-semibold text-sm">جمع کسورات</span>
              <span className="font-bold tabular-nums text-[var(--brand-danger)]">{formatNumber(result.total_deductions)}</span>
            </div>
          </div>
        </div>

        {/* خالص پرداختی — برجسته */}
        <div className="p-5 bg-[var(--brand-primary)]/5 border-y border-[var(--brand-primary)]/20">
          <div className="flex items-center justify-between">
            <span className="font-bold text-base">خالص پرداختی</span>
            <span className="font-bold text-xl tabular-nums text-[var(--brand-primary)]">
              {formatNumber(result.net_payable)}
            </span>
          </div>
          <p className="text-xs text-[var(--text-tertiary)] mt-1 text-end">ریال</p>
        </div>

        {/* اطلاعات تکمیلی */}
        <div className="p-4 space-y-2 text-xs text-[var(--text-tertiary)]">
          <div className="flex items-center gap-2 font-semibold text-[var(--text-secondary)]">
            <AlertCircle size={12} /> اطلاعات تکمیلی (بدهی کارفرما / محاسبات میانی)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <InfoRow label="مبنای محاسبه بیمه" value={result.insurance_base} />
            <InfoRow label="درآمد مشمول مالیات" value={result.taxable_income} />
            <InfoRow label="سهم بیمه کارفرما (۲۰٪)" value={result.insurance_employer_share} />
            <InfoRow label="بیمه بیکاری (۳٪)" value={result.unemployment_insurance} />
            <InfoRow label="نرخ ساعتی برای اضافه‌کار" value={result.hourly_rate} />
          </div>
          <p className="pt-2 border-t border-[var(--border-secondary)] text-[var(--text-tertiary)]">
            * این یک پیش‌نمایش است و در سیستم ذخیره نمی‌شود. برای ثبت رسمی، در دوره حقوقی فیش صادر کنید.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
      <p className="font-semibold tabular-nums mt-0.5">{value}</p>
    </div>
  );
}

function Line({ label, value, negative = false }: { label: string; value: string; negative?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[var(--text-tertiary)]">{label}</dt>
      <dd className={`tabular-nums ${negative ? 'text-[var(--brand-danger)]' : ''}`}>
        {formatNumber(value)}
      </dd>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--border-secondary)] pb-1 last:border-0">
      <span>{label}</span>
      <span className="tabular-nums font-mono">{formatNumber(value)}</span>
    </div>
  );
}
