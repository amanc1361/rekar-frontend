'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useRef, useState } from 'react';
import { Alert, Button, FormField, Input, SearchableSelect } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { todayIsoDate } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, Warehouse } from '@/types/api';
import type { GoodsItem, Invoice } from '@/features/store/invoices/types';
import type { CashAccount, Voucher, VoucherKind } from '@/features/treasury/core/types';
import type { CashMovementShift } from '@/features/pos/types';
import { METHOD_LABEL } from '@/features/treasury/core/types';
import { createRetailPurchaseAction, createRetailVoucherAction, searchRetailPurchaseGoodsAction, searchRetailSuppliersAction, searchRetailVoucherPartiesAction } from './financial-actions';
import { purchaseSchema, simpleMethods, voucherSchema } from './finance';
import { useFinancialDraft } from './useFinancialDraft';
import { FinancialRecovery } from './FinancialRecovery';
import { retailBase } from './access';

const panel = 'space-y-5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5';
const select = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';
export function PurchaseRecoveryOnly({ tenantId, userId, message }: { tenantId: string; userId: string; message: string }) {
  const state = useFinancialDraft({ tenantId, userId, operation: 'purchase', schema: purchaseSchema,
    send: (input) => createRetailPurchaseAction(tenantId, input), destination: (invoice: Invoice) => `${retailBase(tenantId)}/purchases/${invoice.id}` });
  return <div className="space-y-5"><FinancialRecovery state={state} /><Alert variant="warning">{message}</Alert></div>;
}
export function VoucherRecoveryOnly({ tenantId, userId, kind, message }: { tenantId: string; userId: string; kind: VoucherKind; message: string }) {
  const state = useFinancialDraft({ tenantId, userId, operation: kind, schema: voucherSchema,
    send: (input) => createRetailVoucherAction(tenantId, kind, input), destination: (voucher: Voucher) => `${retailBase(tenantId)}/${kind === 'receipt' ? 'receipts' : 'payments'}/${voucher.id}` });
  return <div className="space-y-5"><FinancialRecovery state={state} /><Alert variant="warning">{message}</Alert></div>;
}
type Option = { id: string; name: string; hint?: string };
function useOptions<T>(search: (q: string) => Promise<{ status: 'success'; data: T[] } | { status: 'error'; message: string }>, map: (item: T) => Option) {
  const [items, setItems] = useState<T[]>([]); const [error, setError] = useState(''); const sequence = useRef(0);
  const find = async (q: string) => {
    const index = ++sequence.current; setError('');
    try { const result = await search(q); if (index !== sequence.current) return;
      if (result.status === 'error') { setItems([]); setError(result.message); } else setItems(result.data);
    } catch { if (index === sequence.current) { setItems([]); setError('جست‌وجو انجام نشد؛ دوباره تلاش کنید.'); } }
  };
  return { items, options: items.map(map), error, find };
}

export function PurchaseForm({ tenantId, userId, fiscalYear, warehouses }: { tenantId: string; userId: string; fiscalYear: FiscalYearAccounting; warehouses: Warehouse[] }) {
  const [party, setParty] = useState<Option | null>(null); const [warehouseId, setWarehouseId] = useState(warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id ?? '');
  const [date, setDate] = useState(() => {
    const today = todayIsoDate(); return today >= fiscalYear.start_date.slice(0, 10) && today <= fiscalYear.end_date.slice(0, 10) ? today : fiscalYear.start_date.slice(0, 10);
  }); const [supplierNumber, setSupplierNumber] = useState(''); const [description, setDescription] = useState(''); const [vat, setVat] = useState(false);
  const suppliers = useOptions((q) => searchRetailSuppliersAction(tenantId, q), (p) => ({ id: p.id, name: p.name, hint: `${p.code} ${p.mobile}` }));
  const goods = useOptions((q) => searchRetailPurchaseGoodsAction(tenantId, q), (p) => ({ id: p.variant_id, name: p.name, hint: p.code }));
  const [lines, setLines] = useState<{ key: number; item: GoodsItem; quantity: string; unitPrice: string }[]>([]); const sequence = useRef(0);
  const state = useFinancialDraft({ tenantId, userId, operation: 'purchase', schema: purchaseSchema,
    send: (input) => createRetailPurchaseAction(tenantId, input), destination: (invoice: Invoice) => `${retailBase(tenantId)}/purchases/${invoice.id}` });
  return <div className="space-y-5"><FinancialRecovery state={state} /><form onSubmit={(event) => { event.preventDefault(); void state.start({ fiscalYearId: fiscalYear.id, date, partyId: party?.id ?? '', warehouseId, supplierNumber, description, vat,
    lines: lines.map((line) => ({ variantId: line.item.variant_id, unitId: line.item.base_unit_id, quantity: line.quantity, unitPrice: line.unitPrice })) },
    `${party?.name ?? ''} — ${warehouses.find((w) => w.id === warehouseId)?.name ?? ''} — ${date}\n${lines.map((line) => `${line.item.name}: ${line.quantity} × ${line.unitPrice} ریال`).join('\n')}\n${vat ? 'با محاسبه مالیات' : 'بدون محاسبه مالیات'}`); }}>
    <fieldset disabled={state.locked} className={panel}>
      <Alert variant="info">خرید، موجودی انبار و بدهی فروشنده را ثبت می‌کند. پرداخت پول را پس از ثبت فاکتور، جداگانه با قبض پرداخت انجام دهید.</Alert>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="فروشنده" htmlFor="purchase-party" required><SearchableSelect id="purchase-party" options={suppliers.options} value={party?.id ?? null} selectedLabel={party?.name} onChange={(_id, option) => setParty(option)} onSearch={(q) => void suppliers.find(q)} disabled={state.locked} /></FormField>
        <FormField label="انبار دریافت کالا" htmlFor="purchase-warehouse" required><select id="purchase-warehouse" className={select} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required><option value="">انتخاب انبار</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></FormField>
        <FormField label="تاریخ خرید" htmlFor="purchase-date" required><JalaliDateInput id="purchase-date" value={date} onChange={setDate} min={fiscalYear.start_date.slice(0, 10)} max={fiscalYear.end_date.slice(0, 10)} required disabled={state.locked} /></FormField>
        <FormField label="شماره فاکتور فروشنده (اختیاری)" htmlFor="purchase-supplier-number"><Input id="purchase-supplier-number" value={supplierNumber} onChange={(e) => setSupplierNumber(e.target.value)} maxLength={100} /></FormField>
      </div>
      {(suppliers.error || goods.error) && <Alert variant="danger">{suppliers.error || goods.error}</Alert>}
      <FormField label="افزودن کالا" htmlFor="purchase-goods"><SearchableSelect id="purchase-goods" options={goods.options} value={null} onSearch={(q) => void goods.find(q)} disabled={state.locked || lines.length >= 100} onChange={(id) => {
        const item = goods.items.find((g) => g.variant_id === id); if (!item) return;
        setLines((old) => [...old, { key: ++sequence.current, item, quantity: '1', unitPrice: '' }]);
      }} /></FormField>
      {!lines.length && <p className="text-sm text-[var(--text-secondary)]">حداقل یک کالا اضافه کنید. کالاهای سریالی و دارای بچ از فرم کامل ثبت می‌شوند.</p>}
      <div className="space-y-3">{lines.map((line, index) => <div key={line.key} className="grid items-end gap-3 rounded-lg border border-[var(--border-primary)] p-4 md:grid-cols-[1fr_10rem_12rem_auto]">
        <p className="self-center text-sm font-bold">{line.item.name} — {line.item.code}</p>
        <FormField label={`مقدار (${line.item.units.find((u) => u.id === line.item.base_unit_id)?.name ?? 'واحد اصلی'})`} htmlFor={`purchase-qty-${index}`} required><Input id={`purchase-qty-${index}`} inputMode="decimal" value={line.quantity} onChange={(e) => setLines((old) => old.map((l) => l.key === line.key ? { ...l, quantity: e.target.value } : l))} required /></FormField>
        <FormField label="بهای خرید هر واحد (ریال)" htmlFor={`purchase-price-${index}`} required><MoneyInput id={`purchase-price-${index}`} value={line.unitPrice} onChange={(value) => setLines((old) => old.map((l) => l.key === line.key ? { ...l, unitPrice: value } : l))} required /></FormField>
        <Button type="button" variant="ghost" onClick={() => setLines((old) => old.filter((l) => l.key !== line.key))}>حذف ردیف</Button>
      </div>)}</div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> محاسبه مالیات ارزش افزوده طبق تنظیمات کالا و شرکت</label>
      <FormField label="توضیحات" htmlFor="purchase-description"><Input id="purchase-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} /></FormField>
      <p className="text-sm leading-7 text-[var(--text-secondary)]">سال مالی: {fiscalYear.name}. مبلغ نهایی و مالیات هنگام ثبت محاسبه می‌شوند. برای تخفیف، هزینه‌های جانبی، خدمات و واحدهای فرعی از فرم کامل استفاده کنید.</p>
      <Button type="submit" loading={state.busy} disabled={!lines.length || !warehouseId || !party}>ثبت خرید و موجودی کالا</Button>
    </fieldset>
  </form></div>;
}

export function VoucherForm({ tenantId, userId, kind, accounts, initialParty, initialNote = '', initialAmount = '', allocation, cashShifts = [] }: {
  tenantId: string; userId: string; kind: VoucherKind; accounts: CashAccount[]; initialParty?: Option; initialNote?: string; initialAmount?: string;
  allocation?: { invoiceId: string; invoiceNumber: number; outstanding: string }; cashShifts?: CashMovementShift[];
}) {
  const [party, setParty] = useState<Option | null>(initialParty ?? null); const [date, setDate] = useState(todayIsoDate()); const [description, setDescription] = useState(initialNote);
  const [shiftId, setShiftId] = useState(''); const selectedShift = cashShifts.find((shift) => shift.id === shiftId);
  const parties = useOptions((q) => searchRetailVoucherPartiesAction(tenantId, kind, q), (p) => ({ id: p.id, name: p.name, hint: `${p.code} ${p.mobile}` }));
  type Method = (typeof simpleMethods)[VoucherKind][number];
  const [lines, setLines] = useState<{ key: number; method: Method; accountId: string; amount: string; reference: string }[]>([{ key: 0, method: 'cash', accountId: '', amount: initialAmount, reference: '' }]); const sequence = useRef(0);
  const state = useFinancialDraft({ tenantId, userId, operation: kind, schema: voucherSchema, send: (input) => createRetailVoucherAction(tenantId, kind, input),
    destination: (voucher: Voucher) => `${retailBase(tenantId)}/${kind === 'receipt' ? 'receipts' : 'payments'}/${voucher.id}` });
  const patch = (key: number, change: Partial<(typeof lines)[number]>) => setLines((old) => old.map((line) => line.key === key ? { ...line, ...change } : line));
  return <div className="space-y-5"><FinancialRecovery state={state} /><form onSubmit={(event) => { event.preventDefault(); void state.start({ date, partyId: party?.id ?? '', description, ...(shiftId ? { registerShiftId: shiftId } : {}),
    ...(allocation ? { allocationInvoiceId: allocation.invoiceId } : {}),
    lines: lines.map(({ key: _key, ...line }) => line) },
    `${kind === 'receipt' ? 'دریافت از' : 'پرداخت به'} ${party?.name ?? ''} — ${date}${selectedShift ? ` — شیفت ${selectedShift.register_name}` : ''}\n${lines.map((line) => `${METHOD_LABEL[line.method]}: ${line.amount} ریال — ${accounts.find((account) => account.id === line.accountId)?.title ?? ''}`).join('\n')}`); }}>
    <fieldset disabled={state.locked} className={panel}>
      <Alert variant="info">این قبض، {kind === 'receipt' ? 'دریافت از' : 'پرداخت به'} طرف حساب را در خزانه‌داری و حسابداری ثبت می‌کند. مبلغ را بر اساس وجه واقعاً جابه‌جاشده وارد کنید. {selectedShift ? 'بخش نقدی در شمارش همین شیفت محاسبه می‌شود؛ تاریخ قبض باید امروز باشد.' : 'برای وجه کشوی دارای شیفت باز، شیفت مربوط را انتخاب کنید. قبض بدون انتخاب شیفت در شمارش شیفت وارد نمی‌شود.'}</Alert>
      {allocation && <Alert variant="success">این قبض به فاکتور شماره {allocation.invoiceNumber.toLocaleString('fa-IR')} تخصیص می‌یابد. مانده فعلی فاکتور {Number(allocation.outstanding).toLocaleString('fa-IR')} ریال است؛ برای پرداخت جزئی مبلغ کمتر وارد کنید.</Alert>}
      {!!cashShifts.length && <FormField label="ارتباط با کشوی شیفت (اختیاری)" htmlFor="voucher-shift"><select id="voucher-shift" className={select} value={shiftId} onChange={(event) => {
        const id = event.target.value; const shift = cashShifts.find((item) => item.id === id); setShiftId(id);
        if (shift) { setDate(shift.movement_date); setLines((old) => old.map((line) => line.method === 'cash' ? { ...line, accountId: shift.cash_account_id } : line)); }
      }}><option value="">قبض مستقل از شیفت</option>{cashShifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.register_name} — شیفت باز</option>)}</select></FormField>}
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="طرف حساب" htmlFor="voucher-party" required><SearchableSelect id="voucher-party" value={party?.id ?? null} selectedLabel={party?.name} options={parties.options} onSearch={(q) => void parties.find(q)} onChange={(_id, option) => setParty(option)} disabled={state.locked} /></FormField>
        <FormField label="تاریخ قبض" htmlFor="voucher-date" required><JalaliDateInput id="voucher-date" value={date} onChange={setDate} required disabled={state.locked || !!selectedShift} /></FormField>
      </div>
      {parties.error && <Alert variant="danger">{parties.error}</Alert>}
      <div className="space-y-3">{lines.map((line, index) => <div key={line.key} className="grid gap-3 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-2">
        <FormField label="روش جابه‌جایی پول" htmlFor={`voucher-method-${index}`}><select id={`voucher-method-${index}`} className={select} value={line.method} onChange={(e) => patch(line.key, { method: e.target.value as Method, accountId: e.target.value === 'cash' && selectedShift ? selectedShift.cash_account_id : '' })}>{simpleMethods[kind].map((method) => <option key={method} value={method}>{METHOD_LABEL[method]}</option>)}</select></FormField>
        <FormField label={line.method === 'cash' ? 'صندوق نقدی' : 'حساب بانکی'} htmlFor={`voucher-account-${index}`} required><select id={`voucher-account-${index}`} className={select} value={line.accountId} onChange={(e) => patch(line.key, { accountId: e.target.value })} disabled={!!selectedShift && line.method === 'cash'} required><option value="">انتخاب حساب</option>{accounts.filter((account) => account.is_active && account.kind === (line.method === 'cash' ? 'cash' : 'bank')).map((account) => <option key={account.id} value={account.id}>{account.title}</option>)}</select></FormField>
        <FormField label="مبلغ (ریال)" htmlFor={`voucher-amount-${index}`} required><MoneyInput id={`voucher-amount-${index}`} value={line.amount} onChange={(value) => patch(line.key, { amount: value })} required /></FormField>
        <FormField label="شماره پیگیری (اختیاری)" htmlFor={`voucher-reference-${index}`}><Input id={`voucher-reference-${index}`} value={line.reference} onChange={(e) => patch(line.key, { reference: e.target.value })} maxLength={100} /></FormField>
        {lines.length > 1 && <Button type="button" variant="ghost" onClick={() => setLines((old) => old.filter((l) => l.key !== line.key))}>حذف ردیف</Button>}
      </div>)}</div>
      <Button type="button" variant="outline" disabled={lines.length >= 20} onClick={() => setLines((old) => [...old, { key: ++sequence.current, method: 'cash', accountId: selectedShift?.cash_account_id ?? '', amount: '', reference: '' }])}>افزودن روش دیگر</Button>
      <FormField label="توضیحات" htmlFor="voucher-description"><Input id="voucher-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} /></FormField>
      <p className="text-sm text-[var(--text-secondary)]">عملیات چک، تنخواه و اصلاح یا ابطال قبض در محیط کامل در دسترس است.</p>
      <Button type="submit" loading={state.busy} disabled={!party || !accounts.length}>{kind === 'receipt' ? 'ثبت دریافت پول' : 'ثبت پرداخت پول'}</Button>
    </fieldset>
  </form></div>;
}
