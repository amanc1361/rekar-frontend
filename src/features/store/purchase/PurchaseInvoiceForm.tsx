'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Paperclip, Plus, Save, Trash2, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input, SearchableSelect, type SearchableOption } from '@/components/ui';
import { useGridKeyboardNav } from '@/components/keyboard/useGridKeyboardNav';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { listPartiesAction } from '@/features/store/parties/actions';
import { listServicesAction } from '@/features/store/services/actions';
import type { FiscalYearAccounting } from '@/types/api';
import {
  createPurchaseInvoiceAction, deletePurchaseAttachmentAction, partyInfoAction, searchPurchaseGoodsAction,
  updatePurchaseInvoiceAction, uploadPurchaseAttachmentAction,
} from './actions';
import { fmt, preview } from './calc';
import type { ChargeInput, GoodsItem, LineInput, LineType, PartyInfo, PurchaseInput, PurchaseInvoice, Settlement } from './types';
import { SETTLEMENT_LABEL } from './types';

type Warehouse = { id: string; name: string; is_default?: boolean };
type FormLine = LineInput & { key: string; item_label: string; item_code: string; unit_name: string; units: { id: string; name: string }[]; vat_rate: string };

const MAX_FILE = 200 * 1024;
const cellCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
let seq = 0;
const key = () => `l${++seq}`;

function emptyLine(type: LineType, warehouseId: string | null): FormLine {
  return {
    key: key(), line_type: type, variant_id: null, warehouse_id: type === 'goods' ? warehouseId : null, unit_id: null, service_id: null,
    quantity: '1', unit_price: '', discount_mode: 'amount', discount_percent: '', discount_amount: '', description: '',
    item_label: '', item_code: '', unit_name: '', units: [], vat_rate: '0',
  };
}

function fromInvoice(inv: PurchaseInvoice): FormLine[] {
  return (inv.lines ?? []).map((l) => ({
    key: key(), line_type: l.line_type, variant_id: l.variant_id, warehouse_id: l.warehouse_id, unit_id: l.unit_id, service_id: l.service_id,
    quantity: l.quantity, unit_price: l.unit_price, discount_mode: 'amount', discount_percent: l.discount_percent, discount_amount: l.discount_amount,
    description: l.description, item_label: l.item_name, item_code: l.item_code, unit_name: l.unit_name,
    units: l.unit_id ? [{ id: l.unit_id, name: l.unit_name }] : [], vat_rate: l.vat_rate,
  }));
}

/**
 * فرم فاکتور خرید (ثبت، ویرایش، کپی). کیبوردمحور: Enter ← خانه‌ی بعد (در جدول ردیف‌ها
 * ردیف تازه هم می‌سازد)، Ctrl+Enter یا F3 ← ذخیره، Esc ← انصراف، Ctrl+Delete ← حذف ردیف.
 * محاسبات فقط پیش‌نمایش است؛ سرور همه‌ی مبالغ را دوباره حساب می‌کند.
 */
export function PurchaseInvoiceForm({ tenantId, fiscalYear, warehouses, defaultVatRate, nextNumber, existing, copyFrom }: {
  tenantId: string; fiscalYear: FiscalYearAccounting | null; warehouses: Warehouse[]; defaultVatRate: string; nextNumber: number;
  existing?: PurchaseInvoice; copyFrom?: PurchaseInvoice;
}) {
  const router = useRouter();
  const source = existing ?? copyFrom;
  const defaultWh = warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const inFY = (d: string) => !!fiscalYear && d >= fiscalYear.start_date && d <= fiscalYear.end_date;
  const [requestId] = useState(() => crypto.randomUUID()); // ارسال تکراری ← همان فاکتور
  const [date, setDate] = useState(existing?.invoice_date.slice(0, 10) ?? (inFY(today) ? today : fiscalYear?.start_date ?? today));
  const [supplierNo, setSupplierNo] = useState(existing?.supplier_invoice_number ?? '');
  const [partyId, setPartyId] = useState<string | null>(source?.party_id ?? null);
  const [partyLabel, setPartyLabel] = useState(source?.party_name ?? '');
  const [partyOptions, setPartyOptions] = useState<SearchableOption[]>([]);
  const [party, setParty] = useState<PartyInfo | null>(null);
  const [settlement, setSettlement] = useState<Settlement>(source?.settlement_type ?? 'credit');
  const [vat, setVat] = useState(source?.vat_enabled ?? false);
  const [description, setDescription] = useState(source?.description ?? '');
  const [lines, setLines] = useState<FormLine[]>(() => (source?.lines?.length ? fromInvoice(source) : [emptyLine('goods', defaultWh)]));
  const [charges, setCharges] = useState<ChargeInput[]>(() => (source?.charges ?? []).map((c) => ({ ...c })));
  const [file, setFile] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [goodsOptions, setGoodsOptions] = useState<Record<string, SearchableOption[]>>({});
  const [serviceOptions, setServiceOptions] = useState<Record<string, SearchableOption[]>>({});
  const goodsCache = useRef(new Map<string, GoodsItem>());
  const serviceCache = useRef(new Map<string, { code: string; description: string; unit: string; unit_price: string }>());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/store/invoices`;

  // طرف حساب: جست‌وجوی سمت سرور و اطلاعات کاربردی (مانده از Accounting)
  const searchParties = useCallback((q: string) => {
    listPartiesAction(tenantId, { q, perPage: 20 }).then((r) => r.status === 'success'
      && setPartyOptions(r.data.items.map((p) => ({ id: p.id, name: p.name, hint: p.code }))));
  }, [tenantId]);
  useEffect(() => { searchParties(''); }, [searchParties]);
  useEffect(() => {
    setParty(null);
    if (partyId) partyInfoAction(tenantId, partyId).then((r) => r.status === 'success' && setParty(r.data));
  }, [tenantId, partyId]);

  const setLine = (k: string, patch: Partial<FormLine>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)));
  const addLine = useCallback(() => setLines((ls) => [...ls, emptyLine(ls[ls.length - 1]?.line_type ?? 'goods', ls[ls.length - 1]?.warehouse_id ?? defaultWh)]), [defaultWh]);
  const removeLine = useCallback((i: number) => setLines((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : ls)), []);

  const searchGoods = (k: string, q: string) => searchPurchaseGoodsAction(tenantId, q).then((r) => {
    if (r.status !== 'success') return;
    r.data.forEach((g) => goodsCache.current.set(g.variant_id, g));
    setGoodsOptions((o) => ({ ...o, [k]: r.data.map((g) => ({ id: g.variant_id, name: g.name, hint: g.code })) }));
  });
  const searchServices = (k: string, q: string) => listServicesAction(tenantId, { page: 1, pageSize: 20, sort: 'code', dir: 'asc', filters: {}, extra: { q, status: 'active' } })
    .then((r) => {
      if ('error' in r) return;
      r.items.forEach((s) => serviceCache.current.set(s.id, s));
      setServiceOptions((o) => ({ ...o, [k]: r.items.map((s) => ({ id: s.id, name: s.description, hint: s.code })) }));
    });

  const pickGoods = (l: FormLine, id: string | null) => {
    const g = id ? goodsCache.current.get(id) : undefined;
    if (!g) return setLine(l.key, { variant_id: null, item_label: '', unit_id: null, units: [] });
    if (g.tracking_type !== 'none') return setError(`کالای «${g.name}» ردیابی بچ/سریال دارد؛ فعلاً از رسید انبار ثبت کنید`);
    setLine(l.key, {
      variant_id: g.variant_id, item_label: g.name, item_code: g.code, units: g.units.map((u) => ({ id: u.id, name: u.name })),
      unit_id: g.base_unit_id, unit_name: g.units.find((u) => u.id === g.base_unit_id)?.name ?? '', vat_rate: g.vat_rate,
      unit_price: l.unit_price || (Number(g.last_unit_price) > 0 ? g.last_unit_price : ''),
    });
  };
  const pickService = (l: FormLine, id: string | null) => {
    const s = id ? serviceCache.current.get(id) : undefined;
    if (!s) return setLine(l.key, { service_id: null, item_label: '' });
    setLine(l.key, { service_id: id, item_label: s.description, item_code: s.code, unit_name: s.unit, vat_rate: defaultVatRate, unit_price: l.unit_price || s.unit_price });
  };
  const setType = (l: FormLine, t: LineType) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...emptyLine(t, l.warehouse_id ?? defaultWh), key: l.key, quantity: l.quantity } : x)));

  const pv = useMemo(() => preview(lines, charges, vat), [lines, charges, vat]);
  const goodsLines = lines.filter((l) => l.line_type === 'goods' && l.variant_id);
  const goodsUnits = new Set(goodsLines.map((l) => l.unit_name));
  const goodsQty = goodsLines.reduce((a, l) => a + Number(l.quantity || 0), 0);

  const clientError = (): string | null => {
    if (!fiscalYear || fiscalYear.status !== 'open') return 'دوره مالی فعالِ باز انتخاب نشده است؛ از سوییچر بالای صفحه انتخاب کنید.';
    if (!inFY(date)) return `تاریخ فاکتور در محدوده‌ی دوره مالی فعال (${fiscalYear.name}) نیست.`;
    if (!partyId) return 'طرف حساب را انتخاب کنید';
    const filled = lines.filter((l) => l.variant_id || l.service_id);
    if (!filled.length) return 'فاکتور دست‌کم یک ردیف لازم دارد';
    for (const [i, l] of lines.entries()) {
      if (!l.variant_id && !l.service_id) continue;
      if (l.line_type === 'goods' && !l.warehouse_id) return `ردیف ${i + 1}: انبار الزامی است`;
      if (!(Number(l.quantity) > 0)) return `ردیف ${i + 1}: مقدار باید بیشتر از صفر باشد`;
    }
    for (const c of charges) if (!c.description.trim()) return 'شرح هر ردیف اضافات/کسورات الزامی است';
    if (file && file.size > MAX_FILE) return 'حجم پیوست بیش از ۲۰۰ کیلوبایت است';
    if (pv.final < 0n) return 'جمع کسورات از مبلغ فاکتور بیشتر است';
    return null;
  };

  const save = () => start(async () => {
    const ce = clientError();
    if (ce) return setError(ce);
    setError(null);
    const body: PurchaseInput = {
      client_request_id: existing ? undefined : requestId, fiscal_year_id: fiscalYear!.id, invoice_date: date, supplier_invoice_number: supplierNo,
      party_id: partyId!, settlement_type: settlement, vat_enabled: vat, description,
      lines: lines.filter((l) => l.variant_id || l.service_id).map(({ key: _k, item_label: _a, item_code: _b, unit_name: _c, units: _d, vat_rate: _e, ...l }) => ({
        ...l, unit_price: l.unit_price || '0', discount_percent: l.discount_percent || '0', discount_amount: l.discount_amount || '0',
        warehouse_id: l.line_type === 'goods' ? l.warehouse_id : null, unit_id: l.line_type === 'goods' ? l.unit_id : null,
      })),
      charges: charges.map((c) => ({ ...c, percent: c.percent || '0', amount: c.amount || '0' })),
    };
    const r = existing ? await updatePurchaseInvoiceAction(tenantId, existing.id, body) : await createPurchaseInvoiceAction(tenantId, body);
    if (r.status === 'error') return setError(r.message);
    const id = r.data.id;
    if (file) {
      const fd = new FormData();
      fd.set('file', file);
      const u = await uploadPurchaseAttachmentAction(tenantId, id, fd);
      if (u.status === 'error') setError(`فاکتور ثبت شد ولی پیوست بارگذاری نشد: ${u.message}`);
    } else if (removeAttachment && existing?.attachment_name) {
      await deletePurchaseAttachmentAction(tenantId, id);
    }
    // نقطه‌ی اتصال آینده: تسویه‌ی نقدی/ترکیبی ← صفحه‌ی پرداخت (هنوز پیاده‌سازی نشده؛ عمداً)
    router.push(`${base}/purchase/${id}`);
    router.refresh();
  });

  const onGridKeyDown = useGridKeyboardNav({ colCount: 9, onAddRow: addLine, onDeleteRow: removeLine, onSubmit: save });
  const setCharge = (i: number, patch: Partial<ChargeInput>) => setCharges((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const chargeTable = (kind: 'addition' | 'deduction', title: string) => (
    <section className="space-y-2 rounded-xl border border-[var(--border-primary)] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={13} />}
          onClick={() => setCharges((cs) => [...cs, { kind, description: '', calc_type: 'fixed', percent: '', amount: '' }])}>
          {kind === 'addition' ? 'افزودن اضافه' : 'افزودن کسر'}
        </Button>
      </div>
      {charges.map((c, i) => c.kind !== kind ? null : (
        <div key={i} className="grid grid-cols-[1fr_8rem_6rem_9rem_2rem] items-center gap-2">
          <Input value={c.description} onChange={(e) => setCharge(i, { description: e.target.value })} aria-label="شرح"
            placeholder={kind === 'addition' ? 'حمل، بسته‌بندی، بیمه، بارگیری…' : 'کسورات قراردادی، تخفیف توافقی…'} />
          <select className={cellCls} value={c.calc_type} onChange={(e) => setCharge(i, { calc_type: e.target.value as ChargeInput['calc_type'] })} aria-label="نوع محاسبه">
            <option value="fixed">مبلغ ثابت</option><option value="percentage">درصدی</option>
          </select>
          <Input inputMode="decimal" dir="ltr" disabled={c.calc_type !== 'percentage'} value={c.calc_type === 'percentage' ? c.percent : ''}
            onChange={(e) => setCharge(i, { percent: e.target.value })} aria-label="درصد" placeholder="٪" />
          {c.calc_type === 'fixed'
            ? <MoneyInput value={c.amount} onChange={(v) => setCharge(i, { amount: v })} className="h-9" />
            : <div className="flex h-9 items-center justify-end rounded-md bg-[var(--bg-secondary)] px-2 text-sm tabular-nums">{fmt(pv.charges[i] ?? 0n)}</div>}
          <button type="button" aria-label="حذف ردیف" onClick={() => setCharges((cs) => cs.filter((_, j) => j !== i))}
            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={14} /></button>
        </div>
      ))}
    </section>
  );

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {error && <Alert variant="danger">{error}</Alert>}

      <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-4">
        <FormField label="شماره" htmlFor="pi_no">
          <Input id="pi_no" disabled value={existing ? existing.invoice_number.toLocaleString('fa-IR') : `خودکار (${nextNumber.toLocaleString('fa-IR')})`} />
        </FormField>
        <FormField label="تاریخ" htmlFor="pi_date" required>
          <JalaliDateInput id="pi_date" value={date} onChange={setDate} min={fiscalYear?.start_date} max={fiscalYear?.end_date} required error={!inFY(date)} />
        </FormField>
        <FormField label="شماره فاکتور فروشنده" htmlFor="pi_sno">
          <Input id="pi_sno" dir="ltr" value={supplierNo} onChange={(e) => setSupplierNo(e.target.value)} maxLength={50} />
        </FormField>
        <FormField label="نوع تسویه" htmlFor="pi_settle" required>
          <div id="pi_settle" role="radiogroup" className="flex h-10 items-center gap-1 rounded-md bg-[var(--bg-secondary)] p-1">
            {(Object.keys(SETTLEMENT_LABEL) as Settlement[]).map((s) => (
              <label key={s} className={`flex h-8 flex-1 cursor-pointer items-center justify-center rounded text-sm ${settlement === s ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                <input type="radio" className="sr-only" name="settlement" checked={settlement === s} onChange={() => setSettlement(s)} />{SETTLEMENT_LABEL[s]}
              </label>
            ))}
          </div>
        </FormField>
        <div className="md:col-span-2">
          <FormField label="طرف حساب" htmlFor="pi_party" required>
            <SearchableSelect id="pi_party" aria-label="طرف حساب" placeholder="جست‌وجوی نام یا کد طرف حساب" options={partyOptions} value={partyId}
              selectedLabel={partyLabel} onSearch={searchParties} onChange={(id, o) => { setPartyId(id); setPartyLabel(o?.name ?? ''); }} />
          </FormField>
        </div>
        <div className="flex items-end md:col-span-2">
          {party && (
            <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              <span>کد: <b className="text-[var(--text-primary)]">{party.code}</b></span>
              {party.mobile && <span dir="ltr">{party.mobile}</span>}
              <span>مانده: <b className={Number(party.balance) < 0 ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'}>
                {Math.abs(Number(party.balance)).toLocaleString('fa-IR')} {Number(party.balance) > 0 ? 'بدهکار' : Number(party.balance) < 0 ? 'بستانکار' : ''}</b></span>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--border-primary)]">
        <div className="overflow-x-auto" onKeyDown={onGridKeyDown}>
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              <tr>{['#', 'نوع', 'کالا / خدمت', 'انبار', 'مقدار', 'واحد', 'فی', 'تخفیف ٪', 'تخفیف (مبلغ)', 'شرح ردیف', 'خالص', ''].map((h, i) => (
                <th key={i} className="px-2 py-2 text-start font-medium">{h}</th>))}</tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.key} className="border-t border-[var(--border-primary)] align-top">
                  <td className="px-2 py-1.5 text-xs text-[var(--text-tertiary)] tabular-nums">{(i + 1).toLocaleString('fa-IR')}</td>
                  <td className="w-24 px-1 py-1" data-grid-row={i} data-grid-col={0}>
                    <select className={cellCls} value={l.line_type} onChange={(e) => setType(l, e.target.value as LineType)} aria-label="نوع ردیف">
                      <option value="goods">کالا</option><option value="service">خدمت</option>
                    </select>
                  </td>
                  <td className="w-64 px-1 py-1" data-grid-row={i} data-grid-col={1}>
                    {l.line_type === 'goods'
                      ? <SearchableSelect aria-label="کالا" placeholder="کد، بارکد یا نام کالا" options={goodsOptions[l.key] ?? []} value={l.variant_id}
                          selectedLabel={l.item_label} onSearch={(q) => searchGoods(l.key, q)} onChange={(id) => pickGoods(l, id)} />
                      : <SearchableSelect aria-label="خدمت" placeholder="کد یا شرح خدمت" options={serviceOptions[l.key] ?? []} value={l.service_id}
                          selectedLabel={l.item_label} onSearch={(q) => searchServices(l.key, q)} onChange={(id) => pickService(l, id)} />}
                  </td>
                  <td className="w-36 px-1 py-1" data-grid-row={i} data-grid-col={2}>
                    {l.line_type === 'goods'
                      ? <select className={cellCls} value={l.warehouse_id ?? ''} onChange={(e) => setLine(l.key, { warehouse_id: e.target.value || null })} aria-label="انبار">
                          <option value="">—</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                      : <span className="flex h-9 items-center px-2 text-xs text-[var(--text-tertiary)]">—</span>}
                  </td>
                  <td className="w-24 px-1 py-1" data-grid-row={i} data-grid-col={3}>
                    <Input inputMode="decimal" dir="ltr" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} aria-label="مقدار" className="h-9" />
                  </td>
                  <td className="w-28 px-1 py-1" data-grid-row={i} data-grid-col={4}>
                    {l.line_type === 'goods' && l.units.length > 1
                      ? <select className={cellCls} value={l.unit_id ?? ''} aria-label="واحد"
                          onChange={(e) => setLine(l.key, { unit_id: e.target.value, unit_name: l.units.find((u) => u.id === e.target.value)?.name ?? '' })}>
                          {l.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      : <span className="flex h-9 items-center px-2 text-sm text-[var(--text-secondary)]">{l.unit_name || '—'}</span>}
                  </td>
                  <td className="w-32 px-1 py-1" data-grid-row={i} data-grid-col={5}>
                    <MoneyInput value={l.unit_price} onChange={(v) => setLine(l.key, { unit_price: v })} className="h-9" />
                  </td>
                  <td className="w-20 px-1 py-1" data-grid-row={i} data-grid-col={6}>
                    <Input inputMode="decimal" dir="ltr" aria-label="درصد تخفیف" className="h-9"
                      value={l.discount_mode === 'percent' ? l.discount_percent : pv.lines[i]?.discountPercent === '0' ? '' : pv.lines[i]?.discountPercent}
                      onChange={(e) => setLine(l.key, { discount_mode: 'percent', discount_percent: e.target.value })} />
                  </td>
                  <td className="w-32 px-1 py-1" data-grid-row={i} data-grid-col={7}>
                    <MoneyInput className="h-9" value={l.discount_mode === 'amount' ? l.discount_amount : (pv.lines[i]?.discountAmount ?? 0n).toString()}
                      onChange={(v) => setLine(l.key, { discount_mode: 'amount', discount_amount: v })} />
                  </td>
                  <td className="w-44 px-1 py-1" data-grid-row={i} data-grid-col={8}>
                    <Input value={l.description} onChange={(e) => setLine(l.key, { description: e.target.value })} aria-label="شرح ردیف" className="h-9" maxLength={300} />
                  </td>
                  <td className="w-32 px-2 py-1.5 text-end font-medium tabular-nums">{fmt(pv.lines[i]?.net ?? 0n)}</td>
                  <td className="px-1 py-1">
                    <button type="button" aria-label="حذف ردیف" title="حذف ردیف (Ctrl+Delete)" onClick={() => removeLine(i)} tabIndex={-1}
                      className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border-primary)] px-3 py-2 text-xs text-[var(--text-tertiary)]">
          <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={13} />} onClick={addLine}>افزودن ردیف</Button>
          <span>Enter: خانه‌ی بعد · Ctrl+Delete: حذف ردیف · Ctrl+Enter یا F3: ذخیره · Esc: انصراف</span>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {chargeTable('addition', 'اضافات')}
            {chargeTable('deduction', 'سایر کسورات')}
          </div>
          <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-2">
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> محاسبه مالیات بر ارزش افزوده
              </label>
              <FormField label="پیوست (حداکثر ۲۰۰ کیلوبایت)" htmlFor="pi_file">
                <div className="flex items-center gap-2 text-sm">
                  <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-primary)] px-3 hover:bg-[var(--bg-secondary)]">
                    <Paperclip size={14} /> {file ? file.name : existing?.attachment_name && !removeAttachment ? existing.attachment_name : 'انتخاب فایل'}
                    <input id="pi_file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.docx,.doc"
                      onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && f.size > MAX_FILE) { setError('حجم پیوست بیش از ۲۰۰ کیلوبایت است'); return; } setFile(f); setRemoveAttachment(false); }} />
                  </label>
                  {(file || (existing?.attachment_name && !removeAttachment)) && (
                    <button type="button" aria-label="برداشتن پیوست" onClick={() => { setFile(null); setRemoveAttachment(true); }}
                      className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={14} /></button>
                  )}
                </div>
              </FormField>
            </div>
            <FormField label="توضیحات" htmlFor="pi_desc">
              <textarea id="pi_desc" className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 text-sm"
                value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </section>
        </div>

        <aside className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-4 text-sm">
          {[
            ['جمع ناخالص کالاها و خدمات', pv.gross], ['جمع تخفیف ردیف‌ها', pv.discount], ['جمع خالص ردیف‌ها', pv.linesNet],
            ['جمع اضافات', pv.additions], ['جمع سایر کسورات', pv.deductions], ['مالیات بر ارزش افزوده', pv.vat],
          ].map(([t, v]) => (
            <div key={t as string} className="flex justify-between"><span className="text-[var(--text-secondary)]">{t as string}</span><span className="tabular-nums">{fmt(v as bigint)}</span></div>
          ))}
          <div className="flex justify-between border-t border-[var(--border-primary)] pt-3 text-base font-bold">
            <span>مبلغ نهایی فاکتور</span><span className="tabular-nums">{fmt(pv.final)}</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <Badge variant="default" size="sm">{lines.filter((l) => l.variant_id || l.service_id).length.toLocaleString('fa-IR')} ردیف</Badge>
            {goodsLines.length > 0 && (goodsUnits.size === 1
              ? <Badge variant="default" size="sm">جمع مقدار کالاها: {goodsQty.toLocaleString('fa-IR')} {[...goodsUnits][0]}</Badge>
              : <Badge variant="default" size="sm">{goodsLines.length.toLocaleString('fa-IR')} ردیف کالا (واحدهای متفاوت)</Badge>)}
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="submit" variant="primary" className="flex-1" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
            <Button type="button" variant="ghost" onClick={() => router.push(existing ? `${base}/purchase/${existing.id}` : base)}>انصراف</Button>
          </div>
        </aside>
      </div>
    </form>
  );
}
