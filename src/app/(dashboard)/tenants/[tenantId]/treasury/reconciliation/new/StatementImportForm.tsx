'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, Button, Input, Alert } from '@/components/ui';
import { BankAccountPicker } from '@/features/treasury/components/BankAccountPicker';
import { createStatementAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import type { BankAccount } from '@/types/api';

type Line = {
  line_date: string;
  description: string;
  reference: string;
  debit: string;  // برداشت
  credit: string; // واریز
};

export function StatementImportForm({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [bank, setBank] = useState<BankAccount | null>(null);
  const [statementDate, setStatementDate] = useState(new Date().toISOString().slice(0, 10));
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [closingBalance, setClosingBalance] = useState('0');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<Line[]>([
    { line_date: '', description: '', reference: '', debit: '0', credit: '0' },
  ]);

  function updateLine(idx: number, field: keyof Line, value: string) {
    setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  }

  function addLine() {
    setLines((ls) => [...ls, { line_date: '', description: '', reference: '', debit: '0', credit: '0' }]);
  }

  function removeLine(idx: number) {
    setLines((ls) => ls.filter((_, i) => i !== idx));
  }

  const totalDebit = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + Number(l.credit || 0), 0);

  function onSubmit() {
    setError(null);
    if (!bank) {
      setError('بانک را انتخاب کنید');
      return;
    }
    if (!periodStart || !periodEnd) {
      setError('بازه تاریخی را وارد کنید');
      return;
    }
    const validLines = lines.filter((l) => l.line_date && (Number(l.debit) > 0 || Number(l.credit) > 0));
    if (validLines.length === 0) {
      setError('حداقل یک ردیف معتبر وارد کنید');
      return;
    }

    startTransition(async () => {
      const result = await createStatementAction(tenantId, {
        bank_account_id: bank.id,
        statement_date: statementDate,
        period_start: periodStart,
        period_end: periodEnd,
        opening_balance: openingBalance,
        closing_balance: closingBalance,
        notes,
        lines: validLines.map((l) => ({
          line_date: l.line_date,
          description: l.description,
          reference: l.reference,
          debit: l.debit || '0',
          credit: l.credit || '0',
        })),
      });
      if (result.status === 'error') {
        setError(result.message);
      } else {
        router.push(`/tenants/${tenantId}/treasury/reconciliation/${result.data.id}`);
      }
    });
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات صورتحساب</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs mb-1 block">حساب بانکی</label>
              <BankAccountPicker tenantId={tenantId} value={bank} onChange={setBank} />
            </div>
            <div>
              <label className="text-xs mb-1 block">تاریخ صورتحساب</label>
              <Input
                type="date"
                value={statementDate}
                onChange={(e) => setStatementDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs mb-1 block">شروع دوره</label>
              <Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
            </div>
            <div>
              <label className="text-xs mb-1 block">پایان دوره</label>
              <Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
            </div>
            <div>
              <label className="text-xs mb-1 block">مانده اول دوره</label>
              <Input value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} dir="ltr" />
            </div>
            <div>
              <label className="text-xs mb-1 block">مانده پایان دوره</label>
              <Input value={closingBalance} onChange={(e) => setClosingBalance(e.target.value)} dir="ltr" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs mb-1 block">توضیحات</label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">ردیف‌های صورتحساب</h2>
            <Button variant="outline" size="sm" iconStart={<Plus size={14} />} onClick={addLine}>
              افزودن ردیف
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-[var(--text-muted)] border-b border-[var(--border-primary)]">
                  <th className="text-right py-2 px-2">تاریخ</th>
                  <th className="text-right py-2 px-2">شرح</th>
                  <th className="text-right py-2 px-2">پیگیری</th>
                  <th className="text-right py-2 px-2">برداشت</th>
                  <th className="text-right py-2 px-2">واریز</th>
                  <th className="py-2 px-2 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="border-b border-[var(--border-secondary)]">
                    <td className="py-1 px-1">
                      <Input
                        type="date"
                        value={line.line_date}
                        onChange={(e) => updateLine(idx, 'line_date', e.target.value)}
                        className="!text-xs"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        value={line.description}
                        onChange={(e) => updateLine(idx, 'description', e.target.value)}
                        className="!text-xs"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        value={line.reference}
                        onChange={(e) => updateLine(idx, 'reference', e.target.value)}
                        className="!text-xs"
                        dir="ltr"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        value={line.debit}
                        onChange={(e) => updateLine(idx, 'debit', e.target.value)}
                        className="!text-xs"
                        dir="ltr"
                      />
                    </td>
                    <td className="py-1 px-1">
                      <Input
                        value={line.credit}
                        onChange={(e) => updateLine(idx, 'credit', e.target.value)}
                        className="!text-xs"
                        dir="ltr"
                      />
                    </td>
                    <td className="py-1 px-1 text-center">
                      <button
                        type="button"
                        className="text-[var(--brand-danger)] hover:opacity-70"
                        onClick={() => removeLine(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-primary)] font-semibold">
                  <td colSpan={3} className="py-2 px-2 text-left">مجموع</td>
                  <td className="py-2 px-2 font-mono" dir="ltr">{formatNumber(totalDebit)}</td>
                  <td className="py-2 px-2 font-mono" dir="ltr">{formatNumber(totalCredit)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>انصراف</Button>
        <Button onClick={onSubmit} loading={pending}>ذخیره صورتحساب</Button>
      </div>
    </div>
  );
}
