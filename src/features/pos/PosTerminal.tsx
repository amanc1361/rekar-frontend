'use client';

// صفحه‌ی فروش صندوق: بارکد/جست‌وجو، سبد، جمع دقیق سرور (پیش‌محاسبه)، پرداخت ترکیبی نقد/کارت/نسیه، چاپ فیش با قالب،
// فاکتورهای معلق. هر فروش = فاکتور فروش استاندارد + قبض دریافت خزانه‌داری (سرور). کاملاً با صفحه‌کلید.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Barcode, CheckCircle2, Minus, PauseCircle, Plus, Printer, Search, Trash2, Undo2, User, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';
import { AmountInput } from '@/features/treasury/core/ui';
import { getInvoiceAction } from '@/features/store/invoices/actions';
import { getPartyAction, listPartiesAction } from '@/features/store/parties/actions';
import type { GoodsItem, LineInput } from '@/features/store/invoices/types';
import type { Party } from '@/features/store/parties/types';
import { DocumentPrintSheets, type PrintCompany, type PrintDoc } from '@/features/store/print/DocumentPrintSheets';
import { invoicePrintDoc } from '@/features/store/print/builders';
import { getFieldValuesAction, listFieldDefsAction } from '@/features/customfields/actions';
import { listTemplatesAction } from '@/features/printtemplates/actions';
import { normalizeConfig } from '@/features/printtemplates/presets';
import type { TemplateConfig } from '@/features/printtemplates/types';
import { checkoutAction, deleteHoldAction, listHoldsAction, posBarcodeAction, posReturnAction, quoteAction, returnableAction, saveHoldAction, searchPosItemsAction, type Returnable, type ReturnResult } from './actions';
import type { CheckoutResult, Hold, Quote, Register, Shift } from './types';

type CartLine = { key: string; item: GoodsItem; unitId: string; qty: string; price: string; discount: string };
type Customer = { id: string; name: string; code: string } | null;

const fa = (v: string | number) => Number(v || 0).toLocaleString('fa-IR');
const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const num = (s: string) => Number(toEn(s || '0')) || 0;
const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

export function PosTerminal({ tenantId, register, shift, company, userName, onCloseShift }: {
  tenantId: string; register: Register; shift: Shift; company: PrintCompany | null; userName: string; onCloseShift: () => void;
}) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [sel, setSel] = useState(0);
  const [customer, setCustomer] = useState<Customer>(null);
  const [invDiscount, setInvDiscount] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState<CheckoutResult | null>(null);
  const [holdsOpen, setHoldsOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [holdsCount, setHoldsCount] = useState(0);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [printJob, setPrintJob] = useState<{ doc: PrintDoc<unknown>; template: TemplateConfig | null } | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const discountRef = useRef<HTMLDivElement>(null);
  const requestId = useRef<string>(newId()); // یک شناسه برای هر فروش؛ تکرار پس از خطا همان را می‌فرستد (بدون فاکتور تکراری)

  useEffect(() => { try { setAutoPrint(localStorage.getItem('rekar.pos.autoprint') === '1'); } catch { /* */ } }, []);
  const refreshHolds = useCallback(() => listHoldsAction(tenantId, register.id).then((r) => r.status === 'success' && setHoldsCount(r.data.length)), [tenantId, register.id]);
  useEffect(() => { void refreshHolds(); }, [refreshHolds]);

  const lines: LineInput[] = useMemo(() => cart.map((l) => ({
    line_type: 'goods', variant_id: l.item.variant_id, warehouse_id: register.warehouse_id, unit_id: l.unitId, service_id: null,
    quantity: String(num(l.qty)), unit_price: String(num(l.price)), discount_mode: 'amount', discount_percent: '0',
    discount_amount: String(num(l.discount)), description: '',
  })), [cart, register.warehouse_id]);

  // جمع دقیق سرور (همان محاسبه‌گر فاکتور فروش) — با تأخیر کوتاه پس از هر تغییر
  useEffect(() => {
    if (lines.length === 0) { setQuote(null); setQuoteErr(null); return; }
    setQuoting(true);
    const t = window.setTimeout(async () => {
      const r = await quoteAction(tenantId, { register_id: register.id, party_id: customer?.id ?? null, lines, invoice_discount: String(num(invDiscount)) });
      setQuoting(false);
      if (r.status === 'error') { setQuoteErr(r.message); setQuote(null); return; }
      setQuoteErr(null); setQuote(r.data);
    }, 250);
    return () => window.clearTimeout(t);
  }, [lines, customer, invDiscount, tenantId, register.id]);

  // qty: کالای وزنی بارکد ترازو ← ردیف جدا با وزن خوانده‌شده (هر برچسب وزن خودش را دارد)
  const addItem = useCallback((item: GoodsItem, qty?: string | null) => {
    setError(null);
    setCart((c) => {
      if (qty) {
        setSel(c.length);
        return [...c, { key: newId(), item, unitId: item.base_unit_id, qty: String(Number(qty)), price: String(Math.round(Number(item.default_price) || 0)), discount: '' }];
      }
      const i = c.findIndex((l) => l.item.variant_id === item.variant_id && l.unitId === item.base_unit_id && !num(l.discount));
      if (i >= 0) {
        const next = [...c];
        next[i] = { ...next[i], qty: String(num(next[i].qty) + 1) };
        setSel(i);
        return next;
      }
      setSel(c.length);
      return [...c, { key: newId(), item, unitId: item.base_unit_id, qty: '1', price: String(Math.round(Number(item.default_price) || 0)), discount: '' }];
    });
    searchRef.current?.focus();
  }, []);

  const setLine = (i: number, patch: Partial<CartLine>) => setCart((c) => c.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const removeLine = (i: number) => { setCart((c) => c.filter((_, j) => j !== i)); setSel((s) => Math.max(0, Math.min(s, cart.length - 2))); };
  const clearSale = useCallback(() => {
    setCart([]); setCustomer(null); setInvDiscount(''); setQuote(null); setError(null); setSel(0);
    requestId.current = newId();
    searchRef.current?.focus();
  }, []);

  const printInvoice = useCallback(async (invoiceId: string) => {
    const [inv, tpls, defs, vals] = await Promise.all([getInvoiceAction('sale', tenantId, invoiceId), listTemplatesAction(tenantId, 'sale'), listFieldDefsAction(tenantId, 'sale'), getFieldValuesAction(tenantId, 'sale', invoiceId)]);
    if (inv.status !== 'success') return setError('چاپ: فاکتور بارگذاری نشد');
    for (const result of [tpls, defs, vals]) if (result.status === 'error') return setError(`چاپ: ${result.message}`);
    if (tpls.status !== 'success' || defs.status !== 'success' || vals.status !== 'success') return;
    const party = await getPartyAction(tenantId, inv.data.party_id);
    if (party.status === 'error') return setError(`چاپ: ${party.message}`);
    const paper = register.receipt_paper;
    const list = tpls.status === 'success' ? tpls.data.filter((t) => t.paper === paper) : [];
    const t = list.find((x) => x.is_default) ?? list[0];
    const custom = defs.data.filter((f) => f.is_active && vals.data[f.id]).map((f) => ({ k: f.label, v: f.field_type === 'date' ? new Date(vals.data[f.id]).toLocaleDateString('fa-IR') : vals.data[f.id] }));
    setPrintJob({ doc: { ...invoicePrintDoc('sale', inv.data, party.data as Party, null), custom } as PrintDoc<unknown>, template: t ? normalizeConfig(t.config) : null });
  }, [tenantId, register.receipt_paper]);

  const holdSale = useCallback(async () => {
    if (cart.length === 0) return;
    const label = customer ? customer.name : `سبد ${new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;
    const r = await saveHoldAction(tenantId, register.id, label, { cart, customer, invDiscount });
    if (r.status === 'error') return setError(r.message);
    clearSale(); void refreshHolds();
  }, [cart, customer, invDiscount, tenantId, register.id, clearSale, refreshHolds]);

  // F2 جست‌وجو، F4 مشتری، F6 تخفیف و Esc پاک‌کردن سبد، میان‌بر محلی
  // صندوق‌اند؛ میان‌بر سراسری (F4 = حذف و…) نباید روی آن‌ها عمل کند.
  useClaimLocalShortcuts(['F2', 'F4', 'F6', 'Escape']);

  // میان‌برها
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paying || done || holdsOpen || customerOpen || returnOpen) return;
      const inField = e.target instanceof HTMLInputElement && e.target !== searchRef.current;
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      else if (e.key === 'F4') { e.preventDefault(); setCustomerOpen(true); }
      else if (e.key === 'F6') { e.preventDefault(); discountRef.current?.querySelector('input')?.focus(); }
      else if (e.key === 'F8') { e.preventDefault(); void holdSale(); }
      else if (e.key === 'F7') { e.preventDefault(); setReturnOpen(true); }
      else if (e.key === 'F9' || (e.key === 'Enter' && e.ctrlKey)) { e.preventDefault(); if (canPay) setPaying(true); }
      else if (e.key === 'Escape' && cart.length && !inField) { e.preventDefault(); if (window.confirm('سبد پاک شود؟')) clearSale(); }
      else if (!inField && cart.length && (e.key === '+' || e.key === '-') && document.activeElement === searchRef.current && !searchRef.current?.value) {
        e.preventDefault();
        const q = num(cart[sel]?.qty) + (e.key === '+' ? 1 : -1);
        if (q > 0) setLine(sel, { qty: String(q) });
      } else if (!inField && cart.length && e.key === 'Delete' && document.activeElement === searchRef.current && !searchRef.current?.value) {
        e.preventDefault(); removeLine(sel);
      } else if (!inField && cart.length && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && document.activeElement === searchRef.current && !searchRef.current?.value) {
        e.preventDefault(); setSel((s) => Math.max(0, Math.min(cart.length - 1, s + (e.key === 'ArrowDown' ? 1 : -1))));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const total = quote ? Number(quote.final) : 0;
  // ردیف بدون قیمت یا مقدار: پرداخت مجاز نیست (فروش صفر ناخواسته)
  const badLine = cart.findIndex((l) => num(l.qty) <= 0 || num(l.price) <= 0);
  const canPay = !!quote && cart.length > 0 && !quoting && !quoteErr && badLine < 0;
  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[560px] flex-col gap-3" dir="rtl">
      {/* نوار بالا */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 py-2.5">
        <div className="font-bold">{register.name}</div>
        <span className="text-xs text-[var(--text-tertiary)]">شیفت از {new Date(shift.opened_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} — {userName}</span>
        <button type="button" onClick={() => setCustomerOpen(true)} title="F4"
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-2.5 py-1 text-sm hover:bg-[var(--interactive-hover)]">
          <User size={14} /> {customer ? customer.name : 'مشتری متفرقه'} <kbd className="text-[10px] text-[var(--text-tertiary)]">F4</kbd>
        </button>
        <div className="ms-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setReturnOpen(true)} iconStart={<Undo2 size={14} />} title="F7">برگشت از فروش</Button>
          <Button size="sm" variant="ghost" onClick={() => setHoldsOpen(true)} iconStart={<PauseCircle size={14} />}>معلق‌ها{holdsCount ? ` (${fa(holdsCount)})` : ''}</Button>
          <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={autoPrint}
            onChange={(e) => { setAutoPrint(e.target.checked); try { localStorage.setItem('rekar.pos.autoprint', e.target.checked ? '1' : '0'); } catch { /* */ } }} /> چاپ خودکار فیش</label>
          <Button size="sm" variant="outline" onClick={onCloseShift}>بستن شیفت</Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1fr_340px]">
        {/* سبد */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]">
          <GoodsSearch tenantId={tenantId} registerId={register.id} inputRef={searchRef} onPick={addItem} onError={setError} />
          {error && <div className="px-3 pt-2"><Alert variant="danger">{error}</Alert></div>}
          <div className="min-h-0 flex-1 overflow-auto">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-tertiary)]">
                <Barcode size={40} />
                <p className="text-sm">بارکد را بخوانید یا نام کالا را جست‌وجو کنید</p>
                <p className="text-xs">F2 جست‌وجو · F4 مشتری · F6 تخفیف · F8 معلق · F9 پرداخت · + / − مقدار · Delete حذف</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr><th className="w-8 p-2">#</th><th className="p-2 text-right">کالا</th><th className="w-28 p-2">مقدار</th><th className="w-24 p-2">واحد</th>
                    <th className="w-32 p-2">فی</th><th className="w-28 p-2">تخفیف</th><th className="w-32 p-2 text-left">مبلغ</th><th className="w-8" /></tr>
                </thead>
                <tbody>
                  {cart.map((l, i) => {
                    const amount = num(l.qty) * num(l.price) - num(l.discount);
                    const stock = Number(l.item.stock || 0);
                    return (
                      <tr key={l.key} onClick={() => setSel(i)} className={`border-t border-[var(--border-secondary)] ${i === sel ? 'bg-[var(--color-brand-50,#eff6ff)]' : ''}`}>
                        <td className="p-2 text-center text-xs text-[var(--text-tertiary)]">{fa(i + 1)}</td>
                        <td className="p-2"><div className="font-medium">{l.item.name}</div>
                          <div className={`text-[11px] ${stock < num(l.qty) ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]'}`}>{l.item.code} · موجودی {fa(stock)}</div></td>
                        <td className="p-1"><div className="flex items-center gap-0.5">
                          <button type="button" aria-label="کم کردن" onClick={() => num(l.qty) > 1 && setLine(i, { qty: String(num(l.qty) - 1) })} className="rounded p-1 hover:bg-[var(--interactive-hover)]"><Minus size={12} /></button>
                          <input value={l.qty} onChange={(e) => setLine(i, { qty: toEn(e.target.value) })} inputMode="decimal" aria-label={`مقدار ${l.item.name}`}
                            className="h-8 w-12 rounded border border-[var(--border-primary)] bg-transparent text-center" />
                          <button type="button" aria-label="افزودن" onClick={() => setLine(i, { qty: String(num(l.qty) + 1) })} className="rounded p-1 hover:bg-[var(--interactive-hover)]"><Plus size={12} /></button>
                        </div></td>
                        <td className="p-1"><select value={l.unitId} onChange={(e) => setLine(i, { unitId: e.target.value })} aria-label="واحد"
                          className="h-8 w-full rounded border border-[var(--border-primary)] bg-transparent text-xs">
                          {l.item.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></td>
                        <td className="p-1"><AmountInput value={l.price} onChange={(v) => setLine(i, { price: v })} aria-label={`فی ${l.item.name}`} /></td>
                        <td className="p-1"><AmountInput value={l.discount} onChange={(v) => setLine(i, { discount: v })} aria-label={`تخفیف ${l.item.name}`} placeholder="۰" /></td>
                        <td className="p-2 text-left font-medium tabular-nums">{fa(Math.max(0, amount))}</td>
                        <td className="p-1"><button type="button" aria-label={`حذف ${l.item.name}`} onClick={() => removeLine(i)} className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]"><Trash2 size={14} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* جمع و پرداخت */}
        <aside className="flex flex-col gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4">
          <div ref={discountRef} className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">تخفیف فاکتور <kbd className="text-[10px]">F6</kbd></label>
            <AmountInput value={invDiscount} onChange={setInvDiscount} placeholder="۰" aria-label="تخفیف فاکتور" />
          </div>
          <dl className="space-y-1.5 text-sm">
            <Row k="جمع کالاها" v={quote?.gross} />
            <Row k="تخفیف ردیف‌ها" v={quote?.discount} />
            <Row k="تخفیف فاکتور" v={quote?.deductions} />
            {register.vat_enabled && <Row k="مالیات و عوارض" v={quote?.vat} />}
          </dl>
          <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-center">
            <div className="text-xs text-[var(--text-secondary)]">قابل پرداخت</div>
            <div className="mt-1 text-3xl font-black tabular-nums">{quoting ? '…' : fa(total)}</div>
            <div className="text-[11px] text-[var(--text-tertiary)]">ریال</div>
          </div>
          {quoteErr && <Alert variant="danger">{quoteErr}</Alert>}
          {badLine >= 0 && <Alert variant="warning">ردیف {fa(badLine + 1)} قیمت یا مقدار ندارد.</Alert>}
          <Button className="h-14 text-lg" disabled={!canPay} onClick={() => setPaying(true)}>پرداخت (F9)</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={holdSale} disabled={cart.length === 0} iconStart={<PauseCircle size={14} />}>معلق (F8)</Button>
            <Button variant="ghost" onClick={() => cart.length && window.confirm('سبد پاک شود؟') && clearSale()} disabled={cart.length === 0} iconStart={<X size={14} />}>پاک کردن</Button>
          </div>
        </aside>
      </div>

      {paying && quote && (
        <PayDialog total={total} walkIn={!customer} onClose={() => setPaying(false)} onPay={async (p) => {
          const r = await checkoutAction(tenantId, {
            shift_id: shift.id, client_request_id: requestId.current, party_id: customer?.id ?? null, lines, invoice_discount: String(num(invDiscount)),
            cash_received: p.cash, card: p.card, card_reference: p.ref, expected_total: String(total), note: '', override_reason: p.reason,
          });
          if (r.status === 'error') return r.message;
          setPaying(false); setDone(r.data);
          if (autoPrint) void printInvoice(r.data.invoice_id);
          return null;
        }} />
      )}
      {done && (
        <DoneDialog result={done} onPrint={() => printInvoice(done.invoice_id)} onNext={() => { setDone(null); clearSale(); }} />
      )}
      {returnOpen && <ReturnDialog tenantId={tenantId} shiftId={shift.id} onClose={() => { setReturnOpen(false); searchRef.current?.focus(); }} />}
      {holdsOpen && (
        <HoldsDialog tenantId={tenantId} registerId={register.id} onClose={() => { setHoldsOpen(false); void refreshHolds(); searchRef.current?.focus(); }}
          onRecall={(h) => {
            const p = h.payload as { cart: CartLine[]; customer: Customer; invDiscount: string };
            setCart(p.cart ?? []); setCustomer(p.customer ?? null); setInvDiscount(p.invDiscount ?? ''); requestId.current = newId();
            void deleteHoldAction(tenantId, h.id).then(refreshHolds); setHoldsOpen(false); searchRef.current?.focus();
          }} />
      )}
      {customerOpen && (
        <CustomerDialog tenantId={tenantId} onClose={() => { setCustomerOpen(false); searchRef.current?.focus(); }}
          onPick={(c) => { setCustomer(c); setCustomerOpen(false); searchRef.current?.focus(); }} />
      )}
      {printJob && <DocumentPrintSheets size={register.receipt_paper} company={company} doc={printJob.doc} template={printJob.template} onDone={() => setPrintJob(null)} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  return <div className="flex justify-between"><dt className="text-[var(--text-secondary)]">{k}</dt><dd className="tabular-nums">{v ? fa(v) : '—'}</dd></div>;
}

/** جست‌وجو/بارکد: Enter روی متن عددی بلند ← بارکد؛ تایپ ← نتایج (↑↓ و Enter) */
function GoodsSearch({ tenantId, registerId, inputRef, onPick, onError }: {
  tenantId: string; registerId: string; inputRef: React.RefObject<HTMLInputElement | null>; onPick: (g: GoodsItem, qty?: string | null) => void; onError: (m: string | null) => void;
}) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<GoodsItem[]>([]);
  const [hi, setHi] = useState(0);
  useEffect(() => {
    const t = toEn(q.trim());
    if (t.length < 2 || /^\d{6,}$/.test(t)) { setResults([]); return; }
    const h = window.setTimeout(() => searchPosItemsAction(tenantId, registerId, t).then((r) => { if (r.status === 'success') { setResults(r.data); setHi(0); } }), 200);
    return () => window.clearTimeout(h);
  }, [q, tenantId, registerId]);
  const pick = (g: GoodsItem, qty?: string | null) => { onPick(g, qty); setQ(''); setResults([]); };
  const submit = async () => {
    const t = toEn(q.trim());
    if (!t) return;
    if (results[hi]) return pick(results[hi]);
    const r = await posBarcodeAction(tenantId, registerId, t);
    if (r.status === 'success' && r.data?.item) return pick(r.data.item, r.data.quantity);
    if (r.status === 'error') { onError(r.message); setQ(''); return; }
    onError(`کالایی با «${q}» پیدا نشد`); setQ('');
  };
  return (
    <div className="relative border-b border-[var(--border-secondary)] p-3">
      <div className="flex items-center gap-2 rounded-lg border-2 border-[var(--color-brand-500,#3b82f6)] px-3">
        <Search size={18} className="text-[var(--text-tertiary)]" />
        <input ref={inputRef} autoFocus value={q} onChange={(e) => { setQ(e.target.value); onError(null); }} placeholder="بارکد یا نام کالا… (F2)" aria-label="بارکد یا نام کالا"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.ctrlKey) { e.preventDefault(); void submit(); }
            else if (results.length && e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(results.length - 1, h + 1)); }
            else if (results.length && e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
          }}
          className="h-12 flex-1 bg-transparent text-lg outline-none" />
      </div>
      {results.length > 0 && (
        <ul role="listbox" className="absolute inset-x-3 top-full z-20 mt-1 max-h-80 overflow-auto rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl">
          {results.map((g, i) => (
            <li key={g.variant_id} role="option" aria-selected={i === hi} onMouseDown={(e) => { e.preventDefault(); pick(g); }} onMouseEnter={() => setHi(i)}
              className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm ${i === hi ? 'bg-[var(--interactive-hover)]' : ''}`}>
              <span><b>{g.name}</b> <span className="text-xs text-[var(--text-tertiary)]">{g.code}</span></span>
              <span className="text-xs text-[var(--text-secondary)]">{fa(g.default_price)} — موجودی {fa(g.stock)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl`}>
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/** پرداخت: نقد دریافتی (باقی‌مانده)، کارت، نسیه (فقط برای مشتری انتخاب‌شده) */
function PayDialog({ total, walkIn, onClose, onPay }: {
  total: number; walkIn: boolean; onClose: () => void; onPay: (p: { cash: string; card: string; ref: string; reason: string }) => Promise<string | null>;
}) {
  const [cash, setCash] = useState(String(total));
  // سرور برای تغییر قیمت یا تخفیف بیش از سقف دلیل می‌خواهد
  const [reason, setReason] = useState('');
  const [card, setCard] = useState('');
  const [ref, setRef] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cardN = num(card), cashN = num(cash);
  const cashApplied = Math.min(cashN, Math.max(0, total - cardN));
  const change = cashN - cashApplied;
  const credit = Math.max(0, total - cardN - cashApplied);
  const invalid = cardN > total || (walkIn && credit > 0);
  const pay = async () => {
    if (invalid || busy) return;
    setBusy(true); setErr(null);
    const m = await onPay({ cash: String(cashN), card: String(cardN), ref, reason: reason.trim() });
    setBusy(false);
    if (m) setErr(m);
  };
  return (
    <Modal title="پرداخت" onClose={onClose}>
      <div className="space-y-4" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void pay(); } }}>
        <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-center"><div className="text-xs">قابل پرداخت</div><div className="text-2xl font-black tabular-nums">{fa(total)}</div></div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => { setCash(String(total)); setCard(''); }}>همه نقد</Button>
          <Button variant="outline" onClick={() => { setCard(String(total)); setCash(''); }}>همه کارت</Button>
        </div>
        <label className="block space-y-1 text-sm"><span>نقد دریافتی از مشتری</span><AmountInput value={cash} onChange={setCash} aria-label="نقد دریافتی" /></label>
        <label className="block space-y-1 text-sm"><span>کارت‌خوان</span><AmountInput value={card} onChange={setCard} aria-label="مبلغ کارت" /></label>
        {cardN > 0 && <label className="block space-y-1 text-sm"><span>شماره پیگیری کارت‌خوان (اختیاری)</span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} inputMode="numeric" dir="ltr" className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-transparent px-2" /></label>}
        <div className="space-y-1 rounded-lg border border-[var(--border-secondary)] p-3 text-sm">
          <div className="flex justify-between"><span>باقی‌مانده‌ی پرداختی به مشتری</span><b className="text-lg tabular-nums text-[var(--success)]">{fa(change)}</b></div>
          {credit > 0 && <div className="flex justify-between"><span>نسیه (به حساب مشتری)</span><b className="tabular-nums">{fa(credit)}</b></div>}
        </div>
        {walkIn && credit > 0 && <Alert variant="warning">برای فروش نسیه ابتدا مشتری را انتخاب کنید (F4).</Alert>}
        {cardN > total && <Alert variant="warning">مبلغ کارت از جمع فاکتور بیشتر است.</Alert>}
        {err && <Alert variant="danger">{err}</Alert>}
        {(reason || (err ?? '').includes('دلیل')) && (
            <label className="block space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">دلیل تغییر قیمت / تخفیف</span>
              <input value={reason} onChange={(e) => setReason(e.target.value)} aria-label="دلیل تغییر قیمت یا تخفیف" autoFocus
                className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3" /></label>
          )}
          <Button className="h-12 w-full text-base" onClick={pay} loading={busy} disabled={invalid} iconStart={<CheckCircle2 size={18} />}>ثبت فروش (Enter)</Button>
      </div>
    </Modal>
  );
}

function DoneDialog({ result, onPrint, onNext }: { result: CheckoutResult; onPrint: () => void; onNext: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onNext(); }
      else if (e.key === 'F1') { e.preventDefault(); onPrint(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onNext, onPrint]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="فروش ثبت شد">
      <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-primary)] p-6 text-center shadow-xl">
        <CheckCircle2 size={44} className="mx-auto text-[var(--success)]" />
        <h2 className="mt-2 text-lg font-bold">فروش ثبت شد — فاکتور {fa(result.invoice_number)}</h2>
        {Number(result.change) > 0 && (<div className="mt-3 rounded-lg bg-[var(--success-bg,#ecfdf5)] p-3"><div className="text-xs">باقی‌مانده‌ی مشتری</div>
          <div className="text-3xl font-black tabular-nums text-[var(--success)]">{fa(result.change)}</div></div>)}
        <div className="mt-3 text-xs text-[var(--text-secondary)]">نقد {fa(result.cash)} · کارت {fa(result.card)}{Number(result.credit) > 0 ? ` · نسیه ${fa(result.credit)}` : ''}</div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onPrint} iconStart={<Printer size={15} />}>چاپ فیش (F1)</Button>
          <Button onClick={onNext}>فروش بعدی (Enter)</Button>
        </div>
      </div>
    </div>
  );
}

function HoldsDialog({ tenantId, registerId, onClose, onRecall }: { tenantId: string; registerId: string; onClose: () => void; onRecall: (h: Hold) => void }) {
  const [holds, setHolds] = useState<Hold[] | null>(null);
  const load = useCallback(() => listHoldsAction(tenantId, registerId).then((r) => setHolds(r.status === 'success' ? r.data : [])), [tenantId, registerId]);
  useEffect(() => { void load(); }, [load]);
  return (
    <Modal title="فاکتورهای معلق" onClose={onClose}>
      {holds === null ? <p className="text-sm">…</p> : holds.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">فاکتور معلقی نیست.</p> : (
        <ul className="divide-y divide-[var(--border-secondary)]">
          {holds.map((h) => {
            const n = ((h.payload as { cart?: unknown[] })?.cart ?? []).length;
            return (
              <li key={h.id} className="flex items-center gap-2 py-2 text-sm">
                <div className="flex-1"><b>{h.label || 'سبد'}</b> <span className="text-xs text-[var(--text-tertiary)]">{fa(n)} قلم — {new Date(h.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span></div>
                <Button size="sm" onClick={() => onRecall(h)}>فراخوانی</Button>
                <button type="button" aria-label="حذف" onClick={() => deleteHoldAction(tenantId, h.id).then(load)} className="rounded p-1 hover:bg-[var(--interactive-hover)]"><Trash2 size={14} /></button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

function CustomerDialog({ tenantId, onClose, onPick }: { tenantId: string; onClose: () => void; onPick: (c: Customer) => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Party[]>([]);
  const [hi, setHi] = useState(0);
  useEffect(() => {
    const h = window.setTimeout(() => listPartiesAction(tenantId, { type: 'buyer_seller', q: toEn(q.trim()), perPage: 15 }).then((r) => { if (r.status === 'success') { setList(r.data.items); setHi(0); } }), 200);
    return () => window.clearTimeout(h);
  }, [q, tenantId]);
  return (
    <Modal title="انتخاب مشتری" onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام، کد یا موبایل…" aria-label="جست‌وجوی مشتری"
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(list.length - 1, h + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
          else if (e.key === 'Enter' && list[hi]) { e.preventDefault(); onPick({ id: list[hi].id, name: list[hi].name, code: list[hi].code }); }
        }}
        className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-transparent px-3" />
      <ul className="mt-2 max-h-72 overflow-auto">
        <li><button type="button" onClick={() => onPick(null)} className="w-full rounded px-3 py-2 text-start text-sm hover:bg-[var(--interactive-hover)]">مشتری متفرقه (بدون نام)</button></li>
        {list.map((p, i) => (
          <li key={p.id}><button type="button" onClick={() => onPick({ id: p.id, name: p.name, code: p.code })}
            className={`flex w-full justify-between rounded px-3 py-2 text-start text-sm ${i === hi ? 'bg-[var(--interactive-hover)]' : ''}`}>
            <span>{p.name} <span className="text-xs text-[var(--text-tertiary)]">{p.code}</span></span><span className="text-xs" dir="ltr">{p.mobile || p.phone || ''}</span>
          </button></li>
        ))}
      </ul>
    </Modal>
  );
}

/** برگشت از فروش در صندوق: شماره‌ی فاکتور ← ردیف‌های قابل برگشت ← مقدار برگشتی ← استرداد نقدی (پیش‌فرض) یا بستانکار مشتری */
function ReturnDialog({ tenantId, shiftId, onClose }: { tenantId: string; shiftId: string; onClose: () => void }) {
  const [number, setNumber] = useState('');
  const [inv, setInv] = useState<Returnable | null>(null);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [refund, setRefund] = useState(true);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReturnResult | null>(null);
  const [reqId] = useState(() => crypto.randomUUID());
  const find = async () => {
    const n = toEn(number.trim());
    if (!n) return;
    setError(null); setBusy(true);
    const r = await returnableAction(tenantId, n);
    setBusy(false);
    if (r.status === 'error') { setInv(null); return setError(r.message); }
    setInv(r.data); setQty({});
  };
  const lines = inv ? inv.lines.filter((l) => num(qty[l.original_line_id] ?? '') > 0).map((l) => ({ original_line_id: l.original_line_id, quantity: String(num(qty[l.original_line_id])) })) : [];
  const estimate = inv ? inv.lines.reduce((s, l) => s + num(qty[l.original_line_id] ?? '') * Number(l.original_unit_price), 0) : 0;
  const submit = async () => {
    if (!inv || lines.length === 0) return;
    setError(null); setBusy(true);
    const r = await posReturnAction(tenantId, { shift_id: shiftId, client_request_id: reqId, invoice_id: inv.invoice_id, lines, refund_cash: refund, note: reason.trim() });
    setBusy(false);
    if (r.status === 'error') return setError(r.message);
    setResult(r.data);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label="برگشت از فروش">
      <div className="w-full max-w-2xl rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="text-sm font-semibold">برگشت از فروش</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-4 p-5 text-sm">
          {error && <Alert variant="danger">{error}</Alert>}
          {result ? (
            <div className="space-y-3 text-center">
              <CheckCircle2 size={36} className="mx-auto text-[var(--success)]" />
              <p className="font-semibold">برگشت شماره‌ی {fa(result.return_number)} ثبت شد</p>
              <p>مبلغ برگشت: {fa(Number(result.total))} ریال — {Number(result.refund_cash) > 0 ? `${fa(Number(result.refund_cash))} ریال از صندوق به مشتری پس داده شد` : 'به حساب مشتری بستانکار شد'}</p>
              <Button onClick={onClose} autoFocus>بستن</Button>
            </div>
          ) : (
            <>
              <div className="flex items-end gap-2">
                <label className="flex-1 space-y-1"><span className="text-xs text-[var(--text-secondary)]">شماره‌ی فاکتور فروش</span>
                  <input autoFocus value={number} onChange={(e) => setNumber(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void find(); } }}
                    inputMode="numeric" aria-label="شماره‌ی فاکتور فروش" className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3" /></label>
                <Button onClick={find} loading={busy && !inv} iconStart={<Search size={14} />}>یافتن</Button>
              </div>
              {inv && (
                <>
                  <p className="text-xs text-[var(--text-secondary)]">فاکتور {fa(inv.invoice_number)} — {inv.party_name} — {fa(Number(inv.final_amount))} ریال</p>
                  <table className="w-full text-sm">
                    <thead><tr className="text-[var(--text-secondary)]"><th className="p-1 text-start">کالا</th><th className="p-1">فروخته</th><th className="p-1">قابل برگشت</th><th className="p-1">مقدار برگشتی</th></tr></thead>
                    <tbody>{inv.lines.map((l) => {
                      const max = Number(l.remaining_returnable);
                      const over = num(qty[l.original_line_id] ?? '') > max;
                      return (
                        <tr key={l.original_line_id} className="border-t border-[var(--border-secondary)]">
                          <td className="p-1">{l.item_name} <span className="text-xs text-[var(--text-tertiary)]">{l.unit_name}</span></td>
                          <td className="p-1 text-center">{fa(Number(l.original_quantity))}</td>
                          <td className="p-1 text-center">{fa(max)}</td>
                          <td className="p-1"><input value={qty[l.original_line_id] ?? ''} disabled={max <= 0} inputMode="decimal" aria-label={`مقدار برگشتی ${l.item_name}`}
                            onChange={(e) => setQty((p) => ({ ...p, [l.original_line_id]: toEn(e.target.value) }))}
                            className={`h-8 w-20 rounded border px-2 text-center ${over ? 'border-[var(--danger)]' : 'border-[var(--border-primary)]'} bg-[var(--bg-primary)]`} /></td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                  <label className="block space-y-1"><span className="text-xs text-[var(--text-secondary)]">دلیل برگشت (الزامی)</span>
                    <input value={reason} onChange={(e) => setReason(e.target.value)} aria-label="دلیل برگشت" placeholder="مثلاً: معیوب، تعویض سایز"
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3" /></label>
                  <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={refund} onChange={(e) => setRefund(e.target.checked)} />
                    استرداد نقدی از صندوق (وگرنه به حساب مشتری بستانکار می‌شود)</label>
                  <div className="flex items-center justify-between border-t border-[var(--border-secondary)] pt-3">
                    <span className="text-xs text-[var(--text-secondary)]">برآورد مبلغ (پیش از مالیات و تخفیف): {fa(estimate)} ریال</span>
                    <Button onClick={submit} loading={busy} disabled={lines.length === 0 || reason.trim().length < 3 || inv.lines.some((l) => num(qty[l.original_line_id] ?? '') > Number(l.remaining_returnable))}
                      iconStart={<Undo2 size={14} />}>ثبت برگشت</Button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
