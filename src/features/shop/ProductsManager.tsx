'use client';

// کالاهای فروشگاه آنلاین: فهرست‌شدن، ویژه، محتوای فروشگاهی؛ هشدار بی‌قیمت/ناموجود

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Search, Star, X } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { bulkListAction, saveListingAction, shopProductsAction, type Listing, type ShopProduct } from './actions';

const fa = (v: string | number) => Math.round(Number(v || 0)).toLocaleString('fa-IR');
const listingOf = (p: ShopProduct): Listing => ({ is_listed: p.is_listed, is_featured: p.is_featured, online_title: p.online_title,
  online_short_desc: p.online_short_desc, online_description: p.online_description, sort_order: p.sort_order, online_brand:p.online_brand || "" });

export function ProductsManager({ tenantId, canEdit, warehouseSet }: { tenantId: string; canEdit: boolean; warehouseSet: boolean }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: ShopProduct[]; total: number } | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ShopProduct | null>(null);
  const load = useCallback(async () => {
    const r = await shopProductsAction(tenantId, q, tab, page);
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
  }, [tenantId, q, tab, page]);
  useEffect(() => { const t = window.setTimeout(load, 250); return () => window.clearTimeout(t); }, [load]);
  // به‌روزرسانی خوش‌بینانه: کلید/ستاره فوراً تغییر می‌کند؛ اگر ذخیره شکست بخورد به حالت سرور برمی‌گردد
  const save = async (p: ShopProduct, patch: Partial<Listing>) => {
    setError(null);
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) } : d));
    const r = await saveListingAction(tenantId, p.id, { ...listingOf(p), ...patch });
    if (r.status === 'error') setError(r.message);
    await load();
  };
  const bulk = async (listed: boolean) => {
    const r = await bulkListAction(tenantId, [...sel], listed);
    if (r.status === 'error') return setError(r.message);
    setSel(new Set()); await load();
  };
  const pages = data ? Math.ceil(data.total / 50) : 0;
  return (
    <div className="space-y-3">
      {!warehouseSet && <Alert variant="warning">انبار فروشگاه در «تنظیمات ← فروش و پرداخت» انتخاب نشده؛ موجودی کالاها صفر نشان داده می‌شود و فروشگاه نمایش داده نمی‌شود.</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="flex gap-1">
          {([['all', 'همه'], ['listed', 'در فروشگاه'], ['unlisted', 'خارج از فروشگاه']] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setPage(1); setSel(new Set()); }}
              className={`h-9 rounded-md px-3 text-sm ${tab === k ? 'bg-[var(--color-brand-500,#3b82f6)] font-semibold text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'}`}>{l}</button>
          ))}
        </div>
        <div className="flex h-9 flex-1 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2">
          <Search size={15} className="text-[var(--text-tertiary)]" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="نام یا کد کالا…" aria-label="جست‌وجوی کالا" className="flex-1 bg-transparent text-sm outline-none" />
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {canEdit && sel.size > 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-secondary)] p-2 text-sm">
          <span>{fa(sel.size)} کالا انتخاب شد</span>
          <Button size="sm" onClick={() => bulk(true)}>افزودن به فروشگاه</Button>
          <Button size="sm" variant="outline" onClick={() => bulk(false)}>حذف از فروشگاه</Button>
          <button onClick={() => setSel(new Set())} className="ms-auto text-xs text-[var(--text-secondary)]">لغو انتخاب</button>
        </div>
      )}
      <Card><CardContent className="p-0">
        {!data ? <p className="p-6 text-sm text-[var(--text-tertiary)]">در حال بارگذاری…</p> : data.items.length === 0 ? <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">کالایی نیست</p> : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]"><tr>
              {canEdit && <th className="w-8 p-3"><input type="checkbox" aria-label="انتخاب همه" checked={data.items.every((p) => sel.has(p.id))}
                onChange={(e) => setSel(e.target.checked ? new Set(data.items.map((p) => p.id)) : new Set())} /></th>}
              <th className="p-3 text-start">کالا</th><th className="p-3 text-start">قیمت در فروشگاه</th><th className="p-3 text-start">موجودی قابل فروش</th>
              <th className="p-3 text-center">در فروشگاه</th><th className="p-3 text-center">ویژه</th>{canEdit && <th className="w-10 p-3" />}
            </tr></thead>
            <tbody>{data.items.map((p) => {
              const noPrice = !p.min_price || Number(p.min_price) <= 0;
              const noStock = Number(p.available) <= 0;
              return (
                <tr key={p.id} className="border-t border-[var(--border-secondary)]">
                  {canEdit && <td className="p-3"><input type="checkbox" aria-label={`انتخاب ${p.name}`} checked={sel.has(p.id)}
                    onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(p.id); else n.delete(p.id); setSel(n); }} /></td>}
                  <td className="p-3"><div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-[var(--bg-secondary)]">{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
                    <div><div className="font-medium">{p.online_title || p.name}</div><div className="text-xs text-[var(--text-tertiary)]">{p.code}{p.category && ` · ${p.category}`}{p.variants > 1 && ` · ${fa(p.variants)} گونه`}</div></div>
                  </div></td>
                  <td className="p-3">{noPrice ? <Badge size="sm" variant="warning">بدون قیمت</Badge> : <span className="tabular-nums">{p.variants > 1 && 'از '}{fa(p.min_price!)}</span>}</td>
                  <td className="p-3">{noStock ? <Badge size="sm" variant="danger">ناموجود</Badge> : <span className="tabular-nums">{Number(p.available).toLocaleString('fa-IR')}</span>}</td>
                  <td className="p-3 text-center"><input type="checkbox" role="switch" aria-label={`${p.name} در فروشگاه`} disabled={!canEdit} checked={p.is_listed}
                    onChange={(e) => save(p, { is_listed: e.target.checked })} className="h-4 w-4" /></td>
                  <td className="p-3 text-center"><button disabled={!canEdit} aria-label={`ویژه ${p.name}`} aria-pressed={p.is_featured} onClick={() => save(p, { is_featured: !p.is_featured })}
                    className="disabled:opacity-40"><Star size={16} className={p.is_featured ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-tertiary)]'} /></button></td>
                  {canEdit && <td className="p-3"><button aria-label={`ویرایش ${p.name}`} onClick={() => setEditing(p)} className="rounded p-1 hover:bg-[var(--interactive-hover)]"><Pencil size={14} /></button></td>}
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </CardContent></Card>
      {pages > 1 && <div className="flex justify-center gap-1">{Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button key={n} onClick={() => setPage(n)} aria-current={n === page ? 'page' : undefined} className={`h-8 min-w-8 rounded px-2 text-sm ${n === page ? 'bg-[var(--color-brand-500,#3b82f6)] text-white' : 'bg-[var(--bg-secondary)]'}`}>{n.toLocaleString('fa-IR')}</button>
      ))}</div>}
      {editing && <EditDialog p={editing} onClose={() => setEditing(null)} onSave={async (v) => { await save(editing, v); setEditing(null); }} />}
    </div>
  );
}

function EditDialog({ p, onClose, onSave }: { p: ShopProduct; onClose: () => void; onSave: (v: Listing) => Promise<void> }) {
  const [v, setV] = useState(listingOf(p));
  const [busy, setBusy] = useState(false);
  const inp = 'w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label="ویرایش کالا در فروشگاه">
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="text-sm font-semibold">«{p.name}» در فروشگاه</h2>
          <button onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-3 p-5 text-sm">
          <label className="block space-y-1"><span className="text-xs text-[var(--text-secondary)]">عنوان در فروشگاه (خالی = نام کالا)</span>
            <input value={v.online_title} onChange={(e) => setV({ ...v, online_title: e.target.value })} placeholder={p.name} className={`${inp} h-10`} /></label>
          <label className="block space-y-1"><span>برند</span><input value={v.online_brand || ""} maxLength={100} onChange={(e)=>setV({...v,online_brand:e.target.value})} className={`${inp} h-10`} /></label>
 <label className="block space-y-1"><span className="text-xs text-[var(--text-secondary)]">توضیح کوتاه (زیر عنوان در فهرست)</span>
            <input value={v.online_short_desc} onChange={(e) => setV({ ...v, online_short_desc: e.target.value })} className={`${inp} h-10`} /></label>
          <label className="block space-y-1"><span className="text-xs text-[var(--text-secondary)]">توضیحات کامل (صفحه‌ی کالا؛ خالی = توضیح کالا)</span>
            <textarea value={v.online_description} onChange={(e) => setV({ ...v, online_description: e.target.value })} rows={5} className={`${inp} py-2`} /></label>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2"><span className="text-xs text-[var(--text-secondary)]">ترتیب نمایش</span>
              <input type="number" value={v.sort_order} onChange={(e) => setV({ ...v, sort_order: Number(e.target.value) })} aria-label="ترتیب نمایش" className={`${inp} h-9 w-20`} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={v.is_listed} onChange={(e) => setV({ ...v, is_listed: e.target.checked })} /> در فروشگاه</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={v.is_featured} onChange={(e) => setV({ ...v, is_featured: e.target.checked })} /> ویژه</label>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">قیمت از فهرست قیمت فروشگاه، تصویرها از تصویرهای کالا و موجودی از انبار فروشگاه خوانده می‌شود.</p>
          <div className="flex justify-end gap-2 border-t border-[var(--border-secondary)] pt-3">
            <Button variant="ghost" onClick={onClose}>انصراف</Button>
            <Button loading={busy} onClick={async () => { setBusy(true); await onSave(v); setBusy(false); }}>ذخیره</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
