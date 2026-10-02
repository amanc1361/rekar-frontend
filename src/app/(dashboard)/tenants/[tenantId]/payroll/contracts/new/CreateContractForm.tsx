'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Plus, Trash2, Info } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { createContractAction } from '@/features/payroll/actions';
import { formatNumber } from '@/lib/utils';
import type {
  Employee, Position, ContractType, OtherAllowance,
} from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  employees: Employee[];
  positions: Position[];
  presetEmployeeId?: string;
  defaultHousing: string;
  defaultFood: string;
  defaultChild: string;
  defaultMinWage: string;
};

type OtherRow = OtherAllowance & { uid: string };

function newOther(): OtherRow {
  return { uid: Math.random().toString(36).slice(2), title: '', amount: '0' };
}

const TYPE_OPTIONS: { value: ContractType; label: string }[] = [
  { value: 'permanent', label: 'دائم' },
  { value: 'temporary', label: 'موقت' },
  { value: 'project',   label: 'پروژه‌ای' },
  { value: 'hourly',    label: 'ساعتی' },
];

export function CreateContractForm({
  tenantId, employees, positions, presetEmployeeId,
  defaultHousing, defaultFood, defaultChild, defaultMinWage,
}: Props) {
  const router = useRouter();

  // Identity
  const [employeeId, setEmployeeId] = useState(presetEmployeeId ?? '');
  const [contractNo, setContractNo] = useState('');
  const [contractType, setContractType] = useState<ContractType>('permanent');
  const [positionId, setPositionId] = useState('');

  // Dates
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');

  // Working hours/days
  const [workingDays, setWorkingDays] = useState('30');
  const [workingHours, setWorkingHours] = useState('8');

  // Compensation
  const [baseSalary, setBaseSalary] = useState(defaultMinWage);
  const [housing, setHousing] = useState(defaultHousing);
  const [food, setFood] = useState(defaultFood);
  const [child, setChild] = useState(defaultChild);
  const [transportation, setTransportation] = useState('0');
  const [others, setOthers] = useState<OtherRow[]>([]);

  // Flags
  const [insuranceIncludes, setInsuranceIncludes] = useState(true);
  const [taxIncludes, setTaxIncludes] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // پیش‌نمایش جمع
  const summary = useMemo(() => {
    const base = Number(baseSalary || '0');
    const h = Number(housing || '0');
    const f = Number(food || '0');
    const t = Number(transportation || '0');
    const otherSum = others.reduce((s, o) => s + Number(o.amount || '0'), 0);
    const total = base + h + f + t + otherSum;
    // محاسبه‌ی تقریبی بیمه ۷٪ کارمند
    const insuranceEmpShare = insuranceIncludes ? total * 0.07 : 0;
    // محاسبه‌ی تقریبی بیمه ۲۰٪ کارفرما
    const insuranceEmprShare = insuranceIncludes ? total * 0.20 : 0;
    return { base, total, otherSum, insuranceEmpShare, insuranceEmprShare };
  }, [baseSalary, housing, food, transportation, others, insuranceIncludes]);

  function updateOther(uid: string, patch: Partial<OtherRow>) {
    setOthers((rows) => rows.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function addOther() {
    setOthers((rows) => [...rows, newOther()]);
  }

  function removeOther(uid: string) {
    setOthers((rows) => rows.filter((r) => r.uid !== uid));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!employeeId) {
      setError('انتخاب پرسنل الزامی است');
      return;
    }
    if (!startDate) {
      setError('تاریخ شروع حکم الزامی است');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد');
      return;
    }
    const wd = parseInt(workingDays);
    if (!wd || wd < 1 || wd > 31) {
      setError('روزهای کاری ماه باید بین ۱ تا ۳۱ باشد');
      return;
    }
    if (Number(baseSalary) < 0) {
      setError('حقوق پایه نمی‌تواند منفی باشد');
      return;
    }

    // اعتبارسنجی other_allowances
    const validOthers: OtherAllowance[] = [];
    for (const o of others) {
      if (!o.title.trim() && !o.amount) continue;
      if (!o.title.trim()) {
        setError('عنوان مزیت متفرقه نمی‌تواند خالی باشد');
        return;
      }
      validOthers.push({ title: o.title.trim(), amount: o.amount || '0' });
    }

    startTransition(async () => {
      const r = await createContractAction(tenantId, {
        employee_id: employeeId,
        contract_no: contractNo.trim() || undefined,
        contract_type: contractType,
        position_id: positionId || undefined,
        start_date: startDate,
        end_date: endDate || undefined,
        working_days_per_month: wd,
        working_hours_per_day: workingHours || '8',
        base_salary: baseSalary || '0',
        housing_allowance: housing || '0',
        food_allowance: food || '0',
        child_allowance_per_child: child || '0',
        transportation_allowance: transportation || '0',
        other_allowances: validOthers,
        insurance_includes: insuranceIncludes,
        tax_includes: taxIncludes,
        is_active: isActive,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/contracts/${r.data.id}`);
    });
  }

  const selectedEmployee = employees.find((e) => e.id === employeeId);

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {/* پرسنل و شماره حکم */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات حکم</h2>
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
            <FormField label="شماره حکم" hint="اگر خالی باشد، خودکار تولید می‌شود">
              <Input value={contractNo} onChange={(e) => setContractNo(e.target.value)} placeholder="CON-0001" dir="ltr" />
            </FormField>
            <FormField label="نوع قرارداد" required>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as ContractType)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </FormField>
            <FormField label="سمت">
              <select
                value={positionId}
                onChange={(e) => setPositionId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                <option value="">—</option>
                {positions.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* دوره و ساعات کار */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">دوره حکم و ساعات کار</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تاریخ شروع" required>
              <JalaliDateInput value={startDate} onChange={(isoDate) => setStartDate(isoDate)} required />
            </FormField>
            <FormField label="تاریخ پایان" hint="برای حکم بدون پایان، خالی بگذارید">
              <JalaliDateInput value={endDate} onChange={(isoDate) => setEndDate(isoDate)} />
            </FormField>
            <FormField label="روزهای کاری ماه" required hint="پیش‌فرض: ۳۰">
              <Input type="number" value={workingDays} onChange={(e) => setWorkingDays(e.target.value)} dir="ltr" min={1} max={31} required />
            </FormField>
            <FormField label="ساعات کاری روزانه" hint="پیش‌فرض: ۸">
              <Input type="number" value={workingHours} onChange={(e) => setWorkingHours(e.target.value)} dir="ltr" min={0} step="0.5" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* حقوق و مزایا */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">حقوق و مزایا (ماهانه — به ریال)</h2>
            <span className="text-xs text-[var(--text-tertiary)]">حداقل‌ها از تنظیمات سال جاری پر شده‌اند</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="حقوق پایه" required>
              <Input type="number" value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} dir="ltr" min={0} required />
            </FormField>
            <FormField label="حق مسکن">
              <Input type="number" value={housing} onChange={(e) => setHousing(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="بن خواروبار">
              <Input type="number" value={food} onChange={(e) => setFood(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="حق ایاب و ذهاب">
              <Input type="number" value={transportation} onChange={(e) => setTransportation(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="حق اولاد (به ازای هر فرزند)" hint="در فیش با تعداد فرزندان پرسنل ضرب می‌شود">
              <Input type="number" value={child} onChange={(e) => setChild(e.target.value)} dir="ltr" min={0} />
            </FormField>
          </div>

          {/* سایر مزایا */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold">سایر مزایای ثابت ماهانه</h3>
              <Button type="button" size="sm" variant="outline" onClick={addOther} iconStart={<Plus size={11} />}>
                افزودن مزیت
              </Button>
            </div>
            {others.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)]">مثل: پاداش ثابت، حق ماموریت، حق سرپرستی، …</p>
            ) : (
              <div className="space-y-2">
                {others.map((o) => (
                  <div key={o.uid} className="flex gap-2 items-center">
                    <Input
                      value={o.title}
                      onChange={(e) => updateOther(o.uid, { title: e.target.value })}
                      placeholder="عنوان مزیت"
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      value={o.amount}
                      onChange={(e) => updateOther(o.uid, { amount: e.target.value })}
                      placeholder="مبلغ"
                      dir="ltr"
                      min={0}
                      className="w-40"
                    />
                    <button
                      type="button"
                      onClick={() => removeOther(o.uid)}
                      className="p-2 rounded-md text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* پیش‌نمایش */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Info size={14} className="text-[var(--brand-primary)]" />
            <h3 className="text-sm font-semibold">پیش‌نمایش (بدون احتساب اضافه‌کار و حق اولاد)</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="rounded-md bg-[var(--bg-secondary)] p-3">
              <p className="text-xs text-[var(--text-tertiary)]">جمع کل دریافتی</p>
              <p className="font-bold tabular-nums mt-1 text-base">{formatNumber(summary.total)}</p>
            </div>
            <div className="rounded-md bg-[var(--bg-secondary)] p-3">
              <p className="text-xs text-[var(--text-tertiary)]">سهم بیمه کارمند (۷٪)</p>
              <p className="font-bold tabular-nums mt-1 text-base text-[var(--brand-danger)]">
                {insuranceIncludes ? formatNumber(summary.insuranceEmpShare) : '—'}
              </p>
            </div>
            <div className="rounded-md bg-[var(--bg-secondary)] p-3">
              <p className="text-xs text-[var(--text-tertiary)]">سهم بیمه کارفرما (۲۰٪)</p>
              <p className="font-bold tabular-nums mt-1 text-base">
                {insuranceIncludes ? formatNumber(summary.insuranceEmprShare) : '—'}
              </p>
            </div>
            <div className="rounded-md bg-[var(--bg-secondary)] p-3">
              <p className="text-xs text-[var(--text-tertiary)]">حقوق پایه</p>
              <p className="font-bold tabular-nums mt-1 text-base">{formatNumber(summary.base)}</p>
            </div>
          </div>
          <p className="text-xs text-[var(--text-tertiary)] mt-3">
            * این پیش‌نمایش تخمینی است. مالیات در محاسبه فیش با پلکان مالیاتی به‌دقت محاسبه می‌شود.
          </p>
        </CardContent>
      </Card>

      {/* تنظیمات */}
      <Card>
        <CardContent className="p-5">
          <h2 className="font-semibold mb-3">تنظیمات حکم</h2>
          <div className="space-y-3">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={insuranceIncludes}
                onChange={(e) => setInsuranceIncludes(e.target.checked)}
                className="h-4 w-4 mt-0.5 accent-[var(--brand-primary)]"
              />
              <div>
                <span className="text-sm font-medium">شامل بیمه تأمین اجتماعی</span>
                <p className="text-xs text-[var(--text-tertiary)]">
                  در صورت فعال بودن، سهم بیمه کارمند (۷٪) از حقوق کسر و سهم کارفرما (۲۰٪ + ۳٪ بیکاری) به‌عنوان هزینه ثبت می‌شود.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={taxIncludes}
                onChange={(e) => setTaxIncludes(e.target.checked)}
                className="h-4 w-4 mt-0.5 accent-[var(--brand-primary)]"
              />
              <div>
                <span className="text-sm font-medium">شامل مالیات بر حقوق</span>
                <p className="text-xs text-[var(--text-tertiary)]">
                  در صورت فعال بودن، مالیات طبق پلکان تنظیمات محاسبه و از حقوق کسر می‌شود.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 mt-0.5 accent-[var(--brand-primary)]"
              />
              <div>
                <span className="text-sm font-medium">حکم فعال</span>
                <p className="text-xs text-[var(--text-tertiary)]">
                  در صورت فعال بودن، سایر احکام {selectedEmployee ? `«${selectedEmployee.full_name}»` : 'این پرسنل'} خودکار غیرفعال می‌شود.
                </p>
              </div>
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <FormField label="یادداشت">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ذخیره حکم
        </Button>
      </div>
    </form>
  );
}
