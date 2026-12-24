'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { BarChart3, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deleteAccountAction, listAccountsAction, saveAccountAction } from '../core/actions';
import { KIND_LABEL, type AccountInput, type AccountKind, type CashAccount } from '../core/types';
import { AmountInput, BalanceText, Dialog, PartyPicker } from '../core/ui';

const EMPTY: AccountInput = { kind: 'bank', title: '', code: '', bank_name: '', branch_name: '', branch_code: '', account_number: '', card_number: '', iban: '', owner_name: '', custodian_party_id: null, description: '', opening_balance: '0', is_active: true };

export function AccountsManager({ tenantId, kind, canManage }: { tenantId: string; kind: AccountKind | 'all'; canManage: boolean }) {
  const [list, setList] = useState<CashAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string | null; input: AccountInput } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(() => {
    listAccountsAction(tenantId, kind === 'all' ? undefined : kind).then((r) => {
      if (r.status === 'success') setList(r.data);
      else setError(r.message);
    });
  }, [tenantId, kind]);
  useEffect(load, [load]);

  const set = (patch: Partial<AccountInput>) => setEdit((e) => (e ? { ...e, input: { ...e.input, ...patch } } : e));
  const save = () => start(async () => {
    if (!edit) return;
    setFormError(null);
    const r = await saveAccountAction(tenantId, edit.id, edit.input);
    if (r.status === 'error') return setFormError(r.message);
    setEdit(null);
    load();
  });
  const remove = async (a: CashAccount) => {
    if (!(await confirmAction(`حساب «${a.title}» حذف شود؟`, { danger: true }))) return;
    const r = await deleteAccountAction(tenantId, a.id);
    if (r.status === 'error') setError(r.message);
    else load();
  };
  const totals = (list ?? []).reduce<Record<string, number>>((t, a) => ({ ...t, [a.kind]: (t[a.kind] ?? 0) + Number(a.balance) }), {});
  const k = edit?.input.kind;
  const field = (key: keyof AccountInput, label: string, ltr = false) => (
    <FormField label={label} htmlFor={`ac_${key}`}>
      <Input id={`ac_${key}`} dir={ltr ? 'ltr' : undefined} value={(edit?.input[key] as string) ?? ''} onChange={(e) => set({ [key]: e.target.value })} />
    </FormField>
  );

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-sm text-[var(--text-secondary)]">
          {(['bank', 'cash', 'petty'] as AccountKind[]).filter((x) => kind === 'all' || kind === x).map((x) => (
            <span key={x}>جمع {KIND_LABEL[x]}: <b className="text-[var(--text-primary)]"><BalanceText value={totals[x] ?? 0} /></b></span>
          ))}
        </div>
        {canManage && (
          <Button variant="primary" iconStart={<Plus size={14} />}
            onClick={() => { setFormError(null); setEdit({ id: null, input: { ...EMPTY, kind: kind === 'all' ? 'bank' : kind } }); }}>
            حساب جدید
          </Button>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
            <tr>{['کد', 'عنوان', 'نوع', 'بانک / مسئول', 'شماره حساب / شبا', 'مانده (از دفتر)', 'وضعیت', ''].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list === null && <tr><td colSpan={8} className="px-3 py-6 text-center text-[var(--text-tertiary)]">در حال بارگذاری…</td></tr>}
            {list?.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-[var(--text-tertiary)]">حسابی تعریف نشده است.</td></tr>}
            {list?.map((a) => (
              <tr key={a.id} className="border-t border-[var(--border-primary)]">
                <td className="px-3 py-2" dir="ltr">{a.code}</td>
                <td className="px-3 py-2 font-medium">{a.title}</td>
                <td className="px-3 py-2">{KIND_LABEL[a.kind]}</td>
                <td className="px-3 py-2">{a.kind === 'bank' ? [a.bank_name, a.branch_name].filter(Boolean).join(' — ') : a.custodian_name}</td>
                <td className="px-3 py-2" dir="ltr">{a.account_number || a.iban}</td>
                <td className="px-3 py-2"><BalanceText value={a.balance} /></td>
                <td className="px-3 py-2">{a.is_active ? <Badge variant="success">فعال</Badge> : <Badge>غیرفعال</Badge>}</td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <Link href={`/tenants/${tenantId}/treasury/reports/cash-account-turnover?account=${a.id}`} title="گردش حساب" aria-label="گردش حساب"
                      className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><BarChart3 size={15} /></Link>
                    {canManage && <button type="button" aria-label="ویرایش" onClick={() => { setFormError(null); setEdit({ id: a.id, input: { ...a } }); }}
                      className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><Pencil size={15} /></button>}
                    {canManage && <button type="button" aria-label="حذف" onClick={() => remove(a)}
                      className="rounded p-1.5 text-[var(--danger)] hover:bg-[var(--bg-secondary)]"><Trash2 size={15} /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit && (
        <Dialog title={edit.id ? `ویرایش ${KIND_LABEL[edit.input.kind]}` : 'حساب نقدی جدید'} onClose={() => setEdit(null)} pending={pending} wide>
          <div className="grid gap-3 md:grid-cols-2">
            {!edit.id && (
              <FormField label="نوع" htmlFor="ac_kind">
                <select id="ac_kind" value={edit.input.kind} onChange={(e) => set({ kind: e.target.value as AccountKind })}
                  className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2">
                  {(['bank', 'cash', 'petty'] as AccountKind[]).map((x) => <option key={x} value={x}>{KIND_LABEL[x]}</option>)}
                </select>
              </FormField>
            )}
            {field('title', 'عنوان')}
            {field('code', 'کد (خالی = شماره‌ی بعدی)', true)}
            <FormField label="موجودی ابتدای دوره" htmlFor="ac_opening_balance">
              <AmountInput id="ac_opening_balance" value={edit.input.opening_balance ?? '0'}
                onChange={(value) => set({ opening_balance: value || '0' })} disabled={!!edit.id} />
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">موجودی حساب هنگام تعریف، به ریال؛ پس از ثبت قابل تغییر نیست.</p>
            </FormField>
            {k === 'bank' && (<>
              {field('bank_name', 'بانک')}
              {field('branch_name', 'شعبه')}
              {field('branch_code', 'کد شعبه', true)}
              {field('account_number', 'شماره حساب', true)}
              {field('card_number', 'شماره کارت', true)}
              {field('iban', 'شماره شبا (IR…)', true)}
              {field('owner_name', 'صاحب حساب')}
            </>)}
            {k === 'petty' && (
              <FormField label="مسئول تنخواه" htmlFor="ac_cust">
                <PartyPicker id="ac_cust" tenantId={tenantId} value={edit.input.custodian_party_id ?? null} onChange={(p) => set({ custodian_party_id: p?.id ?? null })} />
              </FormField>
            )}
            <div className="md:col-span-2">{field('description', 'توضیحات')}</div>
            <label className="flex items-center gap-2 md:col-span-2">
              <input type="checkbox" checked={edit.input.is_active !== false} onChange={(e) => set({ is_active: e.target.checked })} /> فعال
            </label>
          </div>
          {formError && <div className="mt-3"><Alert variant="danger">{formError}</Alert></div>}
          <div className="mt-4 flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button variant="ghost" onClick={() => setEdit(null)} disabled={pending}>انصراف</Button>
            <Button variant="primary" onClick={save} loading={pending} disabled={!edit.input.title.trim()}>ذخیره</Button>
          </div>
          <p className="mt-2 text-xs text-[var(--text-tertiary)]">هر حساب نقدی تفصیلی حسابداری خودش را دارد و مانده‌اش همیشه از دفتر حسابداری خوانده می‌شود.</p>
        </Dialog>
      )}
    </div>
  );
}
