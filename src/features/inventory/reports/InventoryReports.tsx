'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { RefreshCw, ShoppingCart } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { localFetcher } from '@/lib/list/local';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { VariantPicker } from '@/features/inventory/components/VariantPicker';
import type { VariantInfo } from '@/features/inventory/catalog/types';
import { WarehouseMultiFilter } from '@/features/inventory/components/WarehouseMultiFilter';
import {
  accountingKardexAction, goodsMovementAction, kardexAction, listStockAction, lowStockAction, reorderSuggestionsAction,
  type AccountingKardexGroup, type GoodsMovementRow,
} from '@/features/inventory/actions/stock';
import type { ProductCategory, ReorderSuggestion, StockBalance, StockMovement, Warehouse } from '@/types/api';

// ════════════════════════════════════════════════════════════════════
// گزارش‌های انبار — همه روی کامپوننت مشترک (چاپ، اکسل، فیلتر ستون،
// مرتب‌سازی، صفحه‌بندی). گزارش‌های عادی هیچ ستون مبلغی ندارند؛ ارزش ریالی
// فقط در گزارش‌های حسابداری (و سرور هم برای کاربر بی‌مجوز پنهانش می‌کند).
// ════════════════════════════════════════════════════════════════════

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
const faNum = (v: unknown) => {
  const n = num(v);
  return n === null || !Number.isFinite(n) ? '' : n.toLocaleString('fa-IR');
};
const jd = (iso: string) => {
  const j = isoToJalali(iso.slice(0, 10));
  return j ? formatJalali(j) : iso;
};

const MOVE_LABEL: Record<string, string> = {
  in: 'ورود', out: 'خروج', transfer_in: 'انتقال (ورود)', transfer_out: 'انتقال (خروج)',
  adjustment_in: 'مازاد', adjustment_out: 'کسری', opening: 'موجودی اولیه',
};

const selectCls = 'h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';

function WarehouseSelect({ warehouses, value, onChange }: { warehouses: Warehouse[]; value: string; onChange: (v: string) => void }) {
  return (
    <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)} aria-label="انبار">
      <option value="">همه‌ی انبارها</option>
      {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
    </select>
  );
}

function CategorySelect({ categories, value, onChange }: { categories: ProductCategory[]; value: string; onChange: (v: string) => void }) {
  return (
    <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)} aria-label="دسته‌بندی">
      <option value="">همه‌ی دسته‌ها</option>
      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

function DateRange({ from, to, onFrom, onTo }: { from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-[var(--text-tertiary)]">از</span>
      <div className="w-36"><JalaliDateInput id="r_from" name="from" value={from} onChange={onFrom} /></div>
      <span className="text-[var(--text-tertiary)]">تا</span>
      <div className="w-36"><JalaliDateInput id="r_to" name="to" value={to} onChange={onTo} /></div>
    </div>
  );
}

/** بارگذاری داده‌ی کامل گزارش با فیلترهای بالای جدول */
function useReport<T>(load: () => Promise<{ status: 'success'; data: T[] } | { status: 'error'; message?: string }>, deps: unknown[]) {
  const [rows, setRows] = useState<T[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    load().then((r) => {
      if (!alive) return;
      if (r.status === 'success') {
        setRows(r.data);
        setError(null);
      } else setError(r.message ?? 'خطا در دریافت گزارش');
      setVersion((v) => v + 1);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { rows, error, version };
}

function Report<T>({ title, rows, error, version, columns, defaultSort, rowKey, toolbar, emptyText, accessor }: {
  title: string; rows: T[]; error: string | null; version: number; columns: ServerColumn<T>[]; defaultSort: string;
  rowKey: (r: T) => string; toolbar?: ReactNode; emptyText?: string; accessor?: (r: T, key: string) => unknown;
}) {
  const fetchPage = useMemo(
    () => localFetcher(rows, accessor ?? ((r, k) => {
      const col = columns.find((c) => c.key === k);
      const v = col?.value ? col.value(r) : (r as Record<string, unknown>)[k];
      return col?.kind === 'number' ? num(v) : v;
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, version],
  );
  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}
      <ServerDataTable columns={columns} fetchPage={fetchPage} rowKey={rowKey} defaultSort={defaultSort} title={title}
        toolbar={toolbar} extra={{ _v: String(version) }} emptyText={emptyText} />
    </div>
  );
}

// ── موجودی کالا ────────────────────────────────────────────────────

export function StockReport({ tenantId, warehouses }: { tenantId: string; warehouses: Warehouse[] }) {
  const [wh, setWh] = useState('');
  const r = useReport<StockBalance>(() => listStockAction(tenantId, wh || undefined), [wh]);
  const status = (s: StockBalance) => {
    const q = Number(s.quantity), rp = s.reorder_point ? Number(s.reorder_point) : null;
    return q <= 0 ? 'out' : rp !== null && q <= rp ? 'reorder' : 'ok';
  };
  const STATUS: Record<string, string> = { out: 'ناموجود', reorder: 'رسیده به نقطه سفارش', ok: 'عادی' };
  const columns: ServerColumn<StockBalance>[] = [
    { key: 'product_code', header: 'کد', width: '6rem' },
    { key: 'product_name', header: 'کالا', width: '14rem', render: (s) => <Link className="hover:underline" href={`/tenants/${tenantId}/inventory/products/${s.product_id}`}>{s.product_name}</Link> },
    { key: 'warehouse_name', header: 'انبار', width: '9rem' },
    { key: 'base_unit', header: 'واحد', width: '5rem' },
    { key: 'quantity', header: 'موجودی', kind: 'number', align: 'end', render: (s) => faNum(s.quantity) },
    { key: 'reorder_point', header: 'نقطه سفارش', kind: 'number', align: 'end', render: (s) => faNum(s.reorder_point) },
    {
      key: 'status', header: 'وضعیت', kind: 'enum', options: Object.entries(STATUS).map(([value, label]) => ({ value, label })),
      value: (s) => status(s), render: (s) => {
        const st = status(s);
        return <span className={st === 'out' ? 'text-[var(--danger)]' : st === 'reorder' ? 'text-[var(--warning)]' : 'text-[var(--text-tertiary)]'}>{STATUS[st]}</span>;
      },
    },
    {
      key: 'kardex', header: '', sortable: false, filterable: false, value: () => '',
      render: (s) => <Link className="text-xs text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/inventory/reports/kardex?product=${s.variant_id}`}>کاردکس</Link>,
    },
  ];
  return <Report title="موجودی کالا" {...r} columns={columns} defaultSort="product_code" rowKey={(s) => `${s.variant_id}:${s.warehouse_id}`}
    toolbar={<WarehouseSelect warehouses={warehouses} value={wh} onChange={setWh} />} />;
}

// ── کالاهای رسیده به نقطه سفارش ────────────────────────────────────

export function LowStockReport({ tenantId }: { tenantId: string }) {
  const r = useReport<StockBalance>(() => lowStockAction(tenantId), []);
  const columns: ServerColumn<StockBalance>[] = [
    { key: 'product_code', header: 'کد', width: '6rem' },
    { key: 'product_name', header: 'کالا', width: '14rem', render: (s) => <Link className="hover:underline" href={`/tenants/${tenantId}/inventory/products/${s.product_id}`}>{s.product_name}</Link> },
    { key: 'warehouse_name', header: 'انبار', width: '9rem' },
    { key: 'base_unit', header: 'واحد', width: '5rem' },
    { key: 'quantity', header: 'موجودی', kind: 'number', align: 'end', render: (s) => faNum(s.quantity) },
    { key: 'reorder_point', header: 'نقطه سفارش', kind: 'number', align: 'end', render: (s) => faNum(s.reorder_point) },
    {
      key: 'shortage', header: 'کسری تا نقطه سفارش', kind: 'number', align: 'end',
      value: (s) => Math.max(0, Number(s.reorder_point ?? 0) - Number(s.quantity)),
      render: (s) => <b>{faNum(Math.max(0, Number(s.reorder_point ?? 0) - Number(s.quantity)))}</b>,
    },
    {
      key: 'kardex', header: '', sortable: false, filterable: false, value: () => '',
      render: (s) => <Link className="text-xs text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/inventory/reports/kardex?product=${s.variant_id}`}>کاردکس</Link>,
    },
  ];
  return <Report title="کالاهای رسیده به نقطه سفارش" {...r} columns={columns} defaultSort="product_code"
    rowKey={(s) => `${s.variant_id}:${s.warehouse_id}`} emptyText="هیچ کالایی به نقطه سفارش نرسیده است" />;
}

// ── کاردکس (مقداری) ────────────────────────────────────────────────

type KardexRow = { seq: number; date: string; type: string; in_qty: number | null; out_qty: number | null; balance: number };

export function KardexReport({ tenantId, warehouses, initialProduct }: { tenantId: string; warehouses: Warehouse[]; initialProduct?: VariantInfo | null }) {
  const [product, setProduct] = useState<VariantInfo | null>(initialProduct ?? null);
  const [wh, setWh] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const r = useReport<KardexRow>(async () => {
    if (!product) return { status: 'success', data: [] };
    const res = await kardexAction(tenantId, product.variant_id, { warehouse_id: wh || undefined, from_date: from || undefined, to_date: to || undefined });
    if (res.status === 'error') return res;
    // مانده‌ی جاری در مرورگر: با «همه‌ی انبارها» مانده‌ی ذخیره‌شده‌ی هر حرکت
    // مال همان انبار است، نه جمع انبارها
    let bal = Number(res.data.opening_qty);
    const rows: KardexRow[] = [{ seq: 0, date: '', type: 'مانده ابتدای دوره', in_qty: null, out_qty: null, balance: bal }];
    res.data.movements.forEach((m: StockMovement, i: number) => {
      const q = Number(m.quantity);
      bal += q;
      rows.push({ seq: i + 1, date: m.movement_date, type: MOVE_LABEL[m.movement_type] ?? m.movement_type,
        in_qty: q > 0 ? q : null, out_qty: q < 0 ? -q : null, balance: bal });
    });
    return { status: 'success', data: rows };
  }, [product?.variant_id, wh, from, to]);
  const columns: ServerColumn<KardexRow>[] = [
    { key: 'date', header: 'تاریخ', kind: 'date', width: '8rem', value: (k) => (k.date ? jd(k.date) : ''), render: (k) => (k.date ? jd(k.date) : '') },
    { key: 'type', header: 'نوع حرکت', width: '9rem' },
    { key: 'in_qty', header: 'ورود', kind: 'number', align: 'end', render: (k) => faNum(k.in_qty) },
    { key: 'out_qty', header: 'خروج', kind: 'number', align: 'end', render: (k) => faNum(k.out_qty) },
    { key: 'balance', header: 'مانده مقدار', kind: 'number', align: 'end', render: (k) => <b>{faNum(k.balance)}</b> },
  ];
  return <Report title={`کاردکس ${product ? product.display_name : ''}`.trim()} {...r} columns={columns} defaultSort="seq" rowKey={(k) => String(k.seq)}
    accessor={(k, key) => (key === 'date' ? k.date : (k as unknown as Record<string, unknown>)[key])}
    emptyText={product ? 'حرکتی در این بازه نیست' : 'کالا را انتخاب کنید'}
    toolbar={
      <>
        <div className="w-64"><VariantPicker tenantId={tenantId} value={product} onChange={setProduct} placeholder="انتخاب کالا" /></div>
        <WarehouseSelect warehouses={warehouses} value={wh} onChange={setWh} />
        <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
      </>
    } />;
}

// ── گردش کالا (مقداری) و گردش مقدار و کاردکس کالاها (حسابداری) ─────────

export function GoodsMovementReport({ tenantId, warehouses, categories, accounting }: {
  tenantId: string; warehouses: Warehouse[]; categories: ProductCategory[]; accounting: boolean;
}) {
  const [whs, setWhs] = useState<string[]>([]);
  const [cat, setCat] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const r = useReport<GoodsMovementRow>(() => goodsMovementAction(tenantId, {
    warehouse_ids: whs.join(',') || undefined, category_id: cat || undefined, from_date: from || undefined, to_date: to || undefined,
  }), [whs.join(','), cat, from, to]);
  const q = (key: keyof GoodsMovementRow, header: string): ServerColumn<GoodsMovementRow> =>
    ({ key, header, kind: 'number', align: 'end', render: (x) => faNum(x[key]) });
  const columns: ServerColumn<GoodsMovementRow>[] = [
    { key: 'product_code', header: 'کد', width: '6rem' },
    { key: 'product_name', header: 'نام کالا', width: '14rem' },
    { key: 'base_unit', header: 'واحد', width: '5rem' },
    q('opening_qty', 'مقدار اول دوره'), ...(accounting ? [q('opening_value', 'ارزش اول دوره')] : []),
    q('in_qty', 'ورود'), ...(accounting ? [q('in_value', 'ارزش ورود')] : []),
    q('out_qty', 'خروج'), ...(accounting ? [q('out_value', 'ارزش خروج')] : []),
    q('closing_qty', 'مقدار پایان دوره'), ...(accounting ? [q('closing_value', 'ارزش پایان دوره')] : []),
  ];
  return <Report title={accounting ? 'گردش مقدار و کاردکس کالاها' : 'گردش کالا'} {...r} columns={columns} defaultSort="product_code"
    rowKey={(x) => x.variant_id}
    toolbar={
      <>
        <WarehouseMultiFilter warehouses={warehouses} selected={whs} onChange={setWhs} />
        <CategorySelect categories={categories} value={cat} onChange={setCat} />
        <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
      </>
    } />;
}

// ── کارت حسابداری موجودی کالا (کاردکس ریالی) ───────────────────────

type AccRow = {
  seq: number; product_code: string; product_name: string; base_unit: string; date: string; type: string;
  in_qty: number | null; out_qty: number | null; unit_cost: number | null; in_value: number | null; out_value: number | null;
  balance_qty: number; balance_value: number;
};

export function AccountingKardexReport({ tenantId, warehouses, categories }: { tenantId: string; warehouses: Warehouse[]; categories: ProductCategory[] }) {
  const [whs, setWhs] = useState<string[]>([]);
  const [cat, setCat] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const r = useReport<AccRow>(async () => {
    const res = await accountingKardexAction(tenantId, {
      warehouse_ids: whs.join(',') || undefined, category_id: cat || undefined, from_date: from || undefined, to_date: to || undefined,
    });
    if (res.status === 'error') return res;
    const rows: AccRow[] = [];
    let seq = 0;
    res.data.forEach((g: AccountingKardexGroup) => {
      const base = { product_code: g.product_code, product_name: g.product_name, base_unit: g.base_unit };
      rows.push({ ...base, seq: seq++, date: '', type: 'مانده ابتدای دوره', in_qty: null, out_qty: null, unit_cost: null,
        in_value: null, out_value: null, balance_qty: Number(g.opening_qty), balance_value: Number(g.opening_value) });
      g.lines.forEach((l) => rows.push({ ...base, seq: seq++, date: l.date, type: MOVE_LABEL[l.movement_type] ?? l.movement_type,
        in_qty: num(l.in_qty) || null, out_qty: num(l.out_qty) || null, unit_cost: num(l.unit_cost),
        in_value: num(l.in_value) || null, out_value: num(l.out_value) || null,
        balance_qty: Number(l.balance_qty), balance_value: Number(l.balance_value) }));
    });
    return { status: 'success', data: rows };
  }, [whs.join(','), cat, from, to]);
  const n = (key: keyof AccRow, header: string, bold = false): ServerColumn<AccRow> =>
    ({ key, header, kind: 'number', align: 'end', render: (x) => (bold ? <b>{faNum(x[key])}</b> : faNum(x[key])) });
  const columns: ServerColumn<AccRow>[] = [
    { key: 'product_code', header: 'کد', width: '6rem' },
    { key: 'product_name', header: 'کالا', width: '12rem' },
    { key: 'date', header: 'تاریخ', kind: 'date', width: '8rem', value: (x) => (x.date ? jd(x.date) : ''), render: (x) => (x.date ? jd(x.date) : '') },
    { key: 'type', header: 'نوع حرکت', width: '9rem' },
    n('in_qty', 'مقدار ورود'), n('out_qty', 'مقدار خروج'), n('unit_cost', 'بهای واحد'),
    n('in_value', 'مبلغ ورود'), n('out_value', 'مبلغ خروج'), n('balance_qty', 'مانده مقدار', true), n('balance_value', 'مانده ریالی', true),
  ];
  return <Report title="کارت حسابداری موجودی کالا" {...r} columns={columns} defaultSort="seq" rowKey={(x) => String(x.seq)}
    accessor={(x, key) => (x as unknown as Record<string, unknown>)[key]}
    emptyText="حرکتی با این فیلترها نیست"
    toolbar={
      <>
        <WarehouseMultiFilter warehouses={warehouses} selected={whs} onChange={setWhs} />
        <CategorySelect categories={categories} value={cat} onChange={setCat} />
        <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
      </>
    } />;
}

// ── پیشنهاد سفارش خرید ────────────────────────────────────────────

export function ReorderReport({ tenantId, warehouses }: { tenantId: string; warehouses: Warehouse[] }) {
  const [wh, setWh] = useState('');
  const [lookback, setLookback] = useState('30');
  const [coverage, setCoverage] = useState('14');
  const [tick, setTick] = useState(0);
  const r = useReport<ReorderSuggestion>(() => reorderSuggestionsAction(tenantId, {
    warehouse_id: wh || undefined, lookback_days: Number(lookback) || 30, coverage_days: Number(coverage) || 14,
  }), [wh, tick]);
  // همان مقادیر backend (domain/reorder.go)
  const URG: Record<string, string> = { critical: 'فوری', warning: 'هشدار', normal: 'عادی' };
  const columns: ServerColumn<ReorderSuggestion>[] = [
    { key: 'product_code', header: 'کد', width: '6rem' },
    { key: 'product_name', header: 'کالا', width: '14rem' },
    { key: 'base_unit', header: 'واحد', width: '5rem' },
    { key: 'on_hand', header: 'موجودی', kind: 'number', align: 'end', render: (x) => faNum(x.on_hand) },
    { key: 'sold_qty', header: 'فروش دوره', kind: 'number', align: 'end', render: (x) => faNum(x.sold_qty) },
    { key: 'daily_rate', header: 'مصرف روزانه', kind: 'number', align: 'end', render: (x) => faNum(x.daily_rate) },
    { key: 'days_left', header: 'روز تا اتمام', kind: 'number', align: 'end', render: (x) => (Number(x.days_left) >= 9999 ? '—' : faNum(x.days_left)) },
    { key: 'suggested_qty', header: 'پیشنهاد سفارش', kind: 'number', align: 'end', render: (x) => <b>{faNum(x.suggested_qty)}</b> },
    { key: 'supplier_name', header: 'آخرین تأمین‌کننده', width: '10rem' },
    { key: 'urgency', header: 'فوریت', kind: 'enum', options: Object.entries(URG).map(([value, label]) => ({ value, label })), render: (x) => URG[x.urgency] ?? x.urgency },
  ];
  const inputCls = 'h-9 w-20 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
  return <Report title="پیشنهاد سفارش خرید" {...r} columns={columns} defaultSort="days_left" rowKey={(x) => x.variant_id}
    emptyText="پیشنهادی نیست"
    toolbar={
      <>
        <WarehouseSelect warehouses={warehouses} value={wh} onChange={setWh} />
        <label className="flex items-center gap-1.5 text-sm">فروش <input className={inputCls} dir="ltr" value={lookback} onChange={(e) => setLookback(e.target.value)} /> روز اخیر</label>
        <label className="flex items-center gap-1.5 text-sm">پوشش <input className={inputCls} dir="ltr" value={coverage} onChange={(e) => setCoverage(e.target.value)} /> روز</label>
        <Button type="button" variant="secondary" size="sm" iconStart={<RefreshCw size={14} />} onClick={() => setTick((t) => t + 1)}>محاسبه</Button>
        <Link href={`/tenants/${tenantId}/store/invoices/purchase/new`}><Button type="button" size="sm" iconStart={<ShoppingCart size={14} />}>ثبت فاکتور خرید</Button></Link>
      </>
    } />;
}

