'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Pencil, X as XIcon, Save, CheckCircle, MinusCircle, Trash2, Plus, Trash,
} from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  updateContractAction, activateContractAction,
  deactivateContractAction, deleteContractAction,
} from '@/features/payroll/actions';
import type {
  EmploymentContract, ContractType, OtherAllowance,
} from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  contract: EmploymentContract;
};

type OtherRow = OtherAllowance & { uid: string };

const TYPE_OPTIONS: { value: ContractType; label: string }[] = [
  { value: 'permanent', label: 'دائم' },
  { value: 'temporary', label: 'موقت' },
  { value: 'project',   label: 'پروژه‌ای' },
  { value: 'hourly',    label: 'ساعتی' },
];

function newOther(): OtherRow {
  return { uid: Math.random().toString(36).slice(2), title: '', amount: '0' };
}

export function ContractActions({ tenantId, contract }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  // Edit state
  const [contractType, setContractType] = useState<ContractType>(contract.contract_type);
  const [startDate, setStartDate] = useState(contract.start_date);
  const [endDate, setEndDate] = useState(contract.end_date ?? '');
  const [workingDays, setWorkingDays] = useState(String(contract.working_days_per_month));
  const [workingHours, setWorkingHours] = useState(contract.working_hours_per_day);
  const [baseSalary, setBaseSalary] = useState(contract.base_salary);
  const [housing, setHousing] = useState(contract.housing_allowance);
  const [food, setFood] = useState(contract.food_allowance);
  const [child, setChild] = useState(contract.child_allowance_per_child);
  const [transportation, setTransportation] = useState(contract.transportation_allowance);
  const [others, setOthers] = useState<OtherRow[]>(() =>
    contract.other_allowances.map((o) => ({
      uid: Math.random().toString(36).slice(2),
      title: o.title,
      amount: o.amount,
    })),
  );
  const [insuranceIncludes, setInsuranceIncludes] = useState(contract.insurance_includes);
  const [taxIncludes, setTaxIncludes] = useState(contract.tax_includes);
  const [isActive, setIsActive] = useState(contract.is_active);
  const [notes, setNotes] = useState(contract.notes);
  const [positionId, setPositionId] = useState(contract.position_id ?? '');

  const [error, setError] = useState<string | null>(null);

  function updateOther(uid: string, patch: Partial<OtherRow>) {
    setOthers((rows) => rows.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function addOther() {
    setOthers((rows) => [...rows, newOther()]);
  }

  function removeOther(uid: string) {
    setOthers((rows) => rows.filter((r) => r.uid !== uid));
  }

  function onSave() {
    setError(null);
    const wd = parseInt(workingDays);
    if (!wd || wd < 1 || wd > 31) {
      setError('روزهای کاری ماه باید بین ۱ تا ۳۱ باشد');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('تاریخ پایان نمی‌تواند قبل از شروع باشد');
      return;
    }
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
      const r = await updateContractAction(tenantId, contract.id, {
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
      setEditing(false);
      router.refresh();
    });
  }

  async function onActivate() {
    if (!await confirmAction('این حکم فعال شود؟ سایر احکام این پرسنل خودکار غیرفعال می‌شوند.')) return;
    startTransition(async () => {
      const r = await activateContractAction(tenantId, contract.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDeactivate() {
    if (!await confirmAction('این حکم غیرفعال شود؟')) return;
    startTransition(async () => {
      const r = await deactivateContractAction(tenantId, contract.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction('این حکم حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteContractAction(tenantId, contract.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/contracts`);
    });
  }

  if (!editing) {
    return (
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" size="sm" onClick={() => setEditing(true)} iconStart={<Pencil size={13} />}>
          ویرایش
        </Button>
        {contract.is_active
          ? (
            <Button variant="outline" size="sm" onClick={onDeactivate} loading={pending} iconStart={<MinusCircle size={13} />}>
              غیرفعال‌سازی
            </Button>
          )
          : (
            <Button variant="outline" size="sm" onClick={onActivate} loading={pending} iconStart={<CheckCircle size={13} />}>
              فعال‌سازی
            </Button>
          )}
        <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
          حذف
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full mt-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">ویرایش حکم</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={pending} iconStart={<XIcon size={13} />}>
            انصراف
          </Button>
          <Button size="sm" onClick={onSave} loading={pending} iconStart={<Save size={13} />}>
            ذخیره
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
        <FormField label="تاریخ شروع" required>
          <JalaliDateInput value={startDate} onChange={(isoDate) => setStartDate(isoDate)} required />
        </FormField>
        <FormField label="تاریخ پایان">
          <JalaliDateInput value={endDate} onChange={(isoDate) => setEndDate(isoDate)} />
        </FormField>
        <FormField label="روزهای کاری ماه" required>
          <Input type="number" value={workingDays} onChange={(e) => setWorkingDays(e.target.value)} dir="ltr" min={1} max={31} required />
        </FormField>
        <FormField label="ساعات کاری روزانه">
          <Input type="number" value={workingHours} onChange={(e) => setWorkingHours(e.target.value)} dir="ltr" min={0} step="0.5" />
        </FormField>
        <FormField label="حقوق پایه">
          <Input type="number" value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="حق مسکن">
          <Input type="number" value={housing} onChange={(e) => setHousing(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="بن خواروبار">
          <Input type="number" value={food} onChange={(e) => setFood(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="حق اولاد (هر فرزند)">
          <Input type="number" value={child} onChange={(e) => setChild(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="ایاب و ذهاب">
          <Input type="number" value={transportation} onChange={(e) => setTransportation(e.target.value)} dir="ltr" min={0} />
        </FormField>
      </div>

      {/* Other allowances */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold">سایر مزایای ثابت</h3>
          <Button type="button" size="sm" variant="outline" onClick={addOther} iconStart={<Plus size={11} />}>
            افزودن
          </Button>
        </div>
        {others.length === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)]">مزیت اضافی ثبت نشده</p>
        ) : (
          <div className="space-y-2">
            {others.map((o) => (
              <div key={o.uid} className="flex gap-2 items-center">
                <Input value={o.title} onChange={(e) => updateOther(o.uid, { title: e.target.value })} placeholder="عنوان" className="flex-1" />
                <Input type="number" value={o.amount} onChange={(e) => updateOther(o.uid, { amount: e.target.value })} placeholder="مبلغ" dir="ltr" min={0} className="w-40" />
                <button type="button" onClick={() => removeOther(o.uid)} className="p-2 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)]">
                  <Trash size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={insuranceIncludes} onChange={(e) => setInsuranceIncludes(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
          <span className="text-sm">شامل بیمه تأمین اجتماعی</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={taxIncludes} onChange={(e) => setTaxIncludes(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
          <span className="text-sm">شامل مالیات بر حقوق</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
          <span className="text-sm">حکم فعال (سایر احکام پرسنل خودکار غیرفعال می‌شوند)</span>
        </label>
      </div>

      <FormField label="یادداشت">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FormField>

      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}
