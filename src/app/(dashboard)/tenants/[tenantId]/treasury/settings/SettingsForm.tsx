'use client';

import { useState, useTransition, useEffect } from 'react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { FormSection } from '@/components/layout';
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

      <FormSection
        title="حساب‌های پیش‌فرض"
        description="صندوق و حساب بانکی پیش‌فرض عملیات خزانه‌داری را انتخاب کنید."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="صندوق پیش‌فرض">
            <CashBoxPicker tenantId={tenantId} value={cashBox} onChange={setCashBox} />
          </FormField>
          <FormField label="بانک پیش‌فرض">
            <BankAccountPicker tenantId={tenantId} value={bank} onChange={setBank} />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title="حساب‌های دفترکل مرتبط با چک و کارمزد"
        description="شناسه (UUID) حساب‌های دفترکل را وارد کنید. این حساب‌ها در سند مالی خودکار استفاده می‌شوند."
      >
        <div className="space-y-4">
          <FormField
            label="حساب اسناد دریافتنی"
            htmlFor="treasury_cheque_receivable"
            hint="برای ثبت چک‌های دریافتی سپرده‌شده"
          >
            <Input
              id="treasury_cheque_receivable"
              value={chequeReceivable}
              onChange={(e) => setChequeReceivable(e.target.value)}
              placeholder="UUID حساب اسناد دریافتنی"
              dir="ltr"
            />
          </FormField>
          <FormField
            label="حساب اسناد پرداختنی"
            htmlFor="treasury_cheque_payable"
            hint="برای ثبت چک‌های صادره"
          >
            <Input
              id="treasury_cheque_payable"
              value={chequePayable}
              onChange={(e) => setChequePayable(e.target.value)}
              placeholder="UUID حساب اسناد پرداختنی"
              dir="ltr"
            />
          </FormField>
          <FormField
            label="حساب کارمزد بانک"
            htmlFor="treasury_bank_fee"
            hint="برای انتقال‌های داخلی دارای کارمزد"
          >
            <Input
              id="treasury_bank_fee"
              value={bankFee}
              onChange={(e) => setBankFee(e.target.value)}
              placeholder="UUID حساب کارمزد بانکی"
              dir="ltr"
            />
          </FormField>
        </div>
      </FormSection>

      <div className="flex justify-end border-t border-[var(--border-primary)] pt-4">
        <Button onClick={onSave} loading={pending} disabled={pending}>
          ذخیره تنظیمات
        </Button>
      </div>
    </div>
  );
}
