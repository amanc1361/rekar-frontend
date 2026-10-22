'use client';

import { useStorePath, useRetailWorkspace } from '@/features/store/workspace';

import { useRouter } from 'next/navigation';
import { CustomFieldsInputs, useCustomFields } from '@/features/customfields/components';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Paperclip, Save, X } from 'lucide-react';
import { Alert, Button, FormField, Input, SearchableSelect, type SearchableOption } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { listInvoicesAction } from '@/features/store/invoices/actions';
import { fmt, preview } from '@/features/store/invoices/calc';
import { ChargesEditor } from '@/features/store/invoices/ChargesEditor';
import type { ChargeInput, LineInput } from '@/features/store/invoices/types';
import { formatDate } from '@/lib/utils/format';
import type { FiscalYearAccounting } from '@/types/api';
import { createReturnAction, deleteReturnAttachmentAction, returnableAction, updateReturnAction, uploadReturnAttachmentAction } from './actions';
import type { Return, ReturnInput, ReturnKind, Returnable } from './types';
import { RETURN_KIND } from './types';

const MAX_FILE = 200 * 1024;
const num = (v: string) => Number((v || '0').replace(/,/g, ''));
type Row = { original_line_id: string; quantity: string; unit_price: string; discount_mode: 'percent' | 'amount'; discount_percent: string; discount_amount: string; description: string };

/**
 * فرم برگشت از خرید/فروش: انتخاب فاکتور اصلی (جست‌وجوی سمت سرور)، سپس فقط ردیف‌های کالا با
 * مقدار باقی‌مانده‌ی قابل برگشت؛ انبار از ردیف اصلی (فقط‌خواندنی)، فی و تخفیف قابل تغییر،
 * اضافات/کسورات از صفر. Ctrl+S یا F3 ← ذخیره، Esc ← انصراف. سرور همه‌ی مبالغ را دوباره حساب می‌کند.
 */
export function ReturnForm({ kind, tenantId, fiscalYear, nextNumber, existing, initialInvoiceId, taxEnabled = true }: {
  kind: ReturnKind; tenantId: string; fiscalYear: FiscalYearAccounting | null; nextNumber: number; existing?: Return; initialInvoiceId?: string;
  /** گزینه‌ی «ارسال به سامانه مودیان» فقط با ماژول سامانه مالیاتی */
  taxEnabled?: boolean;
}) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const router = useRouter();
  const K = RETURN_KIND[kind];
  const today = new Date().toISOString().slice(0, 10);
  const inFY = (d: string) => !!fiscalYear && d >= fiscalYear.start_date && d <= fiscalYear.end_date;
  const [requestId] = useState(() => crypto.randomUUID());
  const [date, setDate] = useState(existing?.return_date.slice(0, 10) ?? (inFY(today) ? today : fiscalYear?.start_date ?? today));
  const [invoiceId, setInvoiceId] = useState<string | null>(existing?.original_invoice_id ?? initialInvoiceId ?? null);
  const [invoiceLabel, setInvoiceLabel] = useState(existing ? `${existing.original_invoice_number} — ${existing.party_name}` : '');
  const [invoiceOptions, setInvoiceOptions] = useState<SearchableOption[]>([]);
  const [orig, setOrig] = useState<Returnable | null>(null);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [vat, setVat] = useState(existing?.vat_enabled ?? false);
  const [sendToTax, setSendToTax] = useState(existing?.send_to_taxpayer_system ?? false);
  const [description, setDescription] = useState(existing?.description ?? '');
  const cf = useCustomFields(tenantId, kind === 'sale' ? 'sale_return' : 'purchase_return', existing?.id);
  const [charges, setCharges] = useState<ChargeInput[]>(() => (existing?.charges ?? []).map((c) => ({ ...c })));
  const [file, setFile] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const seq = useRef(0);
  const base = storePath(`returns/${K.segment}`);

  // فاکتور اصلی: جست‌وجوی سمت سرور (شماره، نام یا کد طرف حساب) با تأخیر کوتاه و بدون پاسخ کهنه
  const searchInvoices = useCallback((q: string) => {
    const n = ++seq.current;
    setTimeout(() => {
      if (n !== seq.current) return;
      listInvoicesAction(kind, tenantId, { page: 1, pageSize: 20, sort: 'invoice_number', dir: 'desc', filters: {}, extra: { q } }).then((r) => {
        if ('error' in r || n !== seq.current) return;
        setInvoiceOptions(r.items.map((i) => ({ id: i.id, name: `${i.invoice_number} — ${i.party_name}`, hint: formatDate(i.invoice_date) })));
      });
    }, 250);
  }, [kind, tenantId]);
  useEffect(() => { if (!existing) searchInvoices(''); }, [existing, searchInvoices]);

  // پس از انتخاب: ردیف‌های قابل برگشت (در ویرایش، مقدار خودِ این برگشت از «برگشت‌شده» کنار گذاشته می‌شود)
  useEffect(() => {
    if (!invoiceId) { setOrig(null); return; }
    returnableAction(kind, tenantId, invoiceId, existing?.id).then((r) => {
      if (r.status === 'error') return setError(r.message);
      setOrig(r.data);
      if (!existing) { setVat(r.data.vat_enabled); setSendToTax(kind === 'sale' && r.data.send_to_taxpayer_system); }
      const own = new Map((existing?.lines ?? []).map((l) => [l.original_line_id, l]));
      setRows(Object.fromEntries(r.data.lines.map((l) => {
        const e = own.get(l.original_line_id);
        return [l.original_line_id, e
          ? { original_line_id: l.original_line_id, quantity: e.quantity, unit_price: e.unit_price, discount_mode: 'amount', discount_percent: e.discount_percent, discount_amount: e.discount_amount, description: e.description }
          : { original_line_id: l.original_line_id, quantity: '', unit_price: l.original_unit_price, discount_mode: 'percent', discount_percent: Number(l.original_discount_percent) ? l.original_discount_percent : '', discount_amount: '', description: '' }];
      })));
    });
  }, [kind, tenantId, invoiceId, existing]);

  const setRow = (id: string, patch: Partial<Row>) => setRows((rs) => ({ ...rs, [id]: { ...rs[id], ...patch } }));
  const picked = (orig?.lines ?? []).filter((l) => num(rows[l.original_line_id]?.quantity ?? '') > 0);
  const calcLines = picked.map((l) => {
    const r = rows[l.original_line_id];
    return { line_type: 'goods', variant_id: l.variant_id, warehouse_id: null, unit_id: null, service_id: null, quantity: r.quantity, unit_price: r.unit_price,
      discount_mode: r.discount_mode, discount_percent: r.discount_percent, discount_amount: r.discount_amount, description: r.description, vat_rate: l.vat_rate } as LineInput & { vat_rate: string };
  });
  const pv = useMemo(() => preview(calcLines, charges, vat), [calcLines, charges, vat]); // eslint-disable-line react-hooks/exhaustive-deps
  const lineIndex = new Map(picked.map((l, i) => [l.original_line_id, i]));

  const clientError = (): string | null => {
    if (!fiscalYear || fiscalYear.status !== 'open') return retail ? 'فروشگاه برای ثبت در این تاریخ آماده نیست؛ از مدیر بخواهید سال کاری باز را فعال کند.' : 'دوره مالی فعالِ باز انتخاب نشده است؛ از سوییچر بالای صفحه انتخاب کنید.';
    if (!inFY(date)) return `تاریخ برگشت در محدوده‌ی دوره مالی فعال (${fiscalYear.name}) نیست.`;
    if (!invoiceId || !orig) return `${K.invoice} اصلی را انتخاب کنید`;
    if (!orig.has_returnable_goods) return 'این فاکتور فاقد کالای قابل برگشت است.';
    if (!picked.length) return 'برای دست‌کم یک ردیف مقدار برگشت وارد کنید';
    for (const l of picked) if (num(rows[l.original_line_id].quantity) > num(l.remaining_returnable)) return `«${l.item_name}»: مقدار برگشت بیش از باقی‌مانده (${num(l.remaining_returnable).toLocaleString('fa-IR')}) است`;
    if (file && file.size > MAX_FILE) return 'حجم پیوست بیش از ۲۰۰ کیلوبایت است';
    if (pv.final < 0n) return 'جمع کسورات از مبلغ برگشت بیشتر است';
    return null;
  };

  const save = () => start(async () => {
    const ce = clientError();
    if (ce) return setError(ce);
    setError(null);
    const body: ReturnInput = {
      client_request_id: existing ? undefined : requestId, fiscal_year_id: fiscalYear!.id, return_date: date, original_invoice_id: invoiceId!,
      vat_enabled: vat, send_to_taxpayer_system: kind === 'sale' && taxEnabled && sendToTax, description,
      lines: picked.map((l) => { const r = rows[l.original_line_id]; return { ...r, unit_price: r.unit_price || '0', discount_percent: r.discount_percent || '0', discount_amount: r.discount_amount || '0' }; }),
      charges: charges.map((c) => ({ ...c, percent: c.percent || '0', amount: c.amount || '0' })),
    };
    const r = existing ? await updateReturnAction(kind, tenantId, existing.id, body) : await createReturnAction(kind, tenantId, body);
    if (r.status === 'error') return setError(r.message);
    if (file) {
      const fd = new FormData();
      fd.set('file', file);
      const u = await uploadReturnAttachmentAction(kind, tenantId, r.data.id, fd);
      if (u.status === 'error') setError(`برگشت ثبت شد ولی پیوست بارگذاری نشد: ${u.message}`);
    } else if (removeAttachment && existing?.attachment_name) {
      await deleteReturnAttachmentAction(kind, tenantId, r.data.id);
    }
    const cv = await cf.save(r.data.id);
    if (cv.status === 'error') return setError(`برگشت ثبت شد ولی فیلدهای اختصاصی ذخیره نشد: ${cv.message}`);
    router.push(`${base}/${r.data.id}`);
    router.refresh();
  });

  const cell = 'border-t border-[var(--border-primary)] px-2 py-1.5';
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {error && <Alert variant="danger">{error}</Alert>}
      <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-4">
        <FormField label="شماره" htmlFor="rt_no">
          <Input id="rt_no" disabled value={existing ? existing.return_number.toLocaleString('fa-IR') : `خودکار (${nextNumber.toLocaleString('fa-IR')})`} />
        </FormField>
        <FormField label="تاریخ" htmlFor="rt_date" required>
          <JalaliDateInput id="rt_date" value={date} onChange={setDate} min={fiscalYear?.start_date} max={fiscalYear?.end_date} required error={!inFY(date)} />
        </FormField>
        <div className="md:col-span-2">
          <FormField label={`${K.invoice} اصلی`} htmlFor="rt_inv" required>
            {existing
              ? <Input id="rt_inv" disabled value={invoiceLabel} />
              : <SearchableSelect id="rt_inv" aria-label="فاکتور اصلی" placeholder="شماره فاکتور، نام یا کد طرف حساب" options={invoiceOptions} value={invoiceId}
                  selectedLabel={invoiceLabel} onSearch={searchInvoices} onChange={(id, o) => { setInvoiceId(id); setInvoiceLabel(o?.name ?? ''); }} />}
          </FormField>
        </div>
      </section>

      {orig && (
        <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-xl bg-[var(--bg-secondary)] px-4 py-2 text-sm">
          <span>شماره فاکتور: <b className="tabular-nums">{orig.invoice_number.toLocaleString('fa-IR')}</b></span>
          <span>تاریخ: <b>{formatDate(orig.invoice_date)}</b></span>
          <span>طرف حساب: <b>{orig.party_name}</b> ({orig.party_code})</span>
          <span>مبلغ فاکتور: <b className="tabular-nums">{num(orig.final_amount).toLocaleString('fa-IR')}</b></span>
        </div>
      )}
      {orig && !orig.has_returnable_goods && <Alert variant="warning">این فاکتور فاقد کالای قابل برگشت است.</Alert>}

      {orig?.has_returnable_goods && (
        <section className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              <tr>{['کالا', 'انبار', 'مقدار اصلی', 'برگشت قبلی', 'باقی‌مانده', 'مقدار برگشت', 'فی برگشت', 'تخفیف ٪', 'تخفیف (مبلغ)', 'خالص', 'شرح'].map((h) => (
                <th key={h} className="px-2 py-2 text-start font-medium">{h}</th>))}</tr>
            </thead>
            <tbody>
              {orig.lines.map((l) => {
                const r = rows[l.original_line_id];
                if (!r) return null;
                const i = lineIndex.get(l.original_line_id);
                const over = num(r.quantity) > num(l.remaining_returnable);
                return (
                  <tr key={l.original_line_id} className="align-top">
                    <td className={cell}>{l.item_name}<div className="text-[11px] text-[var(--text-tertiary)]" dir="ltr">{l.item_code}</div></td>
                    <td className={`${cell} text-[var(--text-secondary)]`}>{l.warehouse_name}</td>
                    <td className={`${cell} tabular-nums`}>{num(l.original_quantity).toLocaleString('fa-IR')} {l.unit_name}</td>
                    <td className={`${cell} tabular-nums`}>{num(l.previously_returned).toLocaleString('fa-IR')}</td>
                    <td className={`${cell} tabular-nums font-medium`}>{num(l.remaining_returnable).toLocaleString('fa-IR')}</td>
                    <td className={`${cell} w-24`}>
                      <Input inputMode="decimal" dir="ltr" className={`h-9 ${over ? 'border-[var(--danger)]' : ''}`} aria-label="مقدار برگشت" value={r.quantity}
                        disabled={num(l.remaining_returnable) <= 0} onChange={(e) => setRow(l.original_line_id, { quantity: e.target.value })} />
                    </td>
                    <td className={`${cell} w-32`}><MoneyInput className="h-9" value={r.unit_price} onChange={(v) => setRow(l.original_line_id, { unit_price: v })} /></td>
                    <td className={`${cell} w-20`}>
                      <Input inputMode="decimal" dir="ltr" className="h-9" aria-label="درصد تخفیف"
                        value={r.discount_mode === 'percent' ? r.discount_percent : i !== undefined && pv.lines[i]?.discountPercent !== '0' ? pv.lines[i]?.discountPercent : ''}
                        onChange={(e) => setRow(l.original_line_id, { discount_mode: 'percent', discount_percent: e.target.value })} />
                    </td>
                    <td className={`${cell} w-32`}>
                      <MoneyInput className="h-9" value={r.discount_mode === 'amount' ? r.discount_amount : i !== undefined ? (pv.lines[i]?.discountAmount ?? 0n).toString() : ''}
                        onChange={(v) => setRow(l.original_line_id, { discount_mode: 'amount', discount_amount: v })} />
                    </td>
                    <td className={`${cell} tabular-nums font-medium`}>{i !== undefined ? fmt(pv.lines[i]?.net ?? 0n) : '—'}</td>
                    <td className={`${cell} w-40`}><Input className="h-9" value={r.description} maxLength={300} aria-label="شرح ردیف" onChange={(e) => setRow(l.original_line_id, { description: e.target.value })} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <ChargesEditor kind="addition" title="اضافات" charges={charges} amounts={pv.charges} onChange={setCharges} />
          <ChargesEditor kind="deduction" title="سایر کسورات" charges={charges} amounts={pv.charges} onChange={setCharges} />
          <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-2">
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> محاسبه مالیات بر ارزش افزوده</label>
              {kind === 'sale' && taxEnabled && (
                <label className="flex items-center gap-2 text-sm" title="فقط ورود به صف سامانه‌ی مودیان برای ارسال گروهی؛ ارسال فوری انجام نمی‌شود">
                  <input type="checkbox" checked={sendToTax} onChange={(e) => setSendToTax(e.target.checked)} /> ارسال به سامانه مودیان
                </label>
              )}
              <FormField label="پیوست" htmlFor="rt_file">
                <div className="flex items-center gap-2 text-sm">
                  <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-primary)] px-3 hover:bg-[var(--bg-secondary)]">
                    <Paperclip size={14} /> {file ? file.name : existing?.attachment_name && !removeAttachment ? existing.attachment_name : 'انتخاب فایل'}
                    <input id="rt_file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.docx,.doc"
                      onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && f.size > MAX_FILE) { setError('حجم پیوست بیش از ۲۰۰ کیلوبایت است'); return; } setFile(f); setRemoveAttachment(false); }} />
                  </label>
                  {(file || (existing?.attachment_name && !removeAttachment)) && (
                    <button type="button" aria-label="برداشتن پیوست" onClick={() => { setFile(null); setRemoveAttachment(true); }} className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={14} /></button>
                  )}
                </div>
              </FormField>
            </div>
            <CustomFieldsInputs defs={cf.defs} vals={cf.vals} setVal={cf.setVal} />
            <FormField label="توضیحات" htmlFor="rt_desc">
              <textarea id="rt_desc" className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 text-sm" value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </section>
        </div>
        <aside className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-4 text-sm">
          {[['جمع ناخالص اقلام برگشتی', pv.gross], ['جمع تخفیف ردیف‌ها', pv.discount], ['جمع خالص اقلام برگشتی', pv.linesNet],
            ['جمع اضافات', pv.additions], ['جمع کسورات', pv.deductions], ['مالیات بر ارزش افزوده', pv.vat]].map(([t, v]) => (
            <div key={t as string} className="flex justify-between"><span className="text-[var(--text-secondary)]">{t as string}</span><span className="tabular-nums">{fmt(v as bigint)}</span></div>
          ))}
          <div className="flex justify-between border-t border-[var(--border-primary)] pt-3 text-base font-bold"><span>مبلغ نهایی برگشت</span><span className="tabular-nums">{fmt(pv.final)}</span></div>
          <div className="flex gap-2 pt-2">
            <Button type="submit" variant="primary" className="flex-1" iconStart={<Save size={15} />} loading={pending} title="Ctrl+S یا F3">ذخیره</Button>
            <Button type="button" variant="ghost" onClick={() => router.push(existing ? `${base}/${existing.id}` : storePath(`invoices?tab=${K.segment}`))}>انصراف</Button>
          </div>
        </aside>
      </div>
    </form>
  );
}
