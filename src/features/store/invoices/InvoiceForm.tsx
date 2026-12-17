'use client';

import { useStorePath, useRetailWorkspace } from '@/features/store/workspace';

import { useRouter } from 'next/navigation';
import { CustomFieldsInputs, useCustomFields } from '@/features/customfields/components';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, Fragment } from 'react';
import { AlertTriangle, Paperclip, Plus, Save, ScanBarcode, Trash2, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input, SearchableSelect, type SearchableOption } from '@/components/ui';
import { useGridKeyboardNav } from '@/components/keyboard/useGridKeyboardNav';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { EmployeeShareRow } from './EmployeeShareRow';
import { SurfaceDimensions, surfaceQuantity, normalizeSurfaceNumber } from './SurfaceDimensions';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { listPartiesAction } from '@/features/store/parties/actions';
import { listServicesAction } from '@/features/store/services/actions';
import type { FiscalYearAccounting } from '@/types/api';
import {
  createInvoiceAction, deleteInvoiceAttachmentAction, invoiceBarcodeAction, invoicePartyInfoAction, invoiceStockLevelsAction,
  searchInvoiceGoodsAction, updateInvoiceAction, uploadInvoiceAttachmentAction,
} from './actions';
import { fmt, preview } from './calc';
import { getErrorMessage } from '@/lib/api';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { QuickServiceCreate } from './QuickServiceCreate';
import { usePermission } from '@/features/rbac/hooks/PermissionsContext';
import { PurchaseImport, type PurchaseImportDraft } from './PurchaseImport';
import { PurchaseTaxSuggestion } from './PurchaseTaxSuggestion';
import { itemCodesAction } from '@/features/tax/moadian/actions';
import { ChargesEditor } from './ChargesEditor';
import type { ChargeInput, GoodsItem, Invoice, InvoiceInput, InvoiceKind, LineInput, LineType, PartyInfo, Settlement } from './types';
import { KIND } from './types';
import type { SpecificationDefinition } from '@/features/inventory/catalog/types';

const showPurchaseDocumentImport = false;

type Warehouse = { id: string; name: string; is_default?: boolean };
type FormLine = LineInput & {
  key: string; item_label: string; item_code: string; unit_name: string; performer_label?: string;
  units: { id: string; name: string; factor: string; group?: string }[]; vat_rate: string;
};

/** ردیف کالای فاکتور فروش با واحد از گروه سطحی (تشخیص با گروه واحد، نه نام) */
const isSurface = (l: FormLine) => l.line_type === 'goods' && l.units.find((u) => u.id === l.unit_id)?.group === 'area';


const cellCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
let seq = 0;
const key = () => `l${++seq}`;
const num = (v: string) => Number(normalizeSurfaceNumber((v || '0').replace(/,/g, '')));
const expirationSpecification = (line: FormLine) => line.receipt_specification_definitions?.find((definition) =>
  definition.id === 'builtin-expiration-date' ||
  (definition.label.trim() === 'تاریخ مصرف' && definition.kind === 'date' && definition.scope === 'receipt'));
const otherReceiptSpecifications = (line: FormLine) =>
  line.receipt_specification_definitions?.filter((definition) => definition !== expirationSpecification(line)) ?? [];

function ReceiptSpecificationInput({ definition, value, onChange }: {
  definition: SpecificationDefinition; value: string; onChange: (value: string) => void;
}) {
  if (definition.kind === 'date') {
    return <JalaliDateInput aria-label={definition.label} value={value} onChange={onChange} required={definition.required} />;
  }
  if (definition.kind === 'select') {
    return <select className={cellCls} aria-label={definition.label} value={value} onChange={(e) => onChange(e.target.value)} required={definition.required}>
      <option value="">— انتخاب —</option>{definition.options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>;
  }
  if (definition.kind === 'boolean') {
    return <select className={cellCls} aria-label={definition.label} value={value} onChange={(e) => onChange(e.target.value)} required={definition.required}>
      <option value="">— انتخاب —</option><option value="true">بله</option><option value="false">خیر</option>
    </select>;
  }
  return <Input aria-label={definition.label} type={definition.kind === 'number' ? 'number' : 'text'} value={value}
    onChange={(e) => onChange(e.target.value)} required={definition.required} />;
}

function emptyLine(type: LineType, warehouseId: string | null): FormLine {
  return {
    key: key(), line_type: type, variant_id: null, warehouse_id: type === 'goods' ? warehouseId : null, unit_id: null, service_id: null,
    length: null, width: null, piece_count: '', quantity: '', unit_price: '', discount_mode: 'amount', discount_percent: '', discount_amount: '', description: '',
    item_label: '', item_code: '', unit_name: '', units: [], vat_rate: '0',
    performed_by_party_id: null, employee_share_type: '', employee_share_percent: '', employee_share_amount: '', performer_label: '',
    receipt_specification_definitions: [], receipt_specification_values: {},
  };
}

function fromInvoice(inv: Invoice, saleInvoice: boolean, defaultVatRate: string): FormLine[] {
  return (inv.lines ?? []).map((l) => ({
    key: key(), line_type: l.line_type, variant_id: l.variant_id, warehouse_id: l.warehouse_id, unit_id: l.unit_id, service_id: l.service_id,
    quantity: l.quantity, unit_price: l.unit_price, discount_mode: 'amount', discount_percent: l.discount_percent, discount_amount: l.discount_amount,
    description: l.description, item_label: l.item_name, item_code: l.item_code, unit_name: l.unit_name,
    units: l.unit_id ? [{ id: l.unit_id, name: l.unit_name, factor: '1', group: l.unit_group }] : [],
    vat_rate: saleInvoice ? (l.line_type === 'goods' ? l.current_vat_rate ?? l.vat_rate : defaultVatRate) : l.vat_rate,
    length: l.length ?? null, width: l.width ?? null, piece_count: l.piece_count ?? '1',
    performed_by_party_id: l.employee_share?.performed_by_party_id ?? null, employee_share_type: l.employee_share?.employee_share_type ?? '',
    employee_share_percent: l.employee_share?.employee_share_percent ?? '', employee_share_amount: l.employee_share?.employee_share_type === 'fixed_amount' ? l.employee_share.employee_share_amount : '',
    performer_label: l.employee_share ? `${l.employee_share.performed_by_code} — ${l.employee_share.performed_by_name}` : '',
    receipt_specification_definitions: l.receipt_specification_definitions ?? [],
    receipt_specification_values: l.receipt_specification_values ?? {},
  }));
}

function lineFromGoods(g: GoodsItem, warehouseId: string | null): FormLine {
  return {
    ...emptyLine('goods', warehouseId), variant_id: g.variant_id, item_label: g.name, item_code: g.code, units: g.units,
    unit_id: g.base_unit_id, unit_name: g.units.find((u) => u.id === g.base_unit_id)?.name ?? '', vat_rate: g.vat_rate,
    unit_price: Number(g.default_price) > 0 ? g.default_price : '',
    receipt_specification_definitions: g.receipt_specification_definitions ?? [], receipt_specification_values: {},
  };
}

/**
 * فرم فاکتور (خرید و فروش). کیبوردمحور: Enter ← خانه‌ی بعد (در جدول ردیف‌ها ردیف تازه هم
 * می‌سازد)، Ctrl+Enter یا F3 ← ذخیره، Esc ← انصراف، Ctrl+Delete ← حذف ردیف.
 * فروش: اسکن بارکد (Enter اسکنر فرم را ثبت نمی‌کند)، انبار پیش‌فرض ردیف‌های جدید، هشدار موجودی.
 * محاسبات فقط پیش‌نمایش است؛ سرور همه‌ی مبالغ را دوباره حساب می‌کند.
 */
export function InvoiceForm({ kind, tenantId, fiscalYear, warehouses, defaultVatRate, nextNumber, sendToTaxpayerDefault, taxEnabled = true, existing, copyFrom, sourceProformaId, canSettle = false }: {
  kind: InvoiceKind; tenantId: string; fiscalYear: FiscalYearAccounting | null; warehouses: Warehouse[]; defaultVatRate: string; nextNumber: number;
  sendToTaxpayerDefault?: boolean; taxEnabled?: boolean; existing?: Invoice; copyFrom?: Invoice;
  /** تبدیل پیش‌فاکتور: فاکتور فروش تازه با پیوند به پیش‌فاکتور مبدأ (ثبت با روند عادی فروش) */
  sourceProformaId?: string;
  /** «ثبت و تسویه»: پس از ثبت، رفتن به قبض دریافت (فروش) یا پرداخت (خرید) خزانه با طرف حساب و مبلغ آماده؛ قبض به فاکتور وابسته نمی‌شود */
  canSettle?: boolean;
}) {
  const storePath = useStorePath(tenantId);
  const retail = useRetailWorkspace();
  const [advanced, setAdvanced] = useState(!retail || !!existing || !!copyFrom);
  const router = useRouter();
  // فروش‌گونه: انبار پیش‌فرض، بارکد، هشدار موجودی (فروش و پیش‌فاکتور)؛ پیش‌فاکتور بی‌اثر و بدون دوره‌ی مالی
  const sale = kind !== 'purchase';
  const MAX_FILE = sale ? 400 * 1024 : 10 * 1024 * 1024;
  const sizeLabel = sale ? '۴۰۰ کیلوبایت' : '۱۰ مگابایت';
  const canMap = usePermission('moadian:config:update');
  const [reviewing,setReviewing] = useState(false);
  const [imported,setImported] = useState<PurchaseImportDraft|null>(null);
  const [sourceRows,setSourceRows] = useState<Record<string,PurchaseImportDraft['rows'][number]>>({});
  const [confirmed,setConfirmed] = useState<Record<string,string>>({});
  const [itemCodes,setItemCodes] = useState<Record<string,string>|null>(null);
  const mappingKey=(l:FormLine)=>[l.key,l.variant_id||l.service_id,l.unit_id||l.unit_name].join('/');
  const clearConfirmation=(k:string)=>setConfirmed(old=>Object.fromEntries(Object.entries(old).filter(([id])=>!id.startsWith(k+'/'))));
  // فقط فاکتور فروش (نه پیش‌فاکتور): کارکن انجام‌دهنده‌ی خدمت و ابعاد واحد سطحی
  const saleInvoice = kind === 'sale';
  const surface = (l: FormLine) => saleInvoice && isSurface(l);
  const proforma = kind === 'proforma';
  // پیش‌فاکتور انبار و کنترل موجودی ندارد
  const warehoused = !proforma;
  const col = (n: number) => n < 2 ? n : n - 1; // انبار پس از همه ورودی‌های ردیف قرار می‌گیرد
  const source = existing ?? copyFrom;
  const fallbackWh = warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const inFY = (d: string) => !!fiscalYear && d >= fiscalYear.start_date && d <= fiscalYear.end_date;
  const [requestId] = useState(() => crypto.randomUUID()); // ارسال تکراری ← همان فاکتور
  const [date, setDate] = useState(existing?.invoice_date.slice(0, 10) ?? (proforma || inFY(today) ? today : fiscalYear?.start_date ?? today));
  const [dueDate] = useState(existing?.due_date?.slice(0, 10) ?? '');
  const [validUntil, setValidUntil] = useState(existing?.valid_until?.slice(0, 10) ?? '');
  const [supplierNo, setSupplierNo] = useState(existing?.supplier_invoice_number ?? '');
  const [defaultWh, setDefaultWh] = useState<string | null>(!warehoused ? null : sale ? (source?.default_warehouse_id ?? fallbackWh) : fallbackWh);
  const [sendToTax, setSendToTax] = useState(existing ? !!existing.send_to_taxpayer_system : !!sendToTaxpayerDefault);
  const [partyId, setPartyId] = useState<string | null>(source?.party_id ?? null);
  const [partyLabel, setPartyLabel] = useState(source?.party_name ?? '');
  const [partyOptions, setPartyOptions] = useState<SearchableOption[]>([]);
  const [party, setParty] = useState<PartyInfo | null>(null);
  const [settlement, setSettlement] = useState<Settlement>(source?.settlement_type ?? 'cash');
  const [optionalVat, setVat] = useState(source?.vat_enabled ?? false);
  const vat = saleInvoice || optionalVat;
  const [description, setDescription] = useState(source?.description ?? '');
  // فیلدهای اختصاصی (در ویرایش و کپی: مقدارهای سند مبدأ)
  const cf = useCustomFields(tenantId, kind, source?.id);
  const [lines, setLines] = useState<FormLine[]>(() => (source?.lines?.length
    ? fromInvoice(source, saleInvoice, defaultVatRate).map((l) => (warehoused && l.line_type === 'goods' && !l.warehouse_id ? { ...l, warehouse_id: defaultWh } : !warehoused ? { ...l, warehouse_id: null } : l))
    : [emptyLine('goods', defaultWh)]));
  const [charges, setCharges] = useState<ChargeInput[]>(() => (source?.charges ?? []).map((c) => ({ ...c })));
  const [file, setFile] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [goodsOptions, setGoodsOptions] = useState<Record<string, SearchableOption[]>>({});
  const [serviceOptions, setServiceOptions] = useState<Record<string, SearchableOption[]>>({});
  const [stock, setStock] = useState<Record<string, number>>({});
  const [scan, setScan] = useState('');
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const scanRef = useRef<HTMLInputElement>(null);
  const goodsCache = useRef(new Map<string, GoodsItem>());
  const serviceCache = useRef(new Map<string, { code: string; description: string; unit: string; unit_price: string }>());
  const [savedInvoiceId, setSavedInvoiceId] = useState<string | null>(existing?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = storePath(`invoices`);
  useEffect(() => { document.getElementById('iv_party')?.focus(); }, []);

  // طرف حساب: جست‌وجوی سمت سرور و اطلاعات کاربردی (مانده از Accounting)
  const searchParties = useCallback((q: string) => {
    listPartiesAction(tenantId, { q, perPage: 20 }).then((r) => r.status === 'success'
      && setPartyOptions(r.data.items.map((p) => ({ id: p.id, name: p.name, hint: p.code }))));
  }, [tenantId]);
  useEffect(() => { searchParties(''); }, [searchParties]);
  useEffect(() => {
    setParty(null);
    if (partyId) invoicePartyInfoAction(kind, tenantId, partyId).then((r) => r.status === 'success' && setParty(r.data));
  }, [kind, tenantId, partyId]);

  const setLine = (k: string, patch: Partial<FormLine>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)));
  // ردیف تازه: کالا با انبار پیش‌فرض فعلی (تغییر پیش‌فرض ردیف‌های قبلی را تغییر نمی‌دهد)
  const addLine = useCallback(() => setLines((ls) => [...ls, emptyLine(ls[ls.length - 1]?.line_type ?? 'goods', defaultWh)]), [defaultWh]);
  const removeLine = useCallback((i: number) => setLines((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : ls)), []);

  // جست‌وجوی سمت سرور: ۲۵۰ms تأخیر پس از آخرین حرف؛ پاسخ کهنه‌تر از آخرین درخواست همان خانه کنار گذاشته می‌شود
  const searchSeq = useRef(new Map<string, number>());
  const searchTimer = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const debounced = (k: string, fn: (isLatest: () => boolean) => void) => {
    clearTimeout(searchTimer.current.get(k));
    const n = (searchSeq.current.get(k) ?? 0) + 1;
    searchSeq.current.set(k, n);
    searchTimer.current.set(k, setTimeout(() => fn(() => searchSeq.current.get(k) === n), 250));
  };
  const stockHint = (g: GoodsItem) => `${g.code} · موجودی: ${Number(g.stock).toLocaleString('fa-IR')}`;
  const searchGoods = (l: FormLine, q: string) => debounced(l.key, (isLatest) => searchInvoiceGoodsAction(kind, tenantId, q, l.warehouse_id ?? defaultWh).then((r) => {
    if (r.status !== 'success' || !isLatest()) return;
    r.data.forEach((g) => goodsCache.current.set(g.variant_id, g));
    setGoodsOptions((o) => ({ ...o, [l.key]: r.data.map((g) => ({ id: g.variant_id, name: g.name, hint: stockHint(g) })) }));
  }));
  const searchServices = (k: string, q: string) => debounced(k, (isLatest) => listServicesAction(tenantId, { page: 1, pageSize: 20, sort: 'code', dir: 'asc', filters: {}, extra: { q, status: 'active' } })
    .then((r) => {
      if (!isLatest()) return;
      if ('error' in r) { setError(`دریافت فهرست خدمات ناموفق بود: ${r.error}`); return; }
      r.items.forEach((s) => serviceCache.current.set(s.id, s));
      setServiceOptions((o) => ({ ...o, [k]: r.items.map((s) => ({ id: s.id, name: s.description, hint: s.code })) }));
    }).catch((e) => { if (isLatest()) setError(`دریافت فهرست خدمات ناموفق بود: ${getErrorMessage(e)}`); }));

  const pickGoods = (l: FormLine, id: string | null) => {
    clearConfirmation(l.key);
    const g = id ? goodsCache.current.get(id) : undefined;
    if (!g) return setLine(l.key, { variant_id: null, item_label: '', unit_id: null, units: [] });
    if (g.tracking_type !== 'none') return setError(`کالای «${g.name}» ردیابی بچ/سریال دارد؛ فعلاً با سند انبار ثبت کنید`);
    const next = lineFromGoods(g, l.warehouse_id ?? defaultWh);
    // کالای سطحی: مقدار فقط از طول × عرض × تعداد (ابعاد تازه)
    const quantity = saleInvoice && isSurface(next) ? '' : l.quantity;
    setLine(l.key, { ...next, key: l.key, quantity, unit_price: sourceRows[l.key] ? l.unit_price : l.unit_price || next.unit_price, description: l.description, ...(sourceRows[l.key] ? {discount_amount:l.discount_amount,discount_percent:l.discount_percent,discount_mode:l.discount_mode} : {}) });
  };
  const pickService = (l: FormLine, id: string | null) => {
    clearConfirmation(l.key);
    const s = id ? serviceCache.current.get(id) : undefined;
    if (!s) return setLine(l.key, { service_id: null, item_label: '' });
    setLine(l.key, { service_id: id, item_label: s.description, item_code: s.code, unit_name: s.unit, vat_rate: defaultVatRate, unit_price: sourceRows[l.key] ? l.unit_price : l.unit_price || s.unit_price });
  };
  const setType = (l: FormLine, t: LineType) => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...emptyLine(t, l.warehouse_id ?? defaultWh), key: l.key, quantity: l.quantity, ...(sourceRows[l.key]?{description:l.description,unit_price:l.unit_price,discount_amount:l.discount_amount}: {}) } : x)));

  // ── اسکن بارکد (فروش): کالا + انبار پیش‌فرض فعلی؛ ادغام فقط با همان کالا و همان انبار ──
  const onScan = async () => {
    const code = scan.trim();
    setScan('');
    if (!code) return;
    if (warehoused && !defaultWh) { setScanMsg('ابتدا انبار پیش‌فرض را انتخاب کنید.'); scanRef.current?.focus(); return; }
    const r = await invoiceBarcodeAction(kind, tenantId, code, defaultWh);
    if (r.status === 'error' || !r.data) {
      setScanMsg(r.status === 'error' ? r.message : 'کالایی با این بارکد یافت نشد.');
    } else if (r.data.tracking_type !== 'none') {
      setScanMsg(`کالای «${r.data.name}» ردیابی بچ/سریال دارد؛ فعلاً با سند انبار ثبت کنید`);
    } else {
      const g = r.data;
      goodsCache.current.set(g.variant_id, g);
      setScanMsg(null);
      setLines((ls) => {
        const added = lineFromGoods(g, defaultWh);
        // کالای سطحی: مقدار واقعی بدون ابعاد معلوم نیست ← هر اسکن ردیف تازه با ابعاد خالی (بدون مقدار خودکار)
        const surf = saleInvoice && isSurface(added);
        added.quantity = surf ? '' : '1'; // هر اسکن یک عدد؛ ورود دستی بدون مقدار پیش‌فرض
        const i = surf ? -1 : ls.findIndex((l) => l.line_type === 'goods' && l.variant_id === g.variant_id && l.warehouse_id === defaultWh);
        if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, quantity: String(num(l.quantity) + 1) } : l));
        const blank = ls.findIndex((l) => !l.variant_id && !l.service_id);
        return blank >= 0 ? ls.map((l, j) => (j === blank ? { ...added, key: l.key } : l)) : [...ls, added];
      });
    }
    scanRef.current?.focus();
  };

  // ── موجودی هر (کالا، انبار) برای هشدار غیرمسدودکننده‌ی فروش ──
  const stockKeys = warehoused ? lines.filter((l) => l.line_type === 'goods' && l.variant_id && l.warehouse_id).map((l) => `${l.variant_id}|${l.warehouse_id}`) : [];
  const stockKeySig = [...new Set(stockKeys)].sort().join(',');
  useEffect(() => {
    if (!stockKeySig) return;
    const t = setTimeout(() => {
      const keys = stockKeySig.split(',').map((k) => { const [v, w] = k.split('|'); return { variant_id: v, warehouse_id: w }; });
      invoiceStockLevelsAction(kind, tenantId, keys).then((r) => r.status === 'success'
        && setStock(Object.fromEntries(r.data.map((s) => [`${s.variant_id}|${s.warehouse_id}`, Number(s.quantity)]))));
    }, 300);
    return () => clearTimeout(t);
  }, [kind, tenantId, stockKeySig]);
  const stockWarning = (l: FormLine): string | null => {
    if (!sale || !warehoused || l.line_type !== 'goods' || !l.variant_id || !l.warehouse_id) return null;
    const avail = stock[`${l.variant_id}|${l.warehouse_id}`];
    if (avail === undefined) return null;
    const factor = num(l.units.find((u) => u.id === l.unit_id)?.factor ?? '1') || 1;
    const sameKey = lines.filter((x) => x.variant_id === l.variant_id && x.warehouse_id === l.warehouse_id)
      .reduce((a, x) => a + num(x.quantity) * (num(x.units.find((u) => u.id === x.unit_id)?.factor ?? '1') || 1), 0);
    if (sameKey <= avail) return null;
    const base = l.units.find((u) => num(u.factor) === 1)?.name ?? l.unit_name;
    return `موجودی این کالا در انبار انتخاب‌شده ${avail.toLocaleString('fa-IR')} ${base} است، در حالی که مقدار فروش ${(num(l.quantity) * factor).toLocaleString('fa-IR')} ${base} است. با ثبت فاکتور موجودی این کالا در این انبار منفی خواهد شد.`;
  };

  const pv = useMemo(() => preview(lines, charges, vat, saleInvoice), [lines, charges, vat, saleInvoice]);
  const fmtMoney = (value: bigint) => fmt(value, saleInvoice);
  const goodsLines = lines.filter((l) => l.line_type === 'goods' && l.variant_id);
  const goodsUnits = new Set(goodsLines.map((l) => l.unit_name));
  const goodsQty = goodsLines.reduce((a, l) => a + num(l.quantity), 0);

  function applyImport(draft:PurchaseImportDraft) {
    if ((draft.vat && BigInt(draft.vat) > 0n) || draft.rows.some(row => row.vatAmount && BigInt(row.vatAmount) > 0n)) setVat(true);
    setImported(draft); setAdvanced(true); setFile(draft.file); setRemoveAttachment(false); setError(null);
    if(draft.number)setSupplierNo(draft.number);
    if(draft.date)setDate(draft.date);
    if(draft.supplier)searchParties(draft.supplier);
    const added = draft.rows.map(row => {
      if (row.goods) goodsCache.current.set(row.goods.variant_id, row.goods);
      const line = row.goods ? lineFromGoods(row.goods, defaultWh) : emptyLine('goods',defaultWh);
      const unit = row.goods?.units.find(u=>u.id===row.unitId);
      return {...line,...(unit ? {unit_id:unit.id,unit_name:unit.name}:{}),description:row.name,quantity:row.quantity,unit_price:row.price,discount_amount:row.discount};
    });
    setSourceRows(Object.fromEntries(added.map((line,i)=>[line.key,draft.rows[i]])));
    setLines(old=>[...old.filter(l=>l.variant_id||l.service_id||l.quantity||l.unit_price||l.description),...added]);
    added.filter(l => !l.variant_id).forEach(l=>searchGoods(l,l.description));
    if (draft.rows.some(row => row.taxCode)) {
      void itemCodesAction(tenantId).then(result => {
        if (result.status === 'success') setItemCodes(result.data);
      }).catch(() => setItemCodes(null));
    }
  }
  const clientError = (): string | null => {
    if(reviewing)return 'ابتدا بررسی فایل را تمام کنید یا انصراف بزنید.';
    if(imported && lines.some(l=>sourceRows[l.key]&&!l.variant_id&&!l.service_id))return 'برای هر ردیف خوانده‌شده کالا یا خدمت متناظر را انتخاب کنید.';
    if(imported && !imported.total)return 'جمع نهایی روی اصل سند را به ریال وارد کنید.';
    if(imported && pv.final.toString()!==imported.total)return 'جمع نهایی فرم با اصل سند برابر نیست. مبلغ، تخفیف، مالیات و ردیف‌ها را بررسی کنید.';
    if (proforma) {
      if (!validUntil) return 'تاریخ اعتبار پیش‌فاکتور را وارد کنید';
      if (validUntil < date) return 'تاریخ اعتبار نمی‌تواند پیش از تاریخ پیش‌فاکتور باشد';
    } else {
      if (!fiscalYear || fiscalYear.status !== 'open') return retail ? 'فروشگاه برای ثبت در این تاریخ آماده نیست؛ از مدیر بخواهید سال کاری باز را فعال کند.' : 'دوره مالی فعالِ باز انتخاب نشده است؛ از سوییچر بالای صفحه انتخاب کنید.';
      if (!inFY(date)) return `تاریخ فاکتور در محدوده‌ی دوره مالی فعال (${fiscalYear.name}) نیست.`;
    }
    if (!partyId) return 'طرف حساب را انتخاب کنید';
    if (!lines.some((l) => l.variant_id || l.service_id)) return lines.some((l) => l.line_type === 'service')
      ? 'خدمت را از فهرست انتخاب کنید؛ اگر هنوز تعریف نشده، «تعریف خدمت جدید» را بزنید.'
      : 'فاکتور دست‌کم یک ردیف انتخاب‌شده لازم دارد';
    for (const [i, l] of lines.entries()) {
      if (!l.variant_id && !l.service_id) continue;
      if (sourceRows[l.key] && !l.unit_price.trim()) return `فی ردیف ${i + 1} را از روی سند وارد کنید.`;
      if (warehoused && l.line_type === 'goods' && !l.warehouse_id) return `ردیف ${i + 1}: انبار الزامی است`;
      if (kind === 'purchase') {
        const missing = l.receipt_specification_definitions?.find((definition) => definition.required && !l.receipt_specification_values?.[definition.id]?.trim());
        if (missing) return `ردیف ${i + 1}: مقدار «${missing.label}» را وارد کنید`;
      }
      if (surface(l) && !surfaceQuantity(l.length ?? '', l.width ?? '', l.piece_count ?? '1')) return `ردیف ${i + 1}: طول و عرض مثبت و تعداد صحیح بزرگ‌تر از صفر را وارد کنید (واحد سطحی)`;
      if (!(num(l.quantity) > 0)) return `ردیف ${i + 1}: مقدار باید بیشتر از صفر باشد`;
    }
    if (file && file.size > MAX_FILE) return 'حداکثر حجم پیوست '+sizeLabel+' است';
    if (pv.final < 0n) return 'جمع کسورات از مبلغ فاکتور بیشتر است';
    return null;
  };

  const save = (settle = false) => { if (pending) return; start(async () => {
    try {
      const ce = clientError();
      if (ce) return setError(ce);
      setError(null);
      const body: InvoiceInput = {
        ...(imported ? {import_total:imported.total} : {}),
        ...(!savedInvoiceId && imported ? {tax_mappings:lines.filter(l=>l.variant_id||l.service_id).flatMap((l,i)=>{
          const unit=confirmed[mappingKey(l)],code=sourceRows[l.key]?.taxCode;
          return unit&&code?[{line_index:i,item_code:code,unit_code:unit}]:[];
        })}:{}),
        client_request_id: savedInvoiceId ? undefined : requestId, fiscal_year_id: fiscalYear?.id ?? '', invoice_date: date, due_date: proforma ? undefined : dueDate,
        party_id: partyId!, settlement_type: settlement, vat_enabled: vat, description,
        lines: lines.filter((l) => l.variant_id || l.service_id).map((fl) => ({ fl, surf: surface(fl) })).map(({ fl: { key: _k, item_label: _a, item_code: _b, unit_name: _c, units: _d, vat_rate: _e, performer_label: _f, ...l }, surf }) => ({
          ...l, quantity: normalizeSurfaceNumber(l.quantity), unit_price: l.unit_price || '0', discount_percent: l.discount_percent || '0', discount_amount: l.discount_amount || '0',
          // کارکن و سهم فقط ردیف خدمت فاکتور فروش؛ سهم را سرور حساب و ذخیره می‌کند
          ...(saleInvoice && l.line_type === 'service' && l.performed_by_party_id
            ? { performed_by_party_id: l.performed_by_party_id, employee_share_type: l.employee_share_type || '',
                employee_share_percent: l.employee_share_type === 'percentage' ? l.employee_share_percent || '0' : '0',
                employee_share_amount: l.employee_share_type === 'fixed_amount' ? l.employee_share_amount || '0' : '0' }
            : { performed_by_party_id: null, employee_share_type: '', employee_share_percent: '0', employee_share_amount: '0' }),
          warehouse_id: warehoused && l.line_type === 'goods' ? l.warehouse_id : null, unit_id: l.line_type === 'goods' ? l.unit_id : null,
          // ابعاد فقط ردیف سطحی فاکتور فروش (سرور مقدار را دوباره از طول × عرض حساب می‌کند)
          length: surf ? normalizeSurfaceNumber(l.length ?? '') : null, width: surf ? normalizeSurfaceNumber(l.width ?? '') : null, piece_count: surf ? normalizeSurfaceNumber(l.piece_count ?? '1') : null,
        })),
        charges: charges.map((c) => ({ ...c, percent: c.percent || '0', amount: c.amount || '0' })),
        ...(proforma ? { valid_until: validUntil }
          : sale ? { default_warehouse_id: defaultWh, send_to_taxpayer_system: taxEnabled && sendToTax, ...(sourceProformaId ? { source_proforma_id: sourceProformaId } : {}) }
          : { supplier_invoice_number: supplierNo }),
      };
      const r = savedInvoiceId ? await updateInvoiceAction(kind, tenantId, savedInvoiceId, body) : await createInvoiceAction(kind, tenantId, body);
      if (r.status === 'error') return setError(r.message);
      const id = r.data.id;
      setSavedInvoiceId(id);
      const issues: string[] = [];
      if (file) {
        const fd = new FormData();
        fd.set('file', file);
        const u = await uploadInvoiceAttachmentAction(kind, tenantId, id, fd);
        if (u.status === 'error') issues.push(`پیوست بارگذاری نشد: ${u.message}`);
        else { setFile(null); setRemoveAttachment(false); }
      } else if (removeAttachment && existing?.attachment_name) {
        const d = await deleteInvoiceAttachmentAction(kind, tenantId, id);
        if (d.status === 'error') issues.push(`پیوست حذف نشد: ${d.message}`);
        else setRemoveAttachment(false);
      }
      const cv = await cf.save(id);
      if (cv.status === 'error') issues.push(`فیلدهای اختصاصی ذخیره نشد: ${cv.message}`);
      if (issues.length) {
        setError(`فاکتور شماره ${r.data.invoice_number.toLocaleString('fa-IR')} ثبت شده است. ${issues.join('؛ ')}. برای تلاش مجدد، ذخیره را بزنید؛ فاکتور تکراری ساخته نمی‌شود.`);
        return;
      }
      // ثبت و تسویه: فاکتور فقط نقطه‌ی ورود است؛ طرف حساب، مبلغ پیشنهادی (قابل تغییر) و شرح به فرم قبض خزانه می‌رود
      if (settle && (kind === 'sale' || kind === 'purchase')) {
        const q = new URLSearchParams({ party: partyId!, amount: String(Math.round(Number(r.data.final_amount))),
          note: `تسویه‌ی فاکتور ${kind === 'sale' ? 'فروش' : 'خرید'} شماره ${r.data.invoice_number}` });
        router.push(retail ? `/retail/${tenantId}/${kind === 'sale' ? 'receipts' : 'payments'}/new?${q}` : `/tenants/${tenantId}/treasury/${kind === 'sale' ? 'receipts' : 'payments'}/new?${q}`);
        return;
      }
      router.push(`${base}/${kind}/${id}`);
      router.refresh();
    } catch (e) {
      setError(`ذخیره کامل نشد: ${getErrorMessage(e)}. دوباره تلاش کنید؛ درخواست تکراری فاکتور جدید نمی‌سازد.`);
    }
  }); };

  const onGridKeyDown = useGridKeyboardNav({ colCount: warehoused ? 9 : 8, onAddRow: addLine, onDeleteRow: removeLine, onSubmit: () => save() });


  const warnings = lines.map(stockWarning);

  return (
    <form className="space-y-3" onKeyDown={(e) => {
      if (pending || e.nativeEvent.isComposing) return;
      if ((e.key.toLowerCase() === 's' && (e.ctrlKey || e.metaKey)) || e.key === 'F3') {
        e.preventDefault(); save(); return;
      }
      onGridKeyDown(e);
    }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      {error && <Alert variant="danger">{error}</Alert>}
      {showPurchaseDocumentImport && kind==='purchase'&&!source&&<PurchaseImport tenantId={tenantId} defaultVatRate={defaultVatRate} applied={!!imported} onApply={applyImport} onReview={setReviewing}/>}
      {imported&&<div className="rounded-lg border p-3 text-sm">
        {imported.supplier && <p>فروشنده روی سند: {imported.supplier}</p>}
        <label>جمع اصل سند (ریال)<MoneyInput value={imported.total} onChange={total=>{if (/^\d{0,19}$/.test(total)) setImported({...imported,total});}}/></label>
        جمع فرم: {fmtMoney(pv.final)} ریال
        {imported.total && BigInt(imported.total)!==pv.final&&<p role="status">اختلاف: {fmtMoney(BigInt(imported.total)-pv.final)} ریال</p>}
      </div>}

      <section className="grid grid-cols-1 items-start gap-2 rounded-xl border border-[var(--border-primary)] p-3 [&_label]:h-5 [&_label]:leading-5 sm:grid-cols-2 xl:grid-cols-[minmax(8rem,0.6fr)_minmax(16rem,1.4fr)_minmax(10rem,0.8fr)_minmax(12rem,1fr)]">
        <FormField label="شماره" htmlFor="iv_no">
          <Input id="iv_no" disabled value={existing ? existing.invoice_number.toLocaleString('fa-IR') : `خودکار (${nextNumber.toLocaleString('fa-IR')})`} />
        </FormField>
        <div className="min-w-0">
          <FormField label={retail ? KIND[kind].party : `طرف حساب (${KIND[kind].party})`} htmlFor="iv_party" required>
            <SearchableSelect advanceOnEnter id="iv_party" aria-label="طرف حساب" placeholder={retail ? "نام یا شماره مشتری / فروشنده" : "جست‌وجوی نام یا کد طرف حساب"} options={partyOptions} value={partyId}
              selectedLabel={partyLabel} onSearch={searchParties} onChange={(id, o) => { setPartyId(id); setPartyLabel(o?.name ?? ''); }} />
          </FormField>
        </div>
        <FormField label="تاریخ" htmlFor="iv_date" required>
          {proforma
            ? <JalaliDateInput className="[&_input]:h-10" id="iv_date" value={date} onChange={setDate} required />
            : <JalaliDateInput className="[&_input]:h-10" id="iv_date" value={date} onChange={setDate} min={fiscalYear?.start_date} max={fiscalYear?.end_date} required error={!inFY(date)} />}
        </FormField>
        {proforma && (
          <FormField label="معتبر تا" htmlFor="iv_valid" required>
            <JalaliDateInput className="[&_input]:h-10" id="iv_valid" value={validUntil} onChange={setValidUntil} min={date} required error={!!validUntil && validUntil < date} />
          </FormField>
        )}
        {proforma ? null : sale
          ? <FormField label="انبار پیش‌فرض" htmlFor="iv_wh">
              <select id="iv_wh" className={`${cellCls} h-10`} value={defaultWh ?? ''} onChange={(e) => setDefaultWh(e.target.value || null)}>
                <option value="">—</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
          : <FormField label="شماره فاکتور فروشنده" htmlFor="iv_sno">
              <Input id="iv_sno" dir="ltr" value={supplierNo} onChange={(e) => setSupplierNo(e.target.value)} maxLength={50} />
            </FormField>}
        <div className="sm:col-span-2 xl:col-span-4">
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

      {saleInvoice && <section className="space-y-1 rounded-xl border border-[var(--border-primary)] px-4 py-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={taxEnabled && sendToTax} disabled={!taxEnabled || pending} onChange={(e) => setSendToTax(e.target.checked)} /> ارسال به سامانه مودیان
        </label>
        <label className="flex items-center gap-3 text-sm">روش تسویه فاکتور
          <select className="rounded-lg border border-[var(--border-primary)] p-2" disabled={pending} value={settlement} onChange={(e) => setSettlement(e.target.value as Settlement)}>
            <option value="cash">نقدی</option>
            <option value="credit">نسیه</option>
            {settlement === 'mixed' && <option value="mixed">ترکیبی</option>}
          </select>
        </label>
        {taxEnabled && sendToTax && settlement === 'credit' && <p className="text-xs">برای ارسال نسیه، مشخصات هویتی خریدار باید کامل باشد. صورتحساب نوع دوم فقط نقدی است.</p>}
        <p className="text-xs text-[var(--text-tertiary)]">{taxEnabled
          ? 'با ثبت فاکتور، به فهرست ارسال مودیان اضافه می‌شود. آخرین انتخاب شما برای فاکتور بعدی حفظ می‌شود.'
          : 'برای ارسال فاکتور، ماژول سامانه مودیان این شرکت باید فعال باشد.'}</p>
      </section>}

      {sale && (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[var(--border-primary)] px-4 py-3">
          <ScanBarcode size={18} className="text-[var(--text-tertiary)]" />
          <input ref={scanRef} value={scan} onChange={(e) => setScan(e.target.value)} aria-label="اسکن بارکد" placeholder="اسکن بارکد (یا کد کالا و Enter)"
            dir="ltr" autoComplete="off" className="h-9 w-72 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void onScan(); } }} />
          {scanMsg && <span className="flex items-center gap-1 text-xs text-[var(--warning)]"><AlertTriangle size={13} /> {scanMsg}</span>}
        </section>
      )}

      {retail && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} /> جزئیات بیشتر: تخفیف، انبار هر ردیف، هزینه‌ها و پیوست</label>}
      <section className="rounded-xl border border-[var(--border-primary)]">
        <div className="overflow-x-auto">
          <table className={`w-full text-sm ${advanced ? (kind === 'purchase' ? "min-w-[1500px]" : "min-w-[1350px]") : "min-w-[900px]"}`}>
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
              <tr>{['#', 'نوع', 'کالا / خدمت', 'مقدار', 'واحد', 'فی', 'تخفیف ٪', 'تخفیف (مبلغ)', 'شرح ردیف', 'خالص', ...(kind === 'purchase' ? ['تاریخ مصرف'] : []), '', ...(warehoused ? ['انبار'] : [])].map((h, i) => (
                <th key={i} className={`${!advanced && ['انبار', 'تخفیف ٪', 'تخفیف (مبلغ)', 'شرح ردیف'].includes(h) ? "hidden" : ""} px-2 py-2 text-start font-medium`}>{h}</th>))}</tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <Fragment key={l.key}>
                <tr className="border-t border-[var(--border-primary)] align-top">
                  <td className="px-2 py-1.5 text-xs text-[var(--text-tertiary)] tabular-nums">{(i + 1).toLocaleString('fa-IR')}</td>
                  <td className="w-48 min-w-48 px-1 py-1" data-grid-row={i} data-grid-col={0}>
                    <select className={cellCls} value={l.line_type} onChange={(e) => {clearConfirmation(l.key);setType(l, e.target.value as LineType);}} aria-label="نوع ردیف">
                      <option value="goods">کالا</option><option value="service">خدمت</option>
                    </select>
                  </td>
                  <td className="w-64 px-1 py-1" data-grid-row={i} data-grid-col={1}>
                    {sourceRows[l.key]&&<p className="text-xs">صفحه {sourceRows[l.key].page} · {sourceRows[l.key].name} {sourceRows[l.key].unitName} {sourceRows[l.key].lineTotal && ' · مبلغ روی سند: '+sourceRows[l.key].lineTotal+' ریال'}</p>}
                    {l.line_type === 'goods'
                      ? <SearchableSelect advanceOnEnter aria-label="کالا" placeholder="کد، بارکد یا نام کالا" options={goodsOptions[l.key] ?? []} value={l.variant_id}
                          selectedLabel={l.item_label} onSearch={(q) => searchGoods(l, q)} onChange={(id) => pickGoods(l, id)} />
                      : <SearchableSelect advanceOnEnter aria-label="خدمت" placeholder="کد یا شرح خدمت" options={serviceOptions[l.key] ?? []} value={l.service_id}
                          selectedLabel={l.item_label} onSearch={(q) => searchServices(l.key, q)} onChange={(id) => pickService(l, id)} />}
                    {l.line_type === 'service' && <QuickServiceCreate tenantId={tenantId} unitPrice={l.unit_price} onCreated={(s) => {
                      serviceCache.current.set(s.id, s);
                      setServiceOptions((o) => ({ ...o, [l.key]: [{ id: s.id, name: s.description, hint: s.code }, ...(o[l.key] ?? [])] }));
                      setLine(l.key, { service_id: s.id, item_label: s.description, item_code: s.code, unit_name: s.unit, vat_rate: defaultVatRate, unit_price: sourceRows[l.key] ? l.unit_price : l.unit_price || s.unit_price });
                    }} />}
                    {sourceRows[l.key]?.taxCode&&(l.variant_id||l.service_id)&&<PurchaseTaxSuggestion key={mappingKey(l)} tenantId={tenantId} code={sourceRows[l.key].taxCode} unit={l.unit_name} name={l.item_label}
                      canSave={canMap} existing={itemCodes?(itemCodes[l.line_type+':'+(l.variant_id||l.service_id)]||''):undefined} confirmed={confirmed[mappingKey(l)]||''}
                      onConfirm={unit=>setConfirmed(old=>({...old,[mappingKey(l)]:unit}))}/>}
                    {warnings[i]
                      ? <p className="mt-1 flex items-start gap-1 text-[11px] leading-5 text-[var(--warning)]"><AlertTriangle size={12} className="mt-1 shrink-0" />{warnings[i]}</p>
                      : l.line_type === 'goods' && l.variant_id && l.warehouse_id && stock[`${l.variant_id}|${l.warehouse_id}`] !== undefined
                        && <p className="mt-1 text-[11px] text-[var(--text-tertiary)]">موجودی این انبار: {stock[`${l.variant_id}|${l.warehouse_id}`].toLocaleString('fa-IR')} {l.units.find((u) => num(u.factor) === 1)?.name ?? l.unit_name}</p>}
                  </td>
                  <td className="w-40 min-w-40 px-1 py-1" data-grid-row={i} data-grid-col={col(3)}>
                    {surface(l)
                      ? <span className="flex h-9 items-center justify-end rounded-md bg-[var(--bg-secondary)] px-2 text-sm tabular-nums" title="طول × عرض × تعداد" aria-label="متراژ کل (طول × عرض × تعداد)">
                          {l.quantity ? num(l.quantity).toLocaleString('fa-IR', { maximumFractionDigits: 4 }) : '—'}</span>
                      : <Input inputMode="decimal" dir="ltr" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: normalizeSurfaceNumber(e.target.value) })} aria-label="مقدار" className="h-9" />}
                  </td>
                  <td className="w-28 px-1 py-1" data-grid-row={i} data-grid-col={col(4)}>
                    {l.line_type === 'goods' && l.units.length > 1
                      ? <select className={cellCls} value={l.unit_id ?? ''} aria-label="واحد"
                          onChange={(e) => {
                            clearConfirmation(l.key);
                            const u = l.units.find((x) => x.id === e.target.value);
                            const toSurface = saleInvoice && u?.group === 'area';
                            // به سطحی: مقدار از ابعاد؛ به غیرسطحی: ابعاد پاک (اثری بر محاسبه ندارد) و مقدار قابل ویرایش
                            setLine(l.key, { unit_id: e.target.value, unit_name: u?.name ?? '',
                              ...(toSurface ? { quantity: surfaceQuantity(l.length ?? '', l.width ?? '', l.piece_count ?? '1') } : { length: null, width: null, piece_count: null }) });
                          }}>
                          {l.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      : <span className="flex h-9 items-center px-2 text-sm text-[var(--text-secondary)]">{l.unit_name || '—'}</span>}
                  </td>
                  <td className="w-44 min-w-44 px-1 py-1" data-grid-row={i} data-grid-col={col(5)}>
                    <MoneyInput value={l.unit_price} onChange={(v) => setLine(l.key, { unit_price: v })} className="h-9" />
                  </td>
                  <td className={`w-20 px-1 py-1 ${!advanced ? "hidden" : ""}`} data-grid-row={i} data-grid-col={col(6)}>
                    <Input inputMode="decimal" dir="ltr" aria-label="درصد تخفیف" className="h-9"
                      value={l.discount_mode === 'percent' ? l.discount_percent : pv.lines[i]?.discountPercent === '0' ? '' : pv.lines[i]?.discountPercent}
                      onChange={(e) => setLine(l.key, { discount_mode: 'percent', discount_percent: e.target.value })} />
                  </td>
                  <td className={`w-24 min-w-24 px-1 py-1 ${!advanced ? "hidden" : ""}`} data-grid-row={i} data-grid-col={col(7)}>
                    <MoneyInput className="h-9" value={l.discount_mode === 'amount' ? l.discount_amount : (pv.lines[i]?.discountAmount ?? 0n).toString()}
                      onChange={(v) => setLine(l.key, { discount_mode: 'amount', discount_amount: v })} />
                  </td>
                  <td className={`w-64 min-w-48 px-1 py-1 ${!advanced ? "hidden" : ""}`} data-grid-row={i} data-grid-col={col(8)}>
                    <Input value={l.description} onChange={(e) => setLine(l.key, { description: e.target.value })} aria-label="شرح ردیف" className="h-9" maxLength={300} />
                  </td>
                  <td className="w-32 px-2 py-1.5 text-end font-medium tabular-nums">{fmtMoney(pv.lines[i]?.net ?? 0n)}</td>
                  {kind === 'purchase' && (
                    <td className="w-44 min-w-44 px-1 py-1" data-grid-row={i} data-grid-col={col(9)}>
                      {l.line_type === 'goods' && expirationSpecification(l)
                        ? <ReceiptSpecificationInput definition={expirationSpecification(l)!}
                            value={l.receipt_specification_values?.[expirationSpecification(l)!.id] ?? ''}
                            onChange={(value) => setLine(l.key, { receipt_specification_values: {
                              ...l.receipt_specification_values, [expirationSpecification(l)!.id]: value,
                            } })} />
                        : <span className="flex h-9 items-center justify-center text-[var(--text-tertiary)]">—</span>}
                    </td>
                  )}
                  <td className="px-1 py-1">
                    <button type="button" aria-label="حذف ردیف" title="حذف ردیف (Ctrl+Delete)" onClick={() => removeLine(i)} tabIndex={-1}
                      className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><Trash2 size={14} /></button>
                  </td>
                  {warehoused && <td className={`w-36 px-1 py-1 ${!advanced ? "hidden" : ""}`} data-grid-row={i} data-grid-col={8}>
                    {l.line_type === 'goods'
                      ? <select className={cellCls} value={l.warehouse_id ?? ''} onChange={(e) => setLine(l.key, { warehouse_id: e.target.value || null })} aria-label="انبار">
                          <option value="">—</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                      : <span className="flex h-9 items-center px-2 text-xs text-[var(--text-tertiary)]">—</span>}
                  </td>}
                </tr>
                {!saleInvoice && num(l.unit_price) > 0 && (
                  <tr className="border-t border-[var(--border-primary)]/50">
                    <td colSpan={5} />
                    <td colSpan={kind === 'purchase' ? 8 : 6} className="px-2 pb-1.5 pt-0.5">
                      <p className="whitespace-nowrap text-[10px] leading-4 text-[var(--text-tertiary)]" title={amountToPersianWords(num(l.unit_price))}>
                        <span className="font-medium">فی به حروف: </span>{amountToPersianWords(num(l.unit_price))}
                      </p>
                    </td>
                  </tr>
                )}
                {surface(l) && (
                  <tr className="bg-[var(--bg-secondary)]/40">
                    <td />
                    <td colSpan={warehoused ? 11 : 10} className="px-1 pb-2">
                      <SurfaceDimensions line={l} unitName={l.unit_name}
                        onChange={(length, width, piece_count) => setLine(l.key, { length, width, piece_count, quantity: surfaceQuantity(length, width, piece_count) })} />
                    </td>
                  </tr>
                )}
                {kind === 'purchase' && l.line_type === 'goods' && otherReceiptSpecifications(l).length > 0 && (
                  <tr className="bg-[var(--bg-secondary)]/40">
                    <td />
                    <td colSpan={12} className="px-2 pb-2 pt-1">
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {otherReceiptSpecifications(l).map((definition) => (
                          <FormField key={definition.id} label={definition.label} required={definition.required}>
                            <ReceiptSpecificationInput definition={definition} value={l.receipt_specification_values?.[definition.id] ?? ''}
                              onChange={(value) => setLine(l.key, { receipt_specification_values: { ...l.receipt_specification_values, [definition.id]: value } })} />
                          </FormField>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
                {saleInvoice && l.line_type === 'service' && (
                  <tr className="bg-[var(--bg-secondary)]/40">
                    <td />
                    <td colSpan={warehoused ? 11 : 10} className="px-1 pb-2">
                      <EmployeeShareRow tenantId={tenantId} line={l} net={pv.lines[i]?.net ?? 0n} onChange={(patch) => setLine(l.key, patch)} />
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border-primary)] px-3 py-2 text-xs text-[var(--text-tertiary)]">
          <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={13} />} onClick={addLine}>افزودن ردیف</Button>
          <span>Enter: خانه‌ی بعد · Ctrl+Delete: حذف ردیف · <b>Ctrl+S</b> یا F3: ذخیره · Esc: انصراف</span>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className={advanced ? "space-y-4" : "hidden"}>
          <div className="grid min-w-0 gap-2 md:grid-cols-2">
            <ChargesEditor compact kind="addition" title="اضافات" charges={charges} amounts={pv.charges} onChange={setCharges} />
            <ChargesEditor compact kind="deduction" title="سایر کسورات" charges={charges} amounts={pv.charges} onChange={setCharges} />
          </div>
          <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-2">
            <div className="space-y-3">
              {saleInvoice ? <p className="text-sm text-[var(--text-secondary)]">مالیات کالاها طبق تنظیمات هر کالا محاسبه می‌شود؛ کالای بدون مالیات، مالیات ندارد.</p> : <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> محاسبه مالیات بر ارزش افزوده
              </label>}
              <FormField label="پیوست" htmlFor="iv_file" hint={sizeLabel + "؛ PDF، JPG، PNG، WebP، DOCX یا XLSX"}>
                <div className="flex items-center gap-2 text-sm">
                  <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-primary)] px-3 hover:bg-[var(--bg-secondary)]">
                    <Paperclip size={14} /> {file ? file.name : existing?.attachment_name && !removeAttachment ? existing.attachment_name : 'انتخاب فایل'}
                    <input id="iv_file" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.docx"
                      onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && f.size > MAX_FILE) { setError('حداکثر حجم پیوست '+sizeLabel+' است'); return; } setFile(f); setRemoveAttachment(false); }} />
                  </label>
                  {(file || (existing?.attachment_name && !removeAttachment)) && (
                    <button type="button" aria-label="برداشتن پیوست" onClick={() => { setFile(null); setRemoveAttachment(true); }}
                      className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={14} /></button>
                  )}
                </div>
              </FormField>
            </div>
            <CustomFieldsInputs defs={cf.defs} vals={cf.vals} setVal={cf.setVal} />
            <FormField label="توضیحات" htmlFor="iv_desc">
              <textarea id="iv_desc" className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 text-sm"
                value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
          </section>
        </div>

        <aside className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-4 text-sm">
          {[
            ['جمع کالا و خدمات', pv.gross], ['جمع تخفیف', pv.discount], ['جمع خالص ردیف‌ها', pv.linesNet],
            ['جمع اضافات', pv.additions], ['جمع کسورات', pv.deductions], ['مالیات بر ارزش افزوده', pv.vat],
          ].map(([t, v]) => (
            <div key={t as string} className="flex justify-between"><span className="text-[var(--text-secondary)]">{t as string}</span><span className="tabular-nums">{fmtMoney(v as bigint)}</span></div>
          ))}
          <div className="flex justify-between border-t border-[var(--border-primary)] pt-3 text-base font-bold">
            <span>مبلغ نهایی {proforma ? 'پیش‌فاکتور' : 'فاکتور'}</span><span className="tabular-nums">{fmtMoney(pv.final)}</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <Badge variant="default" size="sm">{lines.filter((l) => l.variant_id || l.service_id).length.toLocaleString('fa-IR')} ردیف</Badge>
            {goodsLines.length > 0 && (goodsUnits.size === 1
              ? <Badge variant="default" size="sm">جمع مقدار کالاها: {goodsQty.toLocaleString('fa-IR')} {[...goodsUnits][0]}</Badge>
              : <Badge variant="default" size="sm">{goodsLines.length.toLocaleString('fa-IR')} ردیف کالا (واحدهای متفاوت)</Badge>)}
          </div>
          {error && <p role="alert" className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] p-2 text-sm text-[var(--danger)]">{error}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="submit" variant="primary" className="flex-1" iconStart={<Save size={15} />} loading={pending} title="Ctrl+S یا F3">ذخیره</Button>
            {canSettle && (kind === 'sale' || kind === 'purchase') && (
              <Button type="button" variant="outline" loading={pending} onClick={() => save(true)}
                title={kind === 'sale' ? 'ثبت فاکتور و رفتن به قبض دریافت' : 'ثبت فاکتور و رفتن به قبض پرداخت'}>{retail ? (kind === 'sale' ? 'ثبت و دریافت پول' : 'ثبت و پرداخت پول') : 'ثبت و تسویه'}</Button>
            )}
            <Button type="button" variant="ghost" onClick={() => router.push(existing ? `${base}/${kind}/${existing.id}` : `${base}?tab=${kind}`)}>انصراف</Button>
          </div>
        </aside>
      </div>
    </form>
  );
}
