'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Pencil, X as XIcon, Save, CreditCard, Trash2, Plus, Trash,
} from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  updateSlipAction, paySlipAction, deleteSlipAction,
} from '@/features/payroll/actions';
import type {
  PayrollSlip, OtherDeduction, PayrollPaymentMethod,
} from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  slip: PayrollSlip;
};

type OtherRow = OtherDeduction & { uid: string };

function newOther(): OtherRow {
  return { uid: Math.random().toString(36).slice(2), title: '', amount: '0' };
}

const PAYMENT_OPTIONS: { value: PayrollPaymentMethod; label: string }[] = [
  { value: 'bank_transfer', label: 'حواله بانکی' },
  { value: 'cash',          label: 'نقدی' },
  { value: 'cheque',        label: 'چک' },
];

export function SlipDetailClient({ tenantId, slip }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<'idle' | 'edit' | 'pay'>('idle');
  const [pending, startTransition] = useTransition();

  // Edit state
  const [workingDays, setWorkingDays] = useState(slip.working_days);
  const [vacationDays, setVacationDays] = useState(slip.vacation_days);
  const [sickDays, setSickDays] = useState(slip.sick_days);
  const [unpaidDays, setUnpaidDays] = useState(slip.unpaid_leave_days);
  const [overtimeHours, setOvertimeHours] = useState(slip.overtime_hours);
  const [bonus, setBonus] = useState(slip.bonus);
  const [loanDed, setLoanDed] = useState(slip.loan_deduction);
  const [advanceDed, setAdvanceDed] = useState(slip.advance_deduction);
  const [otherDeds, setOtherDeds] = useState<OtherRow[]>(() =>
    slip.other_deductions.map((d) => ({
      uid: Math.random().toString(36).slice(2),
      title: d.title,
      amount: d.amount,
    })),
  );
  const [notes, setNotes] = useState(slip.notes);

  // Pay state
  const [payMethod, setPayMethod] = useState<PayrollPaymentMethod>('bank_transfer');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');

  const [error, setError] = useState<string | null>(null);

  const canEdit = slip.status !== 'paid' && slip.status !== 'cancelled';
  const canPay = slip.status === 'finalized';

  function updateOther(uid: string, patch: Partial<OtherRow>) {
    setOtherDeds((rows) => rows.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function addOther() {
    setOtherDeds((rows) => [...rows, newOther()]);
  }

  function removeOther(uid: string) {
    setOtherDeds((rows) => rows.filter((r) => r.uid !== uid));
  }

  function onSaveEdit() {
    setError(null);
    const validOthers: OtherDeduction[] = [];
    for (const o of otherDeds) {
      if (!o.title.trim() && !o.amount) continue;
      if (!o.title.trim()) {
        setError('عنوان کسر متفرقه نمی‌تواند خالی باشد');
        return;
      }
      validOthers.push({ title: o.title.trim(), amount: o.amount || '0' });
    }
    startTransition(async () => {
      const r = await updateSlipAction(tenantId, slip.id, {
        working_days: workingDays || '0',
        vacation_days: vacationDays || '0',
        sick_days: sickDays || '0',
        unpaid_leave_days: unpaidDays || '0',
        overtime_hours: overtimeHours || '0',
        bonus: bonus || '0',
        loan_deduction: loanDed || '0',
        advance_deduction: advanceDed || '0',
        other_deductions: validOthers,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setMode('idle');
      router.refresh();
    });
  }

  function onPay() {
    setError(null);
    if (!payDate) {
      setError('تاریخ پرداخت الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await paySlipAction(tenantId, slip.id, {
        payment_method: payMethod,
        payment_date: payDate,
        payment_ref: payRef.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setMode('idle');
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction('فیش حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteSlipAction(tenantId, slip.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/periods/${slip.period_id}`);
    });
  }

  if (mode === 'idle') {
    return (
      <>
        {canEdit && (
          <Button variant="outline" size="sm" onClick={() => setMode('edit')} iconStart={<Pencil size={13} />}>
            ویرایش
          </Button>
        )}
        {canPay && (
          <Button size="sm" onClick={() => setMode('pay')} iconStart={<CreditCard size={13} />}>
            ثبت پرداخت
          </Button>
        )}
        {canEdit && (
          <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        )}
      </>
    );
  }

  if (mode === 'pay') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setMode('idle')}>
        <div className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-primary)] p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">ثبت پرداخت فیش</h3>
            <button onClick={() => setMode('idle')} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
              <XIcon size={16} />
            </button>
          </div>
          <div className="space-y-3">
            <FormField label="روش پرداخت" required>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PayrollPaymentMethod)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                {PAYMENT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </FormField>
            <FormField label="تاریخ پرداخت" required>
              <JalaliDateInput value={payDate} onChange={(isoDate) => setPayDate(isoDate)} required />
            </FormField>
            <FormField label="مرجع / شماره تراکنش" hint="اختیاری">
              <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} dir="ltr" />
            </FormField>
            {error && <Alert variant="danger">{error}</Alert>}
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" size="sm" onClick={() => setMode('idle')} disabled={pending}>انصراف</Button>
            <Button size="sm" onClick={onPay} loading={pending} iconStart={<CreditCard size={13} />}>
              تأیید پرداخت
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'edit'
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-auto" onClick={() => setMode('idle')}>
      <Card className="max-w-2xl w-full my-8" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg">ویرایش فیش {slip.slip_no}</h3>
            <button onClick={() => setMode('idle')} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
              <XIcon size={16} />
            </button>
          </div>

          <p className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-secondary)] rounded p-2">
            * با ذخیره، فیش به‌طور خودکار با همان حکم و تنظیمات سال دوباره محاسبه می‌شود.
          </p>

          <div>
            <h4 className="text-sm font-semibold mb-2">روزها</h4>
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
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">اضافه‌کاری و پاداش</h4>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="ساعات اضافه‌کاری">
                <Input type="number" value={overtimeHours} onChange={(e) => setOvertimeHours(e.target.value)} dir="ltr" min={0} step="0.5" />
              </FormField>
              <FormField label="پاداش (ریال)">
                <Input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} dir="ltr" min={0} />
              </FormField>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">کسورات</h4>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <FormField label="قسط وام">
                <Input type="number" value={loanDed} onChange={(e) => setLoanDed(e.target.value)} dir="ltr" min={0} />
              </FormField>
              <FormField label="مساعده">
                <Input type="number" value={advanceDed} onChange={(e) => setAdvanceDed(e.target.value)} dir="ltr" min={0} />
              </FormField>
            </div>

            <div className="flex items-center justify-between mb-2">
              <h5 className="text-xs font-semibold text-[var(--text-tertiary)]">سایر کسورات</h5>
              <Button type="button" size="sm" variant="outline" onClick={addOther} iconStart={<Plus size={11} />}>
                افزودن
              </Button>
            </div>
            {otherDeds.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)]">کسری ثبت نشده</p>
            ) : (
              <div className="space-y-2">
                {otherDeds.map((o) => (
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

          <FormField label="یادداشت">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setMode('idle')} disabled={pending}>انصراف</Button>
            <Button size="sm" onClick={onSaveEdit} loading={pending} iconStart={<Save size={13} />}>
              ذخیره و محاسبه مجدد
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
