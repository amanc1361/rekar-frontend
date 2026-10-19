'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { createEmployeeAction } from '@/features/payroll/actions';
import type {
  Department, Position, EmployeeGender, MaritalStatus,
} from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  departments: Department[];
  positions: Position[];
};

export function CreateEmployeeForm({ tenantId, departments, positions }: Props) {
  const router = useRouter();

  // Personal
  const [personnelCode, setPersonnelCode] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<EmployeeGender | ''>('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | ''>('');
  const [dependentCount, setDependentCount] = useState('0');
  const [childCount, setChildCount] = useState('0');

  // Contact
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Bank
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankSheba, setBankSheba] = useState('');

  // Insurance / Tax
  const [insuranceNo, setInsuranceNo] = useState('');
  const [taxFileNo, setTaxFileNo] = useState('');

  // Job
  const [hireDate, setHireDate] = useState(new Date().toISOString().slice(0, 10));
  const [departmentId, setDepartmentId] = useState('');
  const [positionId, setPositionId] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!nationalId.trim() || nationalId.length !== 10) {
      setError('کد ملی باید دقیقاً ۱۰ رقم باشد');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError('نام و نام خانوادگی الزامی‌اند');
      return;
    }
    if (!hireDate) {
      setError('تاریخ استخدام الزامی است');
      return;
    }

    startTransition(async () => {
      const r = await createEmployeeAction(tenantId, {
        personnel_code: personnelCode.trim() || undefined,
        national_id: nationalId.trim(),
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
        hire_date: hireDate,
        department_id: departmentId || undefined,
        position_id: positionId || undefined,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/employees/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {/* اطلاعات شخصی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات شخصی</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="کد پرسنلی" hint="اگر خالی باشد، خودکار تولید می‌شود">
              <Input value={personnelCode} onChange={(e) => setPersonnelCode(e.target.value)} placeholder="EMP-0001" dir="ltr" />
            </FormField>
            <FormField label="کد ملی" required>
              <Input value={nationalId} onChange={(e) => setNationalId(e.target.value)} maxLength={10} dir="ltr" required />
            </FormField>
            <FormField label="نام پدر">
              <Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="نام" required>
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </FormField>
            <FormField label="نام خانوادگی" required>
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </FormField>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
          </div>
        </CardContent>
      </Card>

      {/* اطلاعات شغلی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات شغلی</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="تاریخ استخدام" required>
              <JalaliDateInput value={hireDate} onChange={(isoDate) => setHireDate(isoDate)} required />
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
          </div>
        </CardContent>
      </Card>

      {/* راه‌های ارتباطی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">راه‌های ارتباطی</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="شماره موبایل">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" placeholder="09xxxxxxxxx" />
            </FormField>
            <FormField label="ایمیل">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
            </FormField>
          </div>
          <FormField label="آدرس">
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {/* اطلاعات بانکی */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات بانکی</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="نام بانک">
              <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="مثل: ملت، صادرات" />
            </FormField>
            <FormField label="شماره حساب">
              <Input value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="شماره شبا" hint="بدون IR — ۲۴ رقم">
              <Input value={bankSheba} onChange={(e) => setBankSheba(e.target.value)} dir="ltr" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* بیمه و مالیات */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">بیمه و مالیات</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="شماره بیمه تأمین اجتماعی">
              <Input value={insuranceNo} onChange={(e) => setInsuranceNo(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="شماره پرونده مالیاتی">
              <Input value={taxFileNo} onChange={(e) => setTaxFileNo(e.target.value)} dir="ltr" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {/* یادداشت */}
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
          ذخیره پرسنل
        </Button>
      </div>
    </form>
  );
}
