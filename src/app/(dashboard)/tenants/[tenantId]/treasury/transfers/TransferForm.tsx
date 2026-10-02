'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, ArrowLeft } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input, Label } from '@/components/ui';
import { createTransferAction } from '@/features/treasury/actions';
import { CashBoxPicker } from '@/features/treasury/components/CashBoxPicker';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import { cn } from '@/lib/utils';
import type { CashBox, BankAccount, TreasuryAccountType, TreasuryMethod } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = { tenantId: string; fiscalYearId: string };

export function TransferForm({ tenantId, fiscalYearId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [transferDate, setTransferDate] = useState(today);

  const [fromType, setFromType] = useState<TreasuryAccountType>('cash_box');
  const [fromCashBox, setFromCashBox] = useState<CashBox | null>(null);
  const [fromBank, setFromBank] = useState<BankAccount | null>(null);

  const [toType, setToType] = useState<TreasuryAccountType>('bank_account');
  const [toCashBox, setToCashBox] = useState<CashBox | null>(null);
  const [toBank, setToBank] = useState<BankAccount | null>(null);

  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('0');
  const [feeAccountId, setFeeAccountId] = useState('');
  const [method, setMethod] = useState<TreasuryMethod>('transfer');
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');

  const submit = () => {
    setError(null);

    if (!amount || Number(amount) <= 0) {
      setError('مبلغ باید مثبت باشد');
      return;
    }
    if (fromType === 'cash_box' && !fromCashBox) { setError('صندوق مبدا را انتخاب کنید'); return; }
    if (fromType === 'bank_account' && !fromBank) { setError('بانک مبدا را انتخاب کنید'); return; }
    if (toType === 'cash_box' && !toCashBox) { setError('صندوق مقصد را انتخاب کنید'); return; }
    if (toType === 'bank_account' && !toBank) { setError('بانک مقصد را انتخاب کنید'); return; }
    if (Number(fee) > 0 && !feeAccountId) {
      setError('برای کارمزد، شناسه حساب هزینه را وارد کنید');
      return;
    }

    startTransition(async () => {
      const result = await createTransferAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        transfer_date: transferDate,
        from_type: fromType,
        from_cash_box_id: fromType === 'cash_box' ? fromCashBox!.id : null,
        from_bank_id: fromType === 'bank_account' ? fromBank!.id : null,
        to_type: toType,
        to_cash_box_id: toType === 'cash_box' ? toCashBox!.id : null,
        to_bank_id: toType === 'bank_account' ? toBank!.id : null,
        amount, fee, fee_account_id: feeAccountId || null,
        method, reference, description,
      });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/transfers`);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label required>تاریخ</Label>
            <JalaliDateInput value={transferDate} onChange={(isoDate) => setTransferDate(isoDate)} />
          </div>
          <div>
            <Label required>روش</Label>
            <select value={method} onChange={(e) => setMethod(e.target.value as TreasuryMethod)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm focus:border-[var(--text-primary)] focus:outline-none">
              <option value="transfer">حواله</option>
              <option value="cash">نقدی</option>
              <option value="online">آنلاین</option>
              <option value="card">کارت</option>
              <option value="other">سایر</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div>
            <Label required>از حساب</Label>
            <div className="flex gap-1 mb-2">
              <button type="button" onClick={() => { setFromType('cash_box'); setFromBank(null); }}
                aria-pressed={fromType === 'cash_box'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs transition-all',
                  fromType === 'cash_box'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>صندوق</button>
              <button type="button" onClick={() => { setFromType('bank_account'); setFromCashBox(null); }}
                aria-pressed={fromType === 'bank_account'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs transition-all',
                  fromType === 'bank_account'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>بانک</button>
            </div>
            {fromType === 'cash_box'
              ? <CashBoxPicker tenantId={tenantId} value={fromCashBox} onChange={setFromCashBox} />
              : <BankAccountPicker tenantId={tenantId} value={fromBank} onChange={setFromBank} />}
          </div>
          <div className="flex items-center justify-center h-11 px-3">
            <ArrowLeft size={20} className="text-[var(--text-tertiary)]" />
          </div>
          <div>
            <Label required>به حساب</Label>
            <div className="flex gap-1 mb-2">
              <button type="button" onClick={() => { setToType('cash_box'); setToBank(null); }}
                aria-pressed={toType === 'cash_box'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs transition-all',
                  toType === 'cash_box'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>صندوق</button>
              <button type="button" onClick={() => { setToType('bank_account'); setToCashBox(null); }}
                aria-pressed={toType === 'bank_account'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs transition-all',
                  toType === 'bank_account'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>بانک</button>
            </div>
            {toType === 'cash_box'
              ? <CashBoxPicker tenantId={tenantId} value={toCashBox} onChange={setToCashBox} />
              : <BankAccountPicker tenantId={tenantId} value={toBank} onChange={setToBank} />}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label required>مبلغ انتقال</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" type="number" />
          </div>
          <div>
            <Label>کارمزد بانکی</Label>
            <Input value={fee} onChange={(e) => setFee(e.target.value)} dir="ltr" type="number" />
          </div>
          {Number(fee) > 0 && (
            <div className="md:col-span-2">
              <Label required>حساب کارمزد (UUID)</Label>
              <Input value={feeAccountId} onChange={(e) => setFeeAccountId(e.target.value)} dir="ltr" placeholder="حساب هزینه کارمزد بانکی" />
            </div>
          )}
          <div>
            <Label>شماره مرجع</Label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label>شرح</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={() => router.back()}>انصراف</Button>
          <Button variant="primary" iconStart={<Save size={14} />} onClick={submit} loading={pending}>ثبت انتقال</Button>
        </div>
      </CardContent>
    </Card>
  );
}
