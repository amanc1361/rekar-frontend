'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Pencil, X as XIcon, Save, UserCheck, UserX, LogOut, Trash2,
} from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import {
  updateEmployeeAction, terminateEmployeeAction,
  activateEmployeeAction, deactivateEmployeeAction, deleteEmployeeAction,
} from '@/features/payroll/actions';
import type {
  Employee, Department, Position, EmployeeGender, MaritalStatus,
} from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  employee: Employee;
  departments: Department[];
  positions: Position[];
};

export function EmployeeDetailClient({ tenantId, employee, departments, positions }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [pending, startTransition] = useTransition();

  // Edit form state
  const [firstName, setFirstName] = useState(employee.first_name);
  const [lastName, setLastName] = useState(employee.last_name);
  const [fatherName, setFatherName] = useState(employee.father_name);
  const [birthDate, setBirthDate] = useState(employee.birth_date ?? '');
  const [gender, setGender] = useState<EmployeeGender | ''>(employee.gender ?? '');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | ''>(employee.marital_status ?? '');
  const [dependentCount, setDependentCount] = useState(String(employee.dependent_count));
  const [childCount, setChildCount] = useState(String(employee.child_count));
  const [phone, setPhone] = useState(employee.phone);
  const [email, setEmail] = useState(employee.email);
  const [address, setAddress] = useState(employee.address);
  const [bankName, setBankName] = useState(employee.bank_name);
  const [bankAccountNo, setBankAccountNo] = useState(employee.bank_account_no);
  const [bankSheba, setBankSheba] = useState(employee.bank_sheba);
  const [insuranceNo, setInsuranceNo] = useState(employee.insurance_no);
  const [taxFileNo, setTaxFileNo] = useState(employee.tax_file_no);
  const [departmentId, setDepartmentId] = useState(employee.department_id ?? '');
  const [positionId, setPositionId] = useState(employee.position_id ?? '');
  const [notes, setNotes] = useState(employee.notes);

  // Terminate state
  const [termDate, setTermDate] = useState(new Date().toISOString().slice(0, 10));
  const [termReason, setTermReason] = useState('');

  const [error, setError] = useState<string | null>(null);

  function onSave() {
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('نام و نام خانوادگی الزامی‌اند');
      return;
    }
    startTransition(async () => {
      const r = await updateEmployeeAction(tenantId, employee.id, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        father_name: fatherName.trim() || undefined,
        birth_date: birthDate || undefined,
        gender: gender || undefined,
        marital_status: maritalStatus || undefined,
        dependent_count: parseInt(dependentCount) || 0,
        child_count: parseInt(childCount) || 0,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        bank_name: bankName.trim() || undefined,
        bank_account_no: bankAccountNo.trim() || undefined,
        bank_sheba: bankSheba.trim() || undefined,
        insurance_no: insuranceNo.trim() || undefined,
        tax_file_no: taxFileNo.trim() || undefined,
        department_id: departmentId || undefined,
        position_id: positionId || undefined,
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

  function onTerminate() {
    setError(null);
    if (!termDate) {
      setError('تاریخ پایان همکاری الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await terminateEmployeeAction(tenantId, employee.id, {
        termination_date: termDate,
        termination_reason: termReason.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setTerminating(false);
      router.refresh();
    });
  }

  function onActivate() {
    startTransition(async () => {
      const r = await activateEmployeeAction(tenantId, employee.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDeactivate() {
    if (!await confirmAction('این پرسنل غیرفعال شود؟')) return;
    startTransition(async () => {
      const r = await deactivateEmployeeAction(tenantId, employee.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction('این پرسنل حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteEmployeeAction(tenantId, employee.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/employees`);
    });
  }

  // Action buttons only (no edit mode)
  if (!editing && !terminating) {
    return (
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setEditing(true)} iconStart={<Pencil size={13} />}>
          ویرایش
        </Button>
        {employee.status === 'active' && (
          <>
            <Button variant="outline" size="sm" onClick={onDeactivate} loading={pending} iconStart={<UserX size={13} />}>
              غیرفعال
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTerminating(true)} iconStart={<LogOut size={13} />}>
              پایان همکاری
            </Button>
          </>
        )}
        {employee.status === 'inactive' && (
          <Button variant="outline" size="sm" onClick={onActivate} loading={pending} iconStart={<UserCheck size={13} />}>
            فعال‌سازی
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
          حذف
        </Button>
      </div>
    );
  }

  // Termination form
  if (terminating) {
    return (
      <div className="w-full md:w-96 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 space-y-3">
        <h3 className="font-semibold text-sm">ثبت پایان همکاری</h3>
        <FormField label="تاریخ پایان همکاری" required>
          <JalaliDateInput value={termDate} onChange={(isoDate) => setTermDate(isoDate)} required />
        </FormField>
        <FormField label="دلیل">
          <Input value={termReason} onChange={(e) => setTermReason(e.target.value)} placeholder="استعفا / اخراج / ..." />
        </FormField>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setTerminating(false)} disabled={pending}>انصراف</Button>
          <Button size="sm" onClick={onTerminate} loading={pending}>ثبت</Button>
        </div>
      </div>
    );
  }

  // Edit mode — inline overlay form (renders below header summary, replacing the cards)
  return (
    <div className="w-full mt-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">ویرایش پرسنل</h2>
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
        <FormField label="نام" required>
          <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
        </FormField>
        <FormField label="نام خانوادگی" required>
          <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
        </FormField>
        <FormField label="نام پدر">
          <Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
        </FormField>
        <FormField label="تاریخ تولد">
          <JalaliDateInput value={birthDate} onChange={(isoDate) => setBirthDate(isoDate)} />
        </FormField>
        <FormField label="جنسیت">
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as EmployeeGender | '')}
            className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          >
            <option value="">—</option>
            <option value="male">مرد</option>
            <option value="female">زن</option>
          </select>
        </FormField>
        <FormField label="وضعیت تأهل">
          <select
            value={maritalStatus}
            onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus | '')}
            className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          >
            <option value="">—</option>
            <option value="single">مجرد</option>
            <option value="married">متأهل</option>
            <option value="divorced">مطلقه</option>
            <option value="widowed">بیوه</option>
          </select>
        </FormField>
        <FormField label="افراد تحت تکفل">
          <Input type="number" value={dependentCount} onChange={(e) => setDependentCount(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="تعداد فرزندان">
          <Input type="number" value={childCount} onChange={(e) => setChildCount(e.target.value)} dir="ltr" min={0} />
        </FormField>
        <FormField label="دپارتمان">
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          >
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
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
        <FormField label="موبایل">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="ایمیل">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="آدرس" className="md:col-span-2">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </FormField>
        <FormField label="نام بانک">
          <Input value={bankName} onChange={(e) => setBankName(e.target.value)} />
        </FormField>
        <FormField label="شماره حساب">
          <Input value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="شماره شبا" className="md:col-span-2">
          <Input value={bankSheba} onChange={(e) => setBankSheba(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="شماره بیمه">
          <Input value={insuranceNo} onChange={(e) => setInsuranceNo(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="شماره پرونده مالیاتی">
          <Input value={taxFileNo} onChange={(e) => setTaxFileNo(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="یادداشت" className="md:col-span-2">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}
