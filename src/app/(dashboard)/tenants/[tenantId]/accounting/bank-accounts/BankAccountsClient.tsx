'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Landmark, Plus, Save, X, Edit2, Trash2, CreditCard, Eye, AlertCircle } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import {
  createBankAccountAction, updateBankAccountAction, deleteBankAccountAction,
} from '@/features/accounting/actions';
import type {
  BankAccount, CreateBankAccountRequest, UpdateBankAccountRequest,
} from '@/features/accounting/api';
import type { LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  initialAccounts: BankAccount[];
  ledgerAccounts: LedgerAccount[];
};

export function BankAccountsClient({ tenantId, initialAccounts, ledgerAccounts }: Props) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // حساب‌های ledger که قبلاً استفاده نشده‌اند
  const usedLedgerIds = new Set(accounts.map((a) => a.ledger_account_id));
  const availableLedgerAccounts = ledgerAccounts.filter((a) => !usedLedgerIds.has(a.id));

  const handleAdded = (a: BankAccount) => {
    setAccounts((cur) => [a, ...cur]);
    setAdding(false);
    router.refresh();
  };

  const handleUpdated = (a: BankAccount) => {
    setAccounts((cur) => cur.map((x) => (x.id === a.id ? a : x)));
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`حساب «${name}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteBankAccountAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setAccounts((cur) => cur.filter((x) => x.id !== id));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            حساب‌های بانکی
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت حساب‌های بانکی و مغایرت‌گیری با دفاتر
          </p>
        </div>
        <Button
          variant="primary" iconStart={<Plus size={14} />}
          onClick={() => setAdding(true)}
          disabled={availableLedgerAccounts.length === 0}
        >
          ثبت حساب بانکی
        </Button>
      </div>

      {availableLedgerAccounts.length === 0 && accounts.length === 0 && (
        <Alert variant="warning">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>
              برای ثبت حساب بانکی، ابتدا باید در سرفصل‌ها یک حساب از نوع «دارایی» تعریف کنید
              (مثلاً «بانک ملت — جاری»).
            </p>
          </div>
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {adding && (
        <Card>
          <CardContent className="p-4">
            <BankAccountForm
              tenantId={tenantId}
              availableLedgerAccounts={availableLedgerAccounts}
              onCancel={() => setAdding(false)}
              onSaved={handleAdded}
            />
          </CardContent>
        </Card>
      )}

      {accounts.length === 0 && !adding ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Landmark size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">حساب بانکی ثبت نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              برای استفاده از مغایرت‌گیری، ابتدا حساب‌های بانکی خود را ثبت کنید
            </p>
            {availableLedgerAccounts.length > 0 && (
              <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAdding(true)}>
                ثبت حساب بانکی
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {accounts.map((a) => (
            editingId === a.id ? (
              <Card key={a.id} className="md:col-span-2 lg:col-span-3">
                <CardContent className="p-4">
                  <BankAccountEditForm
                    tenantId={tenantId}
                    account={a}
                    onCancel={() => setEditingId(null)}
                    onSaved={handleUpdated}
                  />
                </CardContent>
              </Card>
            ) : (
              <BankAccountCard
                key={a.id}
                tenantId={tenantId}
                account={a}
                onEdit={() => setEditingId(a.id)}
                onDelete={() => handleDelete(a.id, `${a.bank_name} - ${a.account_number}`)}
                pending={pending}
              />
            )
          ))}
        </div>
      )}
    </div>
  );
}

// ── Bank Account Card ───────────────────────────────────────

function BankAccountCard({
  tenantId, account, onEdit, onDelete, pending,
}: {
  tenantId: string;
  account: BankAccount;
  onEdit: () => void;
  onDelete: () => void;
  pending: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Landmark size={16} className="text-[var(--text-tertiary)]" />
              <h3 className="font-semibold truncate">{account.bank_name}</h3>
            </div>
            {account.branch_name && (
              <div className="text-xs text-[var(--text-tertiary)] truncate">
                شعبه: {account.branch_name}
              </div>
            )}
          </div>
          {account.is_active ? (
            <Badge variant="success">فعال</Badge>
          ) : (
            <Badge variant="default">غیرفعال</Badge>
          )}
        </div>

        <div className="space-y-1.5 text-sm">
          <div className="flex items-start gap-2">
            <CreditCard size={13} className="mt-1 text-[var(--text-tertiary)] shrink-0" />
            <div className="font-mono tabular-nums text-xs">
              {toFa(account.account_number)}
            </div>
          </div>
          {account.iban && (
            <div className="text-xs text-[var(--text-tertiary)] font-mono pr-5" dir="ltr">
              {account.iban}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-primary)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[var(--text-tertiary)]">مانده دفتر</span>
            <span className="font-bold tabular-nums">
              {formatNumber(account.current_balance)} {account.currency_code !== 'IRR' ? account.currency_code : ''}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-tertiary)]">سرفصل:</span>
            <span className="font-mono text-xs">{account.ledger_account_code}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 pt-2 border-t border-[var(--border-primary)]">
          <Link href={`/tenants/${tenantId}/accounting/bank-accounts/${account.id}`}>
            <Button variant="ghost" size="sm" iconStart={<Eye size={12} />}>
              صورتحساب‌ها
            </Button>
          </Link>
          <div className="flex items-center gap-1">
            <button
              type="button" title="ویرایش"
              onClick={onEdit}
              disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
            >
              <Edit2 size={12} />
            </button>
            <button
              type="button" title="حذف"
              onClick={onDelete}
              disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Create Form ─────────────────────────────────────────────

function BankAccountForm({
  tenantId, availableLedgerAccounts, onCancel, onSaved,
}: {
  tenantId: string;
  availableLedgerAccounts: LedgerAccount[];
  onCancel: () => void;
  onSaved: (a: BankAccount) => void;
}) {
  const [form, setForm] = useState<CreateBankAccountRequest>({
    ledger_account_id: availableLedgerAccounts[0]?.id || '',
    bank_name: '',
    branch_name: '',
    account_number: '',
    iban: '',
    card_number: '',
    currency_code: 'IRR',
    opening_balance: '0',
    opening_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!form.ledger_account_id) { setError('سرفصل الزامی است'); return; }
    if (!form.bank_name.trim()) { setError('نام بانک الزامی است'); return; }
    if (!form.account_number.trim()) { setError('شماره حساب الزامی است'); return; }

    setError(null);
    startTransition(async () => {
      const r = await createBankAccountAction(tenantId, form);
      if (r.status === 'error') { setError(r.message); return; }
      onSaved(r.data);
    });
  };

  const update = <K extends keyof CreateBankAccountRequest>(key: K, value: CreateBankAccountRequest[K]) => {
    setForm((cur) => ({ ...cur, [key]: value }));
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold flex items-center gap-2">
        <Plus size={16} />
        حساب بانکی جدید
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="md:col-span-2">
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            سرفصل حساب <span className="text-[var(--danger)]">*</span>
          </label>
          <select
            value={form.ledger_account_id}
            onChange={(e) => update('ledger_account_id', e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="">— انتخاب کنید —</option>
            {availableLedgerAccounts.map((a) => (
              <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
            ))}
          </select>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">
            هر سرفصل فقط با یک حساب بانکی قابل اتصال است
          </p>
        </div>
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
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            شماره حساب <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={form.account_number}
            onChange={(e) => update('account_number', e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">شبا (IBAN)</label>
          <input
            type="text" value={form.iban || ''}
            onChange={(e) => update('iban', e.target.value)}
            disabled={pending}
            placeholder="IR..." dir="ltr"
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-mono"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">شماره کارت</label>
          <input
            type="text" value={form.card_number || ''}
            onChange={(e) => update('card_number', e.target.value)}
            disabled={pending}
            placeholder="۱۶ رقم" dir="ltr"
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-mono"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">مانده افتتاحیه</label>
          <input
            type="text" value={form.opening_balance || ''}
            onChange={(e) => update('opening_balance', e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ افتتاحیه</label>
          <JalaliDateInput value={form.opening_date || ''}
            onChange={(value) => update('opening_date', value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
          <input
            type="text" value={form.notes || ''}
            onChange={(e) => update('notes', e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>
          انصراف
        </Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          ثبت حساب
        </Button>
      </div>
    </div>
  );
}

// ── Edit Form ──────────────────────────────────────────────

function BankAccountEditForm({
  tenantId, account, onCancel, onSaved,
}: {
  tenantId: string;
  account: BankAccount;
  onCancel: () => void;
  onSaved: (a: BankAccount) => void;
}) {
  const [form, setForm] = useState<UpdateBankAccountRequest>({
    bank_name: account.bank_name,
    branch_name: account.branch_name,
    account_number: account.account_number,
    iban: account.iban,
    card_number: account.card_number,
    is_active: account.is_active,
    notes: account.notes,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const r = await updateBankAccountAction(tenantId, account.id, form);
      if (r.status === 'error') { setError(r.message); return; }
      onSaved(r.data);
    });
  };

  const update = <K extends keyof UpdateBankAccountRequest>(key: K, value: UpdateBankAccountRequest[K]) => {
    setForm((cur) => ({ ...cur, [key]: value }));
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold flex items-center gap-2">
        <Edit2 size={16} />
        ویرایش {account.bank_name}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">نام بانک</label>
          <input
            type="text" value={form.bank_name}
            onChange={(e) => update('bank_name', e.target.value)}
            disabled={pending}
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
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">شماره حساب</label>
          <input
            type="text" value={form.account_number}
            onChange={(e) => update('account_number', e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">شبا</label>
          <input
            type="text" value={form.iban || ''}
            onChange={(e) => update('iban', e.target.value)}
            disabled={pending}
            dir="ltr"
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">شماره کارت</label>
          <input
            type="text" value={form.card_number || ''}
            onChange={(e) => update('card_number', e.target.value)}
            disabled={pending}
            dir="ltr"
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm font-mono"
          />
        </div>
        <div className="flex items-center gap-2 mt-5">
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox" checked={form.is_active}
              onChange={(e) => update('is_active', e.target.checked)}
              disabled={pending}
              className="w-4 h-4"
            />
            حساب فعال
          </label>
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>انصراف</Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          ذخیره تغییرات
        </Button>
      </div>
    </div>
  );
}
