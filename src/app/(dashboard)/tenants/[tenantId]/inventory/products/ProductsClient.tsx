'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, Warehouse as WarehouseIcon, X } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import {
  getProductLocationAction,
  listProductStockAction,
  setProductLocationAction,
  type ProductStockRow,
} from '@/features/inventory/actions/product_list';
import { searchProductsAction } from '@/features/inventory/actions';
import type { Product, Warehouse } from '@/types/api';

const faNum = (v: string | number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('fa-IR') : String(v);
};

type Props = { tenantId: string; warehouses: Warehouse[] };

/**
 * لیست کالاها — هر ردیف یک «کالا × انبار».
 * «همه‌ی انبارها»: ردیف‌های موجودی واقعی + کالاهای بی‌موجودی؛ انبارهای
 * انتخابی: هر کالا در هر انبار انتخابی (موجودی صفر هم).
 */
export function ProductsClient({ tenantId, warehouses }: Props) {
  const [selected, setSelected] = useState<string[]>([]); // خالی = همه
  const [refresh, setRefresh] = useState(0);
  const [locationOpen, setLocationOpen] = useState(false);
  const singleWarehouse = selected.length === 1 ? warehouses.find((w) => w.id === selected[0]) : undefined;

  const fetchPage = useCallback((p: ListParams) => listProductStockAction(tenantId, p), [tenantId]);

  const columns: ServerColumn<ProductStockRow>[] = [
    {
      key: 'code', header: 'کد', width: '6rem',
      render: (r) => <Link href={`/tenants/${tenantId}/inventory/products/${r.product_id}`} className="font-mono text-[var(--text-secondary)] hover:underline" dir="ltr">{r.code}</Link>,
    },
    {
      key: 'name', header: 'نام کالا', width: '14rem',
      render: (r) => (
        <Link href={`/tenants/${tenantId}/inventory/products/${r.product_id}`} className={`font-medium hover:underline ${r.is_active ? '' : 'opacity-50'}`}>
          {r.name}{!r.is_active && <span className="ms-2 text-[10px] text-[var(--text-tertiary)]">(غیرفعال)</span>}
        </Link>
      ),
    },
    { key: 'unit', header: 'واحد', width: '5rem' },
    { key: 'category', header: 'دسته‌بندی', width: '12rem', render: (r) => <span className="text-[var(--text-secondary)]">{r.category}</span> },
    {
      key: 'stock', header: 'موجودی', kind: 'number', align: 'end', width: '9rem',
      render: (r) => <span className={Number(r.stock) < 0 ? 'text-[var(--danger)]' : ''}>{faNum(r.stock)}</span>,
    },
    { key: 'sale_price', header: 'فی فروش', kind: 'number', align: 'end', width: '9rem', render: (r) => faNum(r.sale_price) },
    { key: 'barcode', header: 'بارکد', width: '9rem', render: (r) => <span dir="ltr" className="font-mono text-xs">{r.barcode}</span> },
    ...(singleWarehouse ? [{ key: 'location', header: 'موقعیت', width: '9rem' } as ServerColumn<ProductStockRow>] : []),
    { key: 'warehouse', header: 'انبار', width: '9rem', render: (r) => r.warehouse || <span className="text-[var(--text-tertiary)]">—</span> },
  ];

  return (
    <>
      <ServerDataTable
        columns={columns}
        fetchPage={fetchPage}
        rowKey={(r) => `${r.product_id}:${r.warehouse_id ?? '-'}`}
        defaultSort="code"
        title="لیست کالاها"
        extra={{ warehouse_ids: selected.join(','), _r: String(refresh) }}
        emptyText="کالایی یافت نشد"
        toolbar={<WarehouseFilter warehouses={warehouses} selected={selected} onChange={setSelected} />}
        footer={
          <Button type="button" variant="secondary" size="sm" iconStart={<MapPin size={14} />} onClick={() => setLocationOpen(true)}>
            موقعیت
          </Button>
        }
      />
      {locationOpen && (
        <LocationDialog
          tenantId={tenantId}
          warehouses={warehouses}
          defaultWarehouseId={singleWarehouse?.id ?? warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id ?? ''}
          onClose={() => setLocationOpen(false)}
          onSaved={() => { setLocationOpen(false); setRefresh((n) => n + 1); }}
        />
      )}
    </>
  );
}

// ── فیلتر انبار: «همه‌ی انبارها» و سپس تک‌تک انبارها، چک‌باکسی ─────────

function WarehouseFilter({ warehouses, selected, onChange }: { warehouses: Warehouse[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const label = selected.length === 0 ? 'همه‌ی انبارها'
    : selected.length === 1 ? warehouses.find((w) => w.id === selected[0])?.name ?? '۱ انبار'
    : `${selected.length.toLocaleString('fa-IR')} انبار`;
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm hover:bg-[var(--interactive-hover)]">
        <WarehouseIcon size={15} className="text-[var(--text-tertiary)]" /> انبار: <b>{label}</b> <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute start-0 top-full z-30 mt-1 w-64 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg">
          <label className="flex cursor-pointer items-center gap-2 border-b border-[var(--border-primary)] px-3 py-2 text-sm font-medium hover:bg-[var(--bg-secondary)]">
            <input type="checkbox" checked={selected.length === 0} onChange={() => onChange([])} /> همه‌ی انبارها
          </label>
          <div className="max-h-64 overflow-y-auto">
            {warehouses.map((w) => (
              <label key={w.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--bg-secondary)]">
                <input type="checkbox" checked={selected.includes(w.id)} onChange={() => toggle(w.id)} />
                <span className="min-w-0 flex-1 truncate">{w.name}</span>
                <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{w.code}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── موقعیت: انبار – کالا – موقعیت ─────────────────────────────────────

function LocationDialog({ tenantId, warehouses, defaultWarehouseId, onClose, onSaved }: {
  tenantId: string; warehouses: Warehouse[]; defaultWarehouseId: string; onClose: () => void; onSaved: () => void;
}) {
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const qid = useRef(0);

  useEffect(() => {
    if (product || query.trim().length < 1) { setResults([]); return; }
    const id = ++qid.current;
    const t = window.setTimeout(() => {
      searchProductsAction(tenantId, query.trim()).then((r) => {
        if (id === qid.current && r.status === 'success') setResults(r.data.filter((p) => p.product_type !== 'service').slice(0, 20));
      });
    }, 250);
    return () => window.clearTimeout(t);
  }, [query, product, tenantId]);

  // موقعیت فعلی کالا در این انبار
  useEffect(() => {
    if (!product || !warehouseId) return;
    getProductLocationAction(tenantId, warehouseId, product.id).then((r) => r.status === 'success' && setLocation(r.data));
  }, [product, warehouseId, tenantId]);

  const save = async () => {
    if (!warehouseId || !product) return setError('انبار و کالا را انتخاب کنید');
    setSaving(true);
    const r = await setProductLocationAction(tenantId, warehouseId, product.id, location);
    setSaving(false);
    if (r.status === 'error') setError(r.message);
    else onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-md rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="موقعیت کالا در انبار">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold"><MapPin size={17} /> موقعیت کالا در انبار</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}
          <FormField label="انبار" required htmlFor="loc_wh">
            <select id="loc_wh" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}
              className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
          <FormField label="کالا" required htmlFor="loc_product">
            {product ? (
              <div className="flex h-10 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 text-sm">
                <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{product.code}</span>
                <span className="min-w-0 flex-1 truncate">{product.name}</span>
                <button type="button" onClick={() => { setProduct(null); setLocation(''); setQuery(''); }} aria-label="تغییر کالا"><X size={15} /></button>
              </div>
            ) : (
              <div className="relative">
                <Input id="loc_product" value={query} onChange={(e) => setQuery(e.target.value)} iconStart={<Search size={14} />} autoFocus />
                {results.length > 0 && (
                  <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg">
                    {results.map((p) => (
                      <button key={p.id} type="button" onClick={() => setProduct(p)}
                        className="flex w-full items-center gap-3 px-3 py-2 text-start text-sm hover:bg-[var(--bg-secondary)]">
                        <span className="w-16 shrink-0 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{p.code}</span>
                        <span className="truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </FormField>
          <FormField label="موقعیت" htmlFor="loc_value" hint="مثل «قفسه A، ردیف ۳». خالی = حذف موقعیت">
            <Input id="loc_value" value={location} maxLength={200} onChange={(e) => setLocation(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && save()} />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
            <Button type="button" variant="primary" loading={saving} disabled={!product || !warehouseId} onClick={save}>ذخیره</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
