'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { X, ArrowDownCircle, ArrowUpCircle, Zap } from 'lucide-react';
import { Alert, Button, Input, Label } from '@/components/ui';
import { createTransactionAction } from '@/features/treasury/actions';
import { CashBoxPicker } from '@/features/treasury/components/CashBoxPicker';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { CounterpartyBalance } from '@/features/treasury/components/CounterpartyBalance';
import { cn } from '@/lib/utils';
import type { CashBox, BankAccount, LedgerAccount, TreasuryAccountType, TreasuryDirection, TreasuryMethod } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYearId: string;
  onClose: () => void;
  onSuccess?: () => void;
};

const METHODS: { value: TreasuryMethod; label: string }[] = [
  { value: 'cash', label: 'نقد' },
  { value: 'transfer', label: 'انتقال' },
  { value: 'card', label: 'کارت' },
  { value: 'pos', label: 'POS' },
  { value: 'cheque', label: 'چک' },
];

/**
 * QuickTransactionDialog — ثبت سریع دریافت/پرداخت در یک نگاه
 * فقط فیلدهای ضروری؛ برای ثبت سریع روزمره
 */
export function QuickTransactionDialog({ tenantId, fiscalYearId, onClose, onSuccess }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [direction, setDirection] = useState<TreasuryDirection>('in');
  const [method, setMethod] = useState<TreasuryMethod>('cash');
  const [accountType, setAccountType] = useState<TreasuryAccountType>('cash_box');
  const [cashBox, setCashBox] = useState<CashBox | null>(null);
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [amount, setAmount] = useState('');
  const [counterparty, setCounterparty] = useState<LedgerAccount | null>(null);
  const [description, setDescription] = useState('');

  const submit = () => {
    setError(null);
    if (!amount || Number(amount) <= 0) { setError('مبلغ باید بزرگ‌تر از صفر باشد'); return; }
    if (accountType === 'cash_box' && !cashBox) { setError('صندوق را انتخاب کنید'); return; }
    if (accountType === 'bank_account' && !bank) { setError('حساب بانکی را انتخاب کنید'); return; }
    if (!counterparty) { setError('حساب طرف مقابل را انتخاب کنید'); return; }

    startTransition(async () => {
      const result = await createTransactionAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        transaction_date: today,
        direction, method, account_type: accountType,
        cash_box_id: accountType === 'cash_box' ? cashBox!.id : null,
        bank_account_id: accountType === 'bank_account' ? bank!.id : null,
        amount, currency_code: 'IRR',
        counterparty_account_id: counterparty.id,
        description,
      });
      if (result.status === 'success') {
        onSuccess?.();
        onClose();
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl bg-[var(--bg-elevated)] shadow-xl border border-[var(--border-primary)] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* هدر */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-[var(--color-brand-500)]" />
            <h2 className="font-semibold text-[var(--text-primary)]">ثبت سریع</h2>
          </div>
          <button onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          {/* دریافت / پرداخت — دکمه‌های بزرگ */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('in')}
              className={cn(
                'flex items-center justify-center gap-2 h-12 rounded-lg border-2 font-medium transition-all',
                direction === 'in'
                  ? 'border-[var(--success)] bg-[color-mix(in_oklch,var(--success)_12%,var(--bg-elevated))] text-[var(--success)]'
                  : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--success)]',
              )}
            >
              <ArrowDownCircle size={18} /> دریافت
            </button>
            <button
              type="button"
              onClick={() => setDirection('out')}
              className={cn(
                'flex items-center justify-center gap-2 h-12 rounded-lg border-2 font-medium transition-all',
                direction === 'out'
                  ? 'border-[var(--danger)] bg-[color-mix(in_oklch,var(--danger)_12%,var(--bg-elevated))] text-[var(--danger)]'
                  : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--danger)]',
              )}
            >
              <ArrowUpCircle size={18} /> پرداخت
            </button>
          </div>

          {/* مبلغ — بزرگ و برجسته */}
          <div>
            <Label required>مبلغ (ریال)</Label>
            <Input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              dir="ltr"
              type="number"
              placeholder="0"
              className="text-lg font-bold text-center"
            />
          </div>

          {/* روش */}
          <div>
            <Label required>روش</Label>
            <div className="flex flex-wrap gap-1.5">
              {METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMethod(m.value)}
                  className={cn(
                    'px-3 h-8 rounded-md border text-xs font-medium transition-all',
                    method === m.value
                      ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold'
                      : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)]',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* صندوق یا بانک */}
          <div>
            <div className="flex items-center gap-1 mb-1.5">
              <button
                type="button"
                onClick={() => { setAccountType('cash_box'); setBank(null); }}
                className={cn(
                  'flex-1 h-8 rounded-md border text-xs font-medium transition-all',
                  accountType === 'cash_box'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)]',
                )}
              >صندوق</button>
              <button
                type="button"
                onClick={() => { setAccountType('bank_account'); setCashBox(null); }}
                className={cn(
                  'flex-1 h-8 rounded-md border text-xs font-medium transition-all',
                  accountType === 'bank_account'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)]',
                )}
              >بانک</button>
            </div>
            {accountType === 'cash_box'
              ? <CashBoxPicker tenantId={tenantId} value={cashBox} onChange={setCashBox} />
              : <BankAccountPicker tenantId={tenantId} value={bank} onChange={setBank} />}
          </div>

          {/* طرف حساب */}
          <div>
            <Label required>{direction === 'in' ? 'بابت (حساب درآمد/طرف‌حساب)' : 'بابت (حساب هزینه/طرف‌حساب)'}</Label>
            <AccountPicker
              tenantId={tenantId}
              value={counterparty}
              onChange={setCounterparty}
              postableOnly
              placeholder={direction === 'in' ? 'جستجوی حساب درآمد/مشتری...' : 'جستجوی حساب هزینه/تأمین‌کننده...'}
            />
            <CounterpartyBalance tenantId={tenantId} accountId={counterparty?.id ?? null} fiscalYearId={fiscalYearId} />
          </div>

          {/* شرح کوتاه */}
          <div>
            <Label>شرح (اختیاری)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="شرح کوتاه" />
          </div>
        </div>

        {/* فوتر */}
        <div className="flex justify-end gap-2 p-4 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button
            variant="primary"
            onClick={submit}
            loading={pending}
            iconStart={<Zap size={14} />}
          >
            ثبت {direction === 'in' ? 'دریافت' : 'پرداخت'}
          </Button>
        </div>
      </div>
    </div>
  );
}
