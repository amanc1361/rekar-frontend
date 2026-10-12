'use client';

// تعریف صندوق‌ها: انبار برداشت کالا، حساب نقد (صندوق خزانه)، حساب کارت‌خوان (بانک)، مالیات، صف مودیان، کاغذ فیش

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, X } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import type { CashAccount } from '@/features/treasury/core/types';
import { saveRegisterAction } from './actions';
import type { Register, RegisterInput } from './types';

type Opt = { id: string; title: string };
const PAPER = { receipt: 'فیش ۸ سانتی', a5: 'A5', a4: 'A4' } as const;

export function RegistersManager({ tenantId, registers, warehouses, accounts, priceLists = [] }: { tenantId: string; registers: Register[]; warehouses: Opt[]; accounts: CashAccount[]; priceLists?: Opt[] }) {
  const [edit, setEdit] = useState<{ id: string | null; in: RegisterInput } | null>(null);
  const cash = accounts.filter((a) => a.kind === 'cash' && a.is_active);
  const bank = accounts.filter((a) => a.kind === 'bank' && a.is_active);
  const name = (list: Opt[] | CashAccount[], id: string | null) => (list as { id: string; title: string }[]).find((x) => x.id === id)?.title ?? '—';
  const blank: RegisterInput = { name: '', warehouse_id: warehouses[0]?.id ?? '', cash_account_id: cash[0]?.id ?? '', card_account_id: bank[0]?.id ?? null,
    walk_in_party_id: null, vat_enabled: false, send_to_tax: false, receipt_paper: 'receipt', is_active: true, price_list_id: null, max_discount_percent: '0' };
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setEdit({ id: null, in: blank })} iconStart={<Plus size={14} />}>صندوق جدید</Button></div>
      {(cash.length === 0 || warehouses.length === 0) && <Alert variant="warning">برای تعریف صندوق دست‌کم یک انبار و یک «صندوق» فعال در حساب‌های نقدی خزانه‌داری لازم است.</Alert>}
      {registers.length === 0 ? <Card><CardContent className="p-8 text-center text-sm text-[var(--text-tertiary)]">هنوز صندوقی تعریف نشده است.</CardContent></Card> : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {registers.map((r) => (
            <Card key={r.id}><CardContent className="space-y-2 p-4 text-sm">
              <div className="flex items-center justify-between">
                <b className="text-base">{r.name}</b>
                <span className="flex gap-1">{!r.is_active && <Badge size="sm">غیرفعال</Badge>}{r.open_shift && <Badge size="sm" variant="success">شیفت باز</Badge>}</span>
              </div>
              <div className="text-[var(--text-secondary)]">انبار: {name(warehouses, r.warehouse_id)}</div>
              <div className="text-[var(--text-secondary)]">نقد: {name(accounts, r.cash_account_id)} · کارت‌خوان: {name(accounts, r.card_account_id)}</div>
              <div className="text-[var(--text-secondary)]">چاپ: {PAPER[r.receipt_paper]}{r.vat_enabled ? ' · با مالیات' : ''}{r.send_to_tax ? ' · صف مودیان' : ''}</div>
              <Button size="sm" variant="outline" iconStart={<Pencil size={13} />} onClick={() => setEdit({ id: r.id, in: { ...r } })}>ویرایش</Button>
            </CardContent></Card>
          ))}
        </div>
      )}
      {edit && <RegisterDialog tenantId={tenantId} initial={edit} warehouses={warehouses} cash={cash} bank={bank} priceLists={priceLists} onClose={() => setEdit(null)} />}
    </div>
  );
}

function RegisterDialog({ tenantId, initial, warehouses, cash, bank, priceLists, onClose }: {
  tenantId: string; initial: { id: string | null; in: RegisterInput }; warehouses: Opt[]; cash: CashAccount[]; bank: CashAccount[]; priceLists: Opt[]; onClose: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState<RegisterInput>(initial.in);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof RegisterInput>(k: K, x: RegisterInput[K]) => setV((p) => ({ ...p, [k]: x }));
  const save = () => start(async () => {
    setErr(null);
    const r = await saveRegisterAction(tenantId, initial.id, v);
    if (r.status === 'error') return setErr(r.message);
    onClose(); router.refresh();
  });
  const sel = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label="صندوق">
      <div className="w-full max-w-lg rounded-xl bg-[var(--bg-primary)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="font-semibold">{initial.id ? 'ویرایش صندوق' : 'صندوق جدید'}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-3 p-5 text-sm" onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type === 'text') { e.preventDefault(); save(); } }}>
          {err && <Alert variant="danger">{err}</Alert>}
          <label className="block space-y-1"><span>نام صندوق</span><input autoFocus value={v.name} onChange={(e) => set('name', e.target.value)} placeholder="مثلاً: صندوق ۱" className={sel} /></label>
          <label className="block space-y-1"><span>انبار برداشت کالا</span>
            <select value={v.warehouse_id} onChange={(e) => set('warehouse_id', e.target.value)} className={sel}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}</select></label>
          <label className="block space-y-1"><span>حساب نقد (صندوق خزانه‌داری)</span>
            <select value={v.cash_account_id} onChange={(e) => set('cash_account_id', e.target.value)} className={sel}>{cash.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
          <label className="block space-y-1"><span>حساب کارت‌خوان (بانک)</span>
            <select value={v.card_account_id ?? ''} onChange={(e) => set('card_account_id', e.target.value || null)} className={sel}>
              <option value="">بدون کارت‌خوان</option>{bank.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
          <label className="block space-y-1"><span>سقف تخفیف صندوقدار (٪)</span>
            <input type="number" min={0} max={100} step="0.5" aria-label="سقف تخفیف صندوق" value={v.max_discount_percent ?? '0'}
              onChange={(e) => set('max_discount_percent', e.target.value)} className={sel} />
            <span className="block text-[11px] text-[var(--text-tertiary)]">تخفیف بیشتر و تغییر قیمت فقط با مجوز مدیر و ثبت دلیل</span></label>
          <label className="block space-y-1"><span>فهرست قیمت</span>
            <select value={v.price_list_id ?? ''} onChange={(e) => set('price_list_id', e.target.value || null)} className={sel}>
              <option value="">فهرست قیمت پیش‌فرض شرکت</option>{priceLists.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
          <label className="block space-y-1"><span>کاغذ چاپ فیش</span>
            <select value={v.receipt_paper} onChange={(e) => set('receipt_paper', e.target.value as RegisterInput['receipt_paper'])} className={sel}>
              {Object.entries(PAPER).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <div className="grid grid-cols-1 gap-2 pt-1">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.vat_enabled} onChange={(e) => set('vat_enabled', e.target.checked)} /> محاسبه‌ی مالیات بر ارزش افزوده</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.send_to_tax} onChange={(e) => set('send_to_tax', e.target.checked)} /> ورود فاکتورها به صف سامانه‌ی مودیان</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال</label>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">مشتری فروش‌های بدون نام «مشتری متفرقه» است و خودکار ساخته می‌شود.</p>
          <div className="flex justify-end gap-2 border-t border-[var(--border-secondary)] pt-3">
            <Button variant="ghost" onClick={onClose}>انصراف</Button>
            <Button onClick={save} loading={pending} disabled={!v.name.trim() || !v.warehouse_id || !v.cash_account_id}>ذخیره</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
