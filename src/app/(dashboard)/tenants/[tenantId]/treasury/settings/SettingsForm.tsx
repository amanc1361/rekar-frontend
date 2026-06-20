'use client';

import { useState, useTransition, useEffect } from 'react';
import { Button, Input, Alert } from '@/components/ui';
import { CashBoxPicker } from '@/features/treasury/components/CashBoxPicker';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import { updateTreasurySettingsAction, getCashBoxAction, getBankAction } from '@/features/treasury/actions';
import type { TreasurySettings, CashBox, BankAccount } from '@/types/api';

type Props = { tenantId: string; initial: TreasurySettings };

export function SettingsForm({ tenantId, initial }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [cashBox, setCashBox] = useState<CashBox | null>(null);
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [chequeReceivable, setChequeReceivable] = useState(initial.default_cheque_receivable_account_id ?? '');
  const [chequePayable, setChequePayable] = useState(initial.default_cheque_payable_account_id ?? '');
  const [bankFee, setBankFee] = useState(initial.default_bank_fee_account_id ?? '');

  // Pre-load existing defaults
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (initial.default_cash_box_id) {
        const r = await getCashBoxAction(tenantId, initial.default_cash_box_id);
        if (!cancelled && r.status === 'success') setCashBox(r.data);
      }
      if (initial.default_bank_account_id) {
        const r = await getBankAction(tenantId, initial.default_bank_account_id);
        if (!cancelled && r.status === 'success') setBank(r.data);
      }
    })();
    return () => { cancelled = true; };
  }, [tenantId, initial.default_cash_box_id, initial.default_bank_account_id]);

  function onSave() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await updateTreasurySettingsAction(tenantId, {
        default_cash_box_id: cashBox?.id ?? null,
        default_bank_account_id: bank?.id ?? null,
        default_cheque_receivable_account_id: chequeReceivable || null,
        default_cheque_payable_account_id: chequePayable || null,
        default_bank_fee_account_id: bankFee || null,
      });
      if (result.status === 'error') {
        setError(result.message);
      } else {
        setSuccess('تنظیمات با موفقیت ذخیره شد');
      }
    });
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div>
        <h3 className="font-semibold text-sm mb-3">حساب‌های پیش‌فرض</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">صندوق پیش‌فرض</label>
            <CashBoxPicker tenantId={tenantId} value={cashBox} onChange={setCashBox} />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">بانک پیش‌فرض</label>
            <BankAccountPicker tenantId={tenantId} value={bank} onChange={setBank} />
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">حساب‌های دفترکل مرتبط با چک و کارمزد</h3>
        <p className="text-xs text-[var(--text-muted)] mb-3">
          شناسه (UUID) حساب‌های دفترکل را وارد کنید. این حساب‌ها در سند مالی خودکار استفاده می‌شوند.
        </p>
        <div className="space-y-4">
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">
              حساب اسناد دریافتنی (برای ثبت چک‌های دریافتی سپرده‌شده)
            </label>
            <Input
              value={chequeReceivable}
              onChange={(e) => setChequeReceivable(e.target.value)}
              placeholder="UUID حساب اسناد دریافتنی"
              dir="ltr"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">
              حساب اسناد پرداختنی (برای ثبت چک‌های صادره)
            </label>
            <Input
              value={chequePayable}
              onChange={(e) => setChequePayable(e.target.value)}
              placeholder="UUID حساب اسناد پرداختنی"
              dir="ltr"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">
              حساب کارمزد بانک (برای انتقال‌های داخلی با کارمزد)
            </label>
            <Input
              value={bankFee}
              onChange={(e) => setBankFee(e.target.value)}
              placeholder="UUID حساب کارمزد بانکی"
              dir="ltr"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button onClick={onSave} loading={pending}>ذخیره تنظیمات</Button>
      </div>
    </div>
  );
}
