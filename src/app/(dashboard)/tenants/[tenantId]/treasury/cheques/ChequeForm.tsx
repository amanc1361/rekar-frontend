'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input, Label } from '@/components/ui';
import { createChequeAction } from '@/features/treasury/actions';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import type { BankAccount, ChequeDirection } from '@/types/api';

type Props = { tenantId: string };

export function ChequeForm({ tenantId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [direction, setDirection] = useState<ChequeDirection>('received');
  const [chequeNumber, setChequeNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [bankAccount, setBankAccount] = useState<BankAccount | null>(null);
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [payerName, setPayerName] = useState('');
  const [payerIDNo, setPayerIDNo] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [description, setDescription] = useState('');

  const submit = () => {
    setError(null);

    if (!chequeNumber.trim()) { setError('شماره چک الزامی است'); return; }
    if (!payerName.trim()) { setError('نام صاحب چک الزامی است'); return; }
    if (!amount || Number(amount) <= 0) { setError('مبلغ باید مثبت باشد'); return; }

    if (direction === 'issued' && !bankAccount) {
      setError('برای چک صادره، حساب بانکی الزامی است');
      return;
    }
    if (direction === 'received' && !bankName.trim()) {
      setError('برای چک دریافتی، نام بانک الزامی است');
      return;
    }

    startTransition(async () => {
      const result = await createChequeAction(tenantId, {
        direction,
        cheque_number: chequeNumber, serial_number: serialNumber,
        bank_account_id: direction === 'issued' ? bankAccount!.id : null,
        bank_name: direction === 'received' ? bankName : bankAccount?.bank_name ?? '',
        branch_name: branchName,
        issue_date: issueDate, due_date: dueDate,
        amount, currency_code: 'IRR',
        payer_name: payerName, payer_id_no: payerIDNo, payee_name: payeeName,
        description,
      });
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/treasury/cheques/${result.data.id}`);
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
          <div className="md:col-span-2">
            <Label required>نوع چک</Label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDirection('received')}
                className={`flex-1 h-11 rounded-md border text-sm font-medium transition-colors ${
                  direction === 'received' ? 'bg-[var(--success-bg)] border-[var(--success)] text-[var(--success)]' : 'border-[var(--border-primary)]'
                }`}>دریافتی (از مشتری/طرف)</button>
              <button type="button" onClick={() => setDirection('issued')}
                className={`flex-1 h-11 rounded-md border text-sm font-medium transition-colors ${
                  direction === 'issued' ? 'bg-[var(--info-bg)] border-[var(--info)] text-[var(--info)]' : 'border-[var(--border-primary)]'
                }`}>صادره (از حساب ما)</button>
            </div>
          </div>

          <div>
            <Label required>شماره چک</Label>
            <Input value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} dir="ltr" />
          </div>
          <div>
            <Label>شماره سری</Label>
            <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} dir="ltr" />
          </div>

          {direction === 'issued' ? (
            <div className="md:col-span-2">
              <Label required>حساب بانکی صادرکننده</Label>
              <BankAccountPicker tenantId={tenantId} value={bankAccount} onChange={setBankAccount} />
            </div>
          ) : (
            <>
              <div>
                <Label required>نام بانک</Label>
                <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="بانک ملت" />
              </div>
              <div>
                <Label>نام شعبه</Label>
                <Input value={branchName} onChange={(e) => setBranchName(e.target.value)} />
              </div>
            </>
          )}

          <div>
            <Label required>تاریخ صدور</Label>
            <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
          <div>
            <Label required>تاریخ سررسید</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>

          <div className="md:col-span-2">
            <Label required>مبلغ چک</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" type="number" />
          </div>

          <div>
            <Label required>{direction === 'received' ? 'نام صاحب چک' : 'نام صاحب حساب (ما)'}</Label>
            <Input value={payerName} onChange={(e) => setPayerName(e.target.value)} />
          </div>
          <div>
            <Label>کد ملی/شناسه ملی</Label>
            <Input value={payerIDNo} onChange={(e) => setPayerIDNo(e.target.value)} dir="ltr" />
          </div>
          <div className="md:col-span-2">
            <Label>در وجه</Label>
            <Input value={payeeName} onChange={(e) => setPayeeName(e.target.value)} placeholder={direction === 'received' ? 'نام شرکت ما' : 'نام طرف مقابل'} />
          </div>
          <div className="md:col-span-2">
            <Label>توضیحات</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={() => router.back()}>انصراف</Button>
          <Button variant="primary" iconStart={<Save size={14} />} onClick={submit} loading={pending}>ثبت چک</Button>
        </div>
      </CardContent>
    </Card>
  );
}
