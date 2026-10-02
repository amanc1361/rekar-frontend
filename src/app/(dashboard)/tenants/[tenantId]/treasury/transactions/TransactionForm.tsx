'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input, Label } from '@/components/ui';
import { createTransactionAction } from '@/features/treasury/actions';
import { CashBoxPicker } from '@/features/treasury/components/CashBoxPicker';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { CounterpartyBalance } from '@/features/treasury/components/CounterpartyBalance';
import { cn } from '@/lib/utils';
import type { CashBox, BankAccount, LedgerAccount, TreasuryAccountType, TreasuryDirection, TreasuryMethod } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  fiscalYearId: string;
};

export function TransactionForm({ tenantId, fiscalYearId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [transactionDate, setTransactionDate] = useState(today);
  const [direction, setDirection] = useState<TreasuryDirection>('in');
  const [method, setMethod] = useState<TreasuryMethod>('cash');
  const [accountType, setAccountType] = useState<TreasuryAccountType>('cash_box');
  const [cashBox, setCashBox] = useState<CashBox | null>(null);
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [amount, setAmount] = useState('');
  const [counterparty, setCounterparty] = useState<LedgerAccount | null>(null);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');

  const submit = () => {
    setError(null);

    if (!amount || Number(amount) <= 0) {
      setError('مبلغ باید بزرگ‌تر از صفر باشد');
      return;
    }
    if (accountType === 'cash_box' && !cashBox) {
      setError('صندوق را انتخاب کنید');
      return;
    }
    if (accountType === 'bank_account' && !bank) {
      setError('حساب بانکی را انتخاب کنید');
      return;
    }
    if (!counterparty) {
      setError('حساب طرف مقابل را انتخاب کنید');
      return;
    }

    startTransition(async () => {
      const result = await createTransactionAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        transaction_date: transactionDate,
        direction, method, account_type: accountType,
        cash_box_id: accountType === 'cash_box' ? cashBox!.id : null,
        bank_account_id: accountType === 'bank_account' ? bank!.id : null,
        amount, currency_code: 'IRR',
        counterparty_account_id: counterparty.id,
        reference, description,
      });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/transactions`);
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
            <Label required>نوع تراکنش</Label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDirection('in')}
                className={`flex-1 h-11 rounded-md border text-sm font-medium transition-colors ${
                  direction === 'in'
                    ? 'bg-[var(--success-bg)] border-[var(--success)] text-[var(--success)]'
                    : 'bg-[var(--bg-primary)] border-[var(--border-primary)]'
                }`}>دریافت</button>
              <button type="button" onClick={() => setDirection('out')}
                className={`flex-1 h-11 rounded-md border text-sm font-medium transition-colors ${
                  direction === 'out'
                    ? 'bg-[var(--danger-bg)] border-[var(--danger)] text-[var(--danger)]'
                    : 'bg-[var(--bg-primary)] border-[var(--border-primary)]'
                }`}>پرداخت</button>
            </div>
          </div>

          <div>
            <Label required>تاریخ</Label>
            <JalaliDateInput value={transactionDate} onChange={(isoDate) => setTransactionDate(isoDate)} />
          </div>

          <div>
            <Label required>روش</Label>
            <select value={method} onChange={(e) => setMethod(e.target.value as TreasuryMethod)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm focus:border-[var(--text-primary)] focus:outline-none">
              <option value="cash">نقدی</option>
              <option value="transfer">حواله</option>
              <option value="card">کارت</option>
              <option value="pos">دستگاه POS</option>
              <option value="online">پرداخت آنلاین</option>
              <option value="cheque">چک</option>
              <option value="other">سایر</option>
            </select>
          </div>

          <div>
            <Label required>حساب</Label>
            <div className="flex gap-2 mb-2">
              <button type="button" onClick={() => { setAccountType('cash_box'); setBank(null); }}
                aria-pressed={accountType === 'cash_box'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs font-medium transition-all',
                  accountType === 'cash_box'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>صندوق</button>
              <button type="button" onClick={() => { setAccountType('bank_account'); setCashBox(null); }}
                aria-pressed={accountType === 'bank_account'}
                className={cn(
                  'flex-1 h-9 rounded-md border-2 text-xs font-medium transition-all',
                  accountType === 'bank_account'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)]',
                )}>بانک</button>
            </div>
            {accountType === 'cash_box'
              ? <CashBoxPicker tenantId={tenantId} value={cashBox} onChange={setCashBox} />
              : <BankAccountPicker tenantId={tenantId} value={bank} onChange={setBank} />}
          </div>

          <div className="md:col-span-2">
            <Label required>مبلغ</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" type="number" placeholder="0" />
          </div>

          <div className="md:col-span-2">
            <Label required>حساب طرف مقابل</Label>
            <AccountPicker
              tenantId={tenantId}
              value={counterparty}
              onChange={setCounterparty}
              postableOnly
              placeholder={direction === 'in' ? 'جستجوی حساب درآمد/طرف‌حساب...' : 'جستجوی حساب هزینه/بدهی...'}
            />
            <p className="text-[10px] text-[var(--text-tertiary)] mt-1">
              {direction === 'in'
                ? 'برای دریافت: حساب درآمد، یا طرف‌حساب بدهکار (مشتری)'
                : 'برای پرداخت: حساب هزینه، بدهی، یا طرف‌حساب بستانکار (تأمین‌کننده)'}
            </p>
            <CounterpartyBalance tenantId={tenantId} accountId={counterparty?.id ?? null} fiscalYearId={fiscalYearId} />
          </div>

          <div>
            <Label>شماره مرجع</Label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} dir="ltr" placeholder="شماره پیگیری" />
          </div>

          <div className="md:col-span-2">
            <Label>شرح</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="شرح تراکنش" />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={() => router.back()}>انصراف</Button>
          <Button variant="primary" iconStart={<Save size={14} />} onClick={submit} loading={pending}>ثبت تراکنش</Button>
        </div>
      </CardContent>
    </Card>
  );
}
