'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Pencil, X as XIcon, Save, MinusCircle, Trash2,
} from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  updateLoanAction, cancelLoanAction, deleteLoanAction,
} from '@/features/payroll/actions';
import type { Loan, LoanType } from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  loan: Loan;
};

const TYPE_OPTIONS: { value: LoanType; label: string }[] = [
  { value: 'personal',       label: 'شخصی' },
  { value: 'salary_advance', label: 'مساعده حقوق' },
  { value: 'emergency',      label: 'ضروری' },
  { value: 'other',          label: 'سایر' },
];

export function LoanActions({ tenantId, loan }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  const [loanType, setLoanType] = useState<LoanType>(loan.loan_type);
  const [installmentAmount, setInstallmentAmount] = useState(loan.installment_amount);
  const [installmentCount, setInstallmentCount] = useState(String(loan.installment_count));
  const [startDate, setStartDate] = useState(loan.start_date);
  const [notes, setNotes] = useState(loan.notes);
  const [error, setError] = useState<string | null>(null);

  const canEdit = loan.status === 'active';
  const canCancel = loan.status === 'active';
  const canDelete = loan.paid_installments === 0;

  function onSave() {
    setError(null);
    const ia = Number(installmentAmount);
    const ic = parseInt(installmentCount);
    if (!ia || ia <= 0) {
      setError('مبلغ هر قسط باید مثبت باشد');
      return;
    }
    if (!ic || ic < loan.paid_installments) {
      setError(`تعداد اقساط نمی‌تواند کمتر از ${loan.paid_installments} (قسط‌های پرداخت‌شده) باشد`);
      return;
    }
    startTransition(async () => {
      const r = await updateLoanAction(tenantId, loan.id, {
        loan_type: loanType,
        installment_amount: installmentAmount,
        installment_count: ic,
        start_date: startDate,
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

  async function onCancel() {
    if (!await confirmAction('این وام لغو شود؟ پس از این، اقساط آن از فیش حقوقی کسر نخواهد شد.')) return;
    startTransition(async () => {
      const r = await cancelLoanAction(tenantId, loan.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction('این وام به‌طور کامل حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteLoanAction(tenantId, loan.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/loans`);
    });
  }

  if (!editing) {
    return (
      <div className="flex gap-2 flex-wrap">
        {canEdit && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} iconStart={<Pencil size={13} />}>
            ویرایش
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" size="sm" onClick={onCancel} loading={pending} iconStart={<MinusCircle size={13} />}>
            لغو وام
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card className="w-full md:w-[480px]">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">ویرایش وام</h3>
          <button onClick={() => setEditing(false)} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
            <XIcon size={16} />
          </button>
        </div>
        <FormField label="نوع وام">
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
        <div className="grid grid-cols-2 gap-3">
          <FormField label="مبلغ هر قسط" required>
            <MoneyInput value={installmentAmount} onChange={(value) => setInstallmentAmount(value)} required />
          </FormField>
          <FormField label="تعداد اقساط" required>
            <Input type="number" value={installmentCount} onChange={(e) => setInstallmentCount(e.target.value)} dir="ltr" min={loan.paid_installments || 1} required />
          </FormField>
        </div>
        <FormField label="تاریخ شروع">
          <JalaliDateInput value={startDate} onChange={(isoDate) => setStartDate(isoDate)} />
        </FormField>
        <FormField label="یادداشت">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={pending}>انصراف</Button>
          <Button size="sm" onClick={onSave} loading={pending} iconStart={<Save size={13} />}>
            ذخیره
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
