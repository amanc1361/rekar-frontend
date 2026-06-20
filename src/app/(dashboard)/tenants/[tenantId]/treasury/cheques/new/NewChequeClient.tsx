'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, ArrowDownLeft, ArrowUpRight, AlertCircle, CreditCard, User, Building2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { createChequeAction } from '@/features/accounting/actions';
import type {
  ChequeDirection, CreateChequeRequest, BankAccount,
} from '@/features/accounting/api';
import type { FloatingSub } from '@/types/api';

type Props = {
  tenantId: string;
  initialDirection: ChequeDirection;
  customers: FloatingSub[];
  suppliers: FloatingSub[];
  bankAccounts: BankAccount[];
};

export function NewChequeClient({
  tenantId, initialDirection, customers, suppliers, bankAccounts,
}: Props) {
  const router = useRouter();
  const [direction, setDirection] = useState<ChequeDirection>(initialDirection);
  const [form, setForm] = useState<Omit<CreateChequeRequest, 'direction'>>({
    cheque_number: '',
    cheque_serial: '',
    amount: '',
    currency_code: 'IRR',
    issue_date: new Date().toISOString().slice(0, 10),
    due_date: '',
    bank_name: '',
    branch_name: '',
    bank_account_id: null,
    counterparty_id: null,
    counterparty_name: '',
    payer_name: '',
    description: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // طرف معامله: مشتری برای دریافتی، تامین‌کننده برای پرداختی
  const counterparties = direction === 'received' ? customers : suppliers;

  // وقتی counterparty انتخاب می‌شود، نام را پر می‌کند
  const handleCounterpartyChange = (id: string) => {
    if (!id) {
      setForm((f) => ({ ...f, counterparty_id: null, counterparty_name: '' }));
      return;
    }
    const sub = counterparties.find((s) => s.id === id);
    setForm((f) => ({
      ...f, counterparty_id: id,
      counterparty_name: sub?.name || f.counterparty_name,
    }));
  };

  const update = <K extends keyof typeof form>(key: K, value: typeof form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleDirectionChange = (d: ChequeDirection) => {
    setDirection(d);
    // اگر بانک از حساب‌های خودمان نیست، پاک کن
    setForm((f) => ({ ...f, bank_account_id: null, counterparty_id: null }));
  };

  const handleSubmit = () => {
    if (!form.cheque_number.trim()) { setError('شماره چک الزامی است'); return; }
    if (!form.amount || parseFloat(form.amount) <= 0) { setError('مبلغ معتبر الزامی است'); return; }
    if (!form.issue_date) { setError('تاریخ صدور الزامی است'); return; }
    if (!form.due_date) { setError('تاریخ سررسید الزامی است'); return; }
    if (form.due_date < form.issue_date) {
      setError('تاریخ سررسید نمی‌تواند قبل از تاریخ صدور باشد'); return;
    }
    if (!form.bank_name.trim()) { setError('نام بانک الزامی است'); return; }
    if (!form.counterparty_name.trim()) { setError('نام طرف معامله الزامی است'); return; }
    // برای چک پرداختی، باید حساب بانکی ما انتخاب شده باشد
    if (direction === 'issued' && !form.bank_account_id) {
      setError('برای چک پرداختی، حساب بانکی خود را انتخاب کنید'); return;
    }

    setError(null);
    startTransition(async () => {
      const req: CreateChequeRequest = { direction, ...form };
      const r = await createChequeAction(tenantId, req);
      if (r.status === 'error') { setError(r.message); return; }
      router.push(`/tenants/${tenantId}/treasury/cheques/${r.data.id}`);
    });
  };

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            ثبت چک جدید
          </h1>
        </div>
        <Link href={`/tenants/${tenantId}/treasury/cheques`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Direction toggle */}
      <Card>
        <CardContent className="p-4">
          <label className="block text-xs font-semibold text-[var(--text-tertiary)] mb-2">
            نوع چک
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDirectionChange('received')}
              className={`p-4 rounded-md border text-start transition-colors ${
                direction === 'received'
                  ? 'border-[var(--success)] bg-[var(--success-bg,#dcfce7)]/30'
                  : 'border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <ArrowDownLeft size={18} className="text-[var(--success)]" />
                <span className="font-semibold">چک دریافتی</span>
              </div>
              <p className="text-xs text-[var(--text-tertiary)]">
                چکی که از مشتری دریافت می‌کنید
              </p>
            </button>
            <button
              type="button"
              onClick={() => handleDirectionChange('issued')}
              className={`p-4 rounded-md border text-start transition-colors ${
                direction === 'issued'
                  ? 'border-[var(--danger)] bg-[var(--danger-bg,#fee2e2)]/30'
                  : 'border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <ArrowUpRight size={18} className="text-[var(--danger)]" />
                <span className="font-semibold">چک پرداختی</span>
              </div>
              <p className="text-xs text-[var(--text-tertiary)]">
                چکی که شما به تامین‌کننده می‌دهید
              </p>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Cheque info */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <CreditCard size={16} />
            اطلاعات چک
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                شماره چک <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.cheque_number}
                onChange={(e) => update('cheque_number', e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">سری چک</label>
              <input
                type="text" value={form.cheque_serial || ''}
                onChange={(e) => update('cheque_serial', e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                مبلغ <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.amount}
                onChange={(e) => update('amount', e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تاریخ صدور <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={form.issue_date}
                onChange={(value) => update('issue_date', value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تاریخ سررسید <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={form.due_date}
                onChange={(value) => update('due_date', value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">ارز</label>
              <select
                value={form.currency_code} onChange={(e) => update('currency_code', e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="IRR">ریال (IRR)</option>
                <option value="USD">دلار (USD)</option>
                <option value="EUR">یورو (EUR)</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bank info */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Building2 size={16} />
            اطلاعات بانک
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {direction === 'issued' ? (
              <div className="md:col-span-2">
                <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                  حساب بانکی صادرکننده <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  value={form.bank_account_id || ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    const acc = bankAccounts.find((a) => a.id === id);
                    update('bank_account_id', id || null);
                    if (acc) {
                      update('bank_name', acc.bank_name);
                      update('branch_name', acc.branch_name);
                    }
                  }}
                  disabled={pending}
                  className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                >
                  <option value="">— انتخاب حساب —</option>
                  {bankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bank_name} — {acc.account_number}
                    </option>
                  ))}
                </select>
                {bankAccounts.length === 0 && (
                  <p className="text-xs text-[var(--warning)] mt-1 flex items-center gap-1">
                    <AlertCircle size={11} />
                    ابتدا یک حساب بانکی فعال ثبت کنید
                  </p>
                )}
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                    نام بانک <span className="text-[var(--danger)]">*</span>
                  </label>
                  <input
                    type="text" value={form.bank_name}
                    onChange={(e) => update('bank_name', e.target.value)}
                    disabled={pending}
                    placeholder="مثلاً: بانک ملت"
                    className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">نام شعبه</label>
                  <input
                    type="text" value={form.branch_name || ''}
                    onChange={(e) => update('branch_name', e.target.value)}
                    disabled={pending}
                    className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                    نام صاحب حساب چک
                  </label>
                  <input
                    type="text" value={form.payer_name || ''}
                    onChange={(e) => update('payer_name', e.target.value)}
                    disabled={pending}
                    placeholder="نامی که روی چک نوشته شده"
                    className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Counterparty */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <User size={16} />
            طرف معامله
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                {direction === 'received' ? 'مشتری' : 'تامین‌کننده'} ثبت‌شده
              </label>
              <select
                value={form.counterparty_id || ''}
                onChange={(e) => handleCounterpartyChange(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="">— سفارشی —</option>
                {counterparties.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                نام نمایشی <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.counterparty_name}
                onChange={(e) => update('counterparty_name', e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          </div>
          {!form.counterparty_id && counterparties.length > 0 && (
            <p className="text-xs text-[var(--text-tertiary)] flex items-center gap-1">
              <AlertCircle size={11} />
              برای ثبت ژورنال خودکار در عملیات بعدی، بهتر است {direction === 'received' ? 'مشتری' : 'تامین‌کننده'} ثبت‌شده را انتخاب کنید
            </p>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">یادداشت‌ها</h3>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">شرح</label>
            <input
              type="text" value={form.description || ''}
              onChange={(e) => update('description', e.target.value)}
              disabled={pending}
              placeholder="مثلاً: بابت فاکتور شماره ..."
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت داخلی</label>
            <textarea
              value={form.notes || ''}
              onChange={(e) => update('notes', e.target.value)}
              disabled={pending}
              rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2 sticky bottom-4">
        <Link href={`/tenants/${tenantId}/treasury/cheques`}>
          <Button variant="ghost" iconStart={<X size={14} />}>انصراف</Button>
        </Link>
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          ثبت چک
        </Button>
      </div>
    </div>
  );
}
