'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input, Label } from '@/components/ui';
import { createBankAction, updateBankAction } from '@/features/treasury/actions';
import type { BankAccount, BankAccountType } from '@/types/api';

type Props = {
  tenantId: string;
  initial?: BankAccount;
};

export function BankAccountForm({ tenantId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initial?.name ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [bankName, setBankName] = useState(initial?.bank_name ?? '');
  const [branchName, setBranchName] = useState(initial?.branch_name ?? '');
  const [branchCode, setBranchCode] = useState(initial?.branch_code ?? '');
  const [accountNumber, setAccountNumber] = useState(initial?.account_number ?? '');
  const [iban, setIban] = useState(initial?.iban ?? '');
  const [cardNumber, setCardNumber] = useState(initial?.card_number ?? '');
  const [accountType, setAccountType] = useState<BankAccountType>(initial?.account_type ?? 'current');
  const [holderName, setHolderName] = useState(initial?.holder_name ?? '');
  const [openingBalance, setOpeningBalance] = useState(initial?.opening_balance ?? '0');
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? false);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = initial
        ? await updateBankAction(tenantId, initial.id, {
            name, description, branch_name: branchName, branch_code: branchCode,
            iban, card_number: cardNumber, account_type: accountType,
            holder_name: holderName, is_active: isActive, is_default: isDefault, notes,
            ledger_account_id: initial.ledger_account_id ?? null,
          })
        : await createBankAction(tenantId, {
            code: code || undefined, name, description,
            bank_name: bankName, branch_name: branchName, branch_code: branchCode,
            account_number: accountNumber, iban, card_number: cardNumber,
            account_type: accountType, currency_code: 'IRR',
            holder_name: holderName, opening_balance: openingBalance,
            is_default: isDefault, notes,
          });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/pos/bank-accounts/${result.data.id}`);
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
            <Label required>نام بانک</Label>
            <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="مثلاً بانک ملت" disabled={!!initial} />
          </div>
          <div>
            <Label required>عنوان حساب</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً حساب جاری اصلی" />
          </div>
          <div>
            <Label>کد داخلی</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="در صورت خالی، خودکار" disabled={!!initial} />
          </div>
          <div>
            <Label>نوع حساب</Label>
            <select value={accountType} onChange={(e) => setAccountType(e.target.value as BankAccountType)}
              className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm focus:border-[var(--text-primary)] focus:outline-none">
              <option value="current">جاری</option>
              <option value="savings">سپرده</option>
              <option value="loan">تسهیلات</option>
              <option value="other">سایر</option>
            </select>
          </div>
          <div>
            <Label>نام شعبه</Label>
            <Input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="مثلاً شعبه مرکزی" />
          </div>
          <div>
            <Label>کد شعبه</Label>
            <Input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label required>شماره حساب</Label>
            <Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} dir="ltr" disabled={!!initial} />
          </div>
          <div>
            <Label>شبا (IBAN)</Label>
            <Input value={iban} onChange={(e) => setIban(e.target.value)} placeholder="IR..." dir="ltr" />
          </div>
          <div>
            <Label>شماره کارت</Label>
            <Input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label>صاحب حساب</Label>
            <Input value={holderName} onChange={(e) => setHolderName(e.target.value)} />
          </div>
          {!initial && (
            <div>
              <Label>مانده اولیه</Label>
              <Input value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} dir="ltr" type="number" />
            </div>
          )}
          <div className="md:col-span-2">
            <Label>توضیحات</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <Label>یادداشت</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="flex items-center gap-6 pt-2 border-t border-[var(--border-primary)]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
            <span className="text-sm">پیش‌فرض</span>
          </label>
          {initial && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span className="text-sm">فعال</span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={() => router.back()}>انصراف</Button>
          <Button variant="primary" iconStart={<Save size={14} />} onClick={submit} loading={pending}>
            {initial ? 'ذخیره' : 'افزودن'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
