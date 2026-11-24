'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Calculator } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { createLoanAction } from '@/features/payroll/actions';
import { formatNumber } from '@/lib/utils';
import type { Employee, LoanType } from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  employees: Employee[];
  presetEmployeeId?: string;
};

const TYPE_OPTIONS: { value: LoanType; label: string; hint?: string }[] = [
  { value: 'personal',       label: 'شخصی',         hint: 'وام عمومی' },
  { value: 'salary_advance', label: 'مساعده حقوق',  hint: 'پیش‌پرداخت از حقوق' },
  { value: 'emergency',      label: 'ضروری',        hint: 'وام اضطراری' },
  { value: 'other',          label: 'سایر' },
];

export function CreateLoanForm({ tenantId, employees, presetEmployeeId }: Props) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState(presetEmployeeId ?? '');
  const [loanNo, setLoanNo] = useState('');
  const [loanType, setLoanType] = useState<LoanType>('personal');
  const [principal, setPrincipal] = useState('0');
  const [installmentCount, setInstallmentCount] = useState('12');
  const [installmentAmount, setInstallmentAmount] = useState('0');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // محاسبه‌گر سریع: قسط = اصل / تعداد
  const suggestedInstallment = useMemo(() => {
    const p = Number(principal || '0');
    const c = Number(installmentCount || '0');
    if (p <= 0 || c <= 0) return '0';
    return Math.round(p / c).toString();
  }, [principal, installmentCount]);

  const totalInstallments = useMemo(() => {
    const a = Number(installmentAmount || '0');
    const c = Number(installmentCount || '0');
    return a * c;
  }, [installmentAmount, installmentCount]);

  const diff = useMemo(() => {
    const p = Number(principal || '0');
    return totalInstallments - p;
  }, [totalInstallments, principal]);

  function fillSuggested() {
    setInstallmentAmount(suggestedInstallment);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!employeeId) {
      setError('انتخاب پرسنل الزامی است');
      return;
    }
    const p = Number(principal);
    const ia = Number(installmentAmount);
    const ic = parseInt(installmentCount);
    if (!p || p <= 0) {
      setError('مبلغ اصل وام باید مثبت باشد');
      return;
    }
    if (!ia || ia <= 0) {
      setError('مبلغ هر قسط باید مثبت باشد');
      return;
    }
    if (!ic || ic < 1) {
      setError('تعداد اقساط باید حداقل ۱ باشد');
      return;
    }
    if (!startDate) {
      setError('تاریخ شروع الزامی است');
      return;
    }

    startTransition(async () => {
      const r = await createLoanAction(tenantId, {
        employee_id: employeeId,
        loan_no: loanNo.trim() || undefined,
        loan_type: loanType,
        principal_amount: principal,
        installment_amount: installmentAmount,
        installment_count: ic,
        start_date: startDate,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/loans/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 max-w-3xl">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات وام</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
            <FormField label="شماره وام" hint="اگر خالی باشد خودکار تولید می‌شود">
              <Input value={loanNo} onChange={(e) => setLoanNo(e.target.value)} placeholder="LN-0001" dir="ltr" />
            </FormField>
            <FormField label="نوع وام" required>
              <select
                value={loanType}
                onChange={(e) => setLoanType(e.target.value as LoanType)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </FormField>
            <FormField label="تاریخ شروع" required>
              <JalaliDateInput value={startDate} onChange={(isoDate) => setStartDate(isoDate)} required />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">مبالغ و اقساط (ریال)</h2>
          <FormField label="اصل وام" required>
            <MoneyInput value={principal} onChange={(value) => setPrincipal(value)} required />
          </FormField>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تعداد اقساط" required hint="معمولاً ۱۲ تا ۳۶ ماه">
              <Input type="number" value={installmentCount} onChange={(e) => setInstallmentCount(e.target.value)} dir="ltr" min={1} max={120} required />
            </FormField>
            <FormField label="مبلغ هر قسط" required>
              <div className="flex gap-2">
                <MoneyInput value={installmentAmount} onChange={(value) => setInstallmentAmount(value)} required className="flex-1" />
                <Button type="button" variant="outline" size="sm" onClick={fillSuggested} iconStart={<Calculator size={11} />}>
                  پیشنهاد
                </Button>
              </div>
            </FormField>
          </div>

          {/* پیش‌نمایش */}
          {Number(principal) > 0 && Number(installmentAmount) > 0 && (
            <div className="rounded-md bg-[var(--bg-secondary)] p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--text-tertiary)]">مجموع اقساط (تعداد × مبلغ)</span>
                <span className="font-bold tabular-nums">{formatNumber(totalInstallments)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-tertiary)]">اختلاف با اصل وام</span>
                <span className={`font-bold tabular-nums ${Math.abs(diff) > Number(principal) * 0.05 ? 'text-[var(--brand-danger)]' : ''}`}>
                  {diff >= 0 ? '+' : ''}{formatNumber(diff)}
                </span>
              </div>
              {Math.abs(diff) > Number(principal) * 0.05 && (
                <p className="text-xs text-[var(--brand-danger)] mt-1">
                  ⚠️ اختلاف بیش از ۵٪ — سرور این درخواست را رد می‌کند.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <FormField label="یادداشت">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="دلیل وام، توضیحات اضافی..." />
          </FormField>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ذخیره وام
        </Button>
      </div>
    </form>
  );
}
