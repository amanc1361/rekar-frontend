'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, FormField, Input, SearchableSelect, type SearchableOption } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { searchVariantsAction } from '@/features/inventory/catalog/actions';
import { formatDate } from '@/lib/utils/format';
import type { Filters, Option } from './types';

/** مبلغ (ریال، گرد به عدد صحیح) */
export const amount = (v: string | number | null | undefined) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? Math.round(n).toLocaleString('fa-IR') : '۰';
};
/** مقدار (تا سه رقم اعشار) */
export const qty = (v: string | number | null | undefined) => Number(v ?? 0).toLocaleString('fa-IR', { maximumFractionDigits: 3 });
/** فی (تا دو رقم اعشار) */
export const fi = (v: string | number | null | undefined) => Number(v ?? 0).toLocaleString('fa-IR', { maximumFractionDigits: 2 });
export const blank = (v: string | number | null | undefined) => !Number(v ?? 0);

export function downloadXlsx(data: string, filename: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" aria-label="بستن" onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="p-5 text-sm">{children}</div>
      </div>
    </div>
  );
}

function VariantPicker({ tenantId, value, onChange }: { tenantId: string; value: string; onChange: (id: string, label: string) => void }) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = async (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    const r = await searchVariantsAction(tenantId, q, 20);
    if (n !== seq.current) return;
    setLoading(false);
    if (r.status === 'success') setOptions(r.data.map((v) => ({ id: v.variant_id, name: `${v.code} — ${v.display_name || v.name}` })));
  };
  return (
    <SearchableSelect id="ar_variant" aria-label="کالا" placeholder="همه‌ی کالاها — جست‌وجوی کد یا نام" options={options} value={value || null} loading={loading}
      selectedLabel={label} onSearch={search} onChange={(id, o) => { setLabel(o?.name ?? ''); onChange(id ?? '', o?.name ?? ''); }} />
  );
}

const sel = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

/** فیلترهای مشترک چهار گزارش (همه‌ی محاسبه‌ها در Backend) */
export function FilterBar({ tenantId, value, onApply, warehouses, categories, types, pending }: {
  tenantId: string; value: Filters; onApply: (f: Filters, variantLabel: string) => void; warehouses: Option[]; categories: Option[];
  types: (Option & { group: string })[]; pending: boolean;
}) {
  const [f, setF] = useState(value);
  const [variantLabel, setVariantLabel] = useState('');
  const set = (patch: Partial<Filters>) => setF((x) => ({ ...x, ...patch }));
  return (
    <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4 print:hidden">
      <FormField label="از تاریخ" htmlFor="ar_from" required><JalaliDateInput id="ar_from" value={f.from} onChange={(v) => set({ from: v })} /></FormField>
      <FormField label="تا تاریخ" htmlFor="ar_to" required><JalaliDateInput id="ar_to" value={f.to} onChange={(v) => set({ to: v })} /></FormField>
      <FormField label="انبار" htmlFor="ar_wh">
        <select id="ar_wh" value={f.warehouse_id} onChange={(e) => set({ warehouse_id: e.target.value })} className={sel}>
          <option value="">همه‌ی انبارها</option>
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </FormField>
      <FormField label="کالا / گونه" htmlFor="ar_variant">
        <VariantPicker tenantId={tenantId} value={f.variant_id} onChange={(id, l) => { set({ variant_id: id }); setVariantLabel(l); }} />
      </FormField>
      <FormField label="دسته‌بندی کالا (با زیرگروه‌ها)" htmlFor="ar_cat">
        <select id="ar_cat" value={f.category_id} onChange={(e) => set({ category_id: e.target.value })} className={sel}>
          <option value="">همه‌ی دسته‌ها</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </FormField>
      <FormField label="نوع عملیات انبار" htmlFor="ar_type">
        <select id="ar_type" value={f.type_id} onChange={(e) => set({ type_id: e.target.value })} className={sel}>
          <option value="">همه‌ی عملیات</option>
          {['receipt', 'issue'].map((g) => (
            <optgroup key={g} label={g === 'receipt' ? 'رسیدها' : 'حواله‌ها'}>
              {types.filter((t) => t.group === g).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </optgroup>
          ))}
        </select>
      </FormField>
      <FormField label="کد، نام یا بارکد کالا" htmlFor="ar_q"><Input id="ar_q" value={f.q} onChange={(e) => set({ q: e.target.value })} /></FormField>
      <div className="flex items-end">
        <Button variant="primary" className="w-full" loading={pending} disabled={!f.from || !f.to} onClick={() => onApply(f, variantLabel)}>نمایش گزارش</Button>
      </div>
    </div>
  );
}

/** خلاصه‌ی فیلترهای اعمال‌شده (روی صفحه و در چاپ) */
export function filterSummary(f: Filters, o: { warehouses: Option[]; categories: Option[]; types: Option[]; variantLabel: string }): string[] {
  const wh = f.warehouse_id ? o.warehouses.find((w) => w.id === f.warehouse_id)?.name ?? '' : 'همه‌ی انبارها';
  const out = [`بازه: ${formatDate(f.from)} تا ${formatDate(f.to)}`, `انبار: ${wh}`];
  if (f.variant_id) out.push(`کالا: ${o.variantLabel}`);
  if (f.category_id) out.push(`دسته‌بندی: ${o.categories.find((c) => c.id === f.category_id)?.name ?? ''}`);
  if (f.type_id) out.push(`نوع عملیات: ${o.types.find((t) => t.id === f.type_id)?.name ?? ''}`);
  if (f.q) out.push(`جست‌وجو: ${f.q}`);
  return out;
}

/** سربرگ چاپ: نام شرکت، نام گزارش، روش، فیلترها، تاریخ تهیه */
export function PrintHeader({ company, title, method, lines }: { company: string; title: string; method: string; lines: string[] }) {
  return (
    <div className="mb-3 hidden border-b border-black pb-2 text-center print:block">
      <div className="text-xs">{company}</div>
      <div className="text-base font-bold">{title}</div>
      <div className="text-xs">روش ارزش‌گذاری: {method} — {lines.join(' — ')}</div>
      <div className="text-xs">تاریخ تهیه: {new Date().toLocaleString('fa-IR')}</div>
    </div>
  );
}
