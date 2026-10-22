'use client';

import { useStorePath } from '@/features/store/workspace';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Alert, Button, FormField, SearchableSelect, type SearchableOption } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { searchVariantsAction } from '@/features/inventory/catalog/actions';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { listPartiesAction } from '../parties/actions';
import { listServicesAction } from '../services/actions';
import { runSalesReportAction, salesReportExcelAction, type ReportFilter, type ReportMeta, type Row } from './actions';

export type Opt = { id: string; name: string };
const sel = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
const LABEL: Record<ReportFilter, string> = { party_id: 'طرف حساب', party_type: 'نوع طرف حساب', variant_id: 'کالا', category_id: 'دسته‌بندی کالا',
  warehouse_id: 'انبار', service_id: 'خدمت', employee_id: 'کارکن' };
const PARTY_TYPES = [{ v: 'buyer_seller', l: 'خریدار / فروشنده' }, { v: 'marketer', l: 'بازاریاب' }, { v: 'employee', l: 'کارکن' }];

const num = (v: unknown, digits = 0) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n.toLocaleString('fa-IR', { maximumFractionDigits: digits }) : '';
};
// مقدار تا سه رقم اعشار؛ درصد تا دو رقم؛ مبلغ گرد
const isQty = (k: string) => /qty|quantity|times|count|unresolved/.test(k);
const isPct = (k: string) => /margin|percent/.test(k);
const fmtNum = (k: string, v: unknown) => (v === null || v === undefined ? '—' : isQty(k) ? num(v, 3) : isPct(k) ? `${num(v, 2)}٪` : num(v));

/** جست‌وجوی ناهمگام برای انتخاب شخص، کارکن، کالا یا خدمت */
function Picker({ id, label, value, onChange, search }: { id: string; label: string; value: string; onChange: (id: string, name: string) => void;
  search: (q: string) => Promise<SearchableOption[]> }) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  return (
    <SearchableSelect id={id} aria-label={label} placeholder={`همه — جست‌وجوی ${label}`} options={options} value={value || null} loading={loading} selectedLabel={selected}
      onSearch={async (q) => { const n = ++seq.current; setLoading(true); const o = await search(q); if (n === seq.current) { setOptions(o); setLoading(false); } }}
      onChange={(v, o) => { setSelected(o?.name ?? ''); onChange(v ?? '', o?.name ?? ''); }} />
  );
}

/** Drill-down هر گزارش تجمیعی ← گزارش جزئیات با همان بازه و فیلتر ردیف */
const DRILL: Record<string, (r: Row) => [string, Record<string, string>] | null> = {
  'employee-services': (r) => ['service-lines', { employee_id: String(r.employee_id) }],
  'services-performed': (r) => (r.service_id ? ['service-lines', { service_id: String(r.service_id) }] : null),
  'service-recipients': (r) => ['service-lines', { party_id: String(r.party_id) }],
  buyers: (r) => ['buyers-detail', { party_id: String(r.party_id) }],
  suppliers: (r) => ['suppliers-detail', { party_id: String(r.party_id) }],
  'sold-products': (r) => ['sold-products-detail', { variant_id: String(r.variant_id) }],
  'product-sales-volume': (r) => ['sold-products-detail', { variant_id: String(r.variant_id) }],
  'profit-summary': (r) => ['profit-detail', { variant_id: String(r.variant_id) }],
  'purchased-products': (r) => ['purchased-products-detail', { party_id: String(r.party_id), variant_id: String(r.variant_id) }],
};

function monthStart() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function SalesReport({ tenantId, meta, company, initial, warehouses, categories }: {
  tenantId: string; meta: ReportMeta; company: string; initial: Record<string, string>; warehouses: Opt[]; categories: Opt[];
}) {
  const storePath = useStorePath(tenantId);
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ from: initial.from || monthStart(), to: initial.to || todayIsoDate(), ...initial }));
  const [applied, setApplied] = useState<Record<string, string> | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, string | number | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const missing = meta.required.filter((f) => !draft[f]);
  const apply = () => { if (!missing.length && draft.from && draft.to) setApplied({ ...draft }); };
  useEffect(() => { if (!missing.length) apply(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const extra = useMemo(() => Object.fromEntries(Object.entries(applied ?? {}).filter(([, v]) => v)), [applied]);
  const fetchPage = useCallback(async (p: ListParams) => {
    const r = await runSalesReportAction(tenantId, meta.key, p);
    if ('items' in r && !p.export) setTotals(r.totals);
    return r;
  }, [tenantId, meta.key]);
  const purchase = meta.group === 'purchases';
  const drill = DRILL[meta.key];
  const columns: ServerColumn<Row>[] = meta.columns.map((c) => ({
    key: c.key, header: c.header, kind: c.kind, options: c.options, sortable: !c.no_sort, filterable: !c.no_filter, printCarry: c.total ? ('sum' as const) : undefined, align: c.kind === 'number' ? 'end' : undefined,
    value: (r: Row) => (c.kind === 'number' ? (r[c.key] === null ? null : Number(r[c.key])) : c.kind === 'date' ? formatDate(String(r[c.key] ?? ''))
      : c.kind === 'enum' ? c.options?.find((o) => o.value === r[c.key])?.label ?? String(r[c.key] ?? '') : String(r[c.key] ?? '')),
    render: (r: Row) => {
      const v = r[c.key];
      if (c.key === 'invoice_number' && r.invoice_id) {
        return <Link className="hover:underline" href={storePath(`invoices/${purchase ? 'purchase' : 'sale'}/${r.invoice_id}`)}>{num(v)}</Link>;
      }
      if (c.kind === 'number') return <span className="tabular-nums">{fmtNum(c.key, v)}</span>;
      if (c.kind === 'date') return v ? formatDate(String(v)) : '—';
      if (c.kind === 'enum') return c.options?.find((o) => o.value === v)?.label ?? String(v ?? '');
      return String(v ?? '');
    },
  }));
  if (drill) {
    columns.push({ key: '_drill', header: '', sortable: false, filterable: false, render: (r) => {
      const d = drill(r);
      if (!d) return null;
      const q = new URLSearchParams({ ...d[1], from: applied?.from ?? '', to: applied?.to ?? '' });
      return <Link className="text-xs text-[var(--color-brand-600,#4f46e5)] hover:underline" href={storePath(`sales-reports/${d[0]}?${q}`)}>جزئیات</Link>;
    } });
  }
  const summary = [`بازه: ${formatDate(applied?.from ?? draft.from)} تا ${formatDate(applied?.to ?? draft.to)}`,
    ...meta.filters.filter((f) => applied?.[f]).map((f) => `${LABEL[f]}: ${names[f] ?? (f === 'party_type' ? PARTY_TYPES.find((t) => t.v === applied?.[f])?.l : applied?.[f]?.slice(0, 8))}`)];
  const excel = () => start(async () => {
    const r = await salesReportExcelAction(tenantId, meta.key, extra);
    if (r.status === 'error') return setError(r.message);
    const bytes = Uint8Array.from(atob(r.data.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = url; a.download = r.data.filename; a.click(); URL.revokeObjectURL(url);
  });
  const set = (k: string, v: string, n?: string) => { setDraft((d) => ({ ...d, [k]: v })); if (n !== undefined) setNames((x) => ({ ...x, [k]: n })); };
  const field = (f: ReportFilter) => {
    const req = meta.required.includes(f);
    const label = LABEL[f] + (req ? ' *' : '');
    switch (f) {
      case 'party_id': return <FormField key={f} label={label} htmlFor="sr_party"><Picker id="sr_party" label="طرف حساب" value={draft.party_id ?? ''}
        onChange={(v, n) => set(f, v, n)} search={async (q) => { const r = await listPartiesAction(tenantId, { q, perPage: 20 }); return r.status === 'success' ? r.data.items.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}` })) : []; }} /></FormField>;
      case 'employee_id': return <FormField key={f} label={label} htmlFor="sr_emp"><Picker id="sr_emp" label="کارکن" value={draft.employee_id ?? ''}
        onChange={(v, n) => set(f, v, n)} search={async (q) => { const r = await listPartiesAction(tenantId, { q, type: 'employee', perPage: 20 }); return r.status === 'success' ? r.data.items.map((p) => ({ id: p.id, name: `${p.code} — ${p.name}` })) : []; }} /></FormField>;
      case 'variant_id': return <FormField key={f} label={label} htmlFor="sr_variant"><Picker id="sr_variant" label="کالا" value={draft.variant_id ?? ''}
        onChange={(v, n) => set(f, v, n)} search={async (q) => { const r = await searchVariantsAction(tenantId, q, 20); return r.status === 'success' ? r.data.map((v) => ({ id: v.variant_id, name: `${v.code} — ${v.display_name || v.name}` })) : []; }} /></FormField>;
      case 'service_id': return <FormField key={f} label={label} htmlFor="sr_service"><Picker id="sr_service" label="خدمت" value={draft.service_id ?? ''}
        onChange={(v, n) => set(f, v, n)} search={async (q) => { const r = await listServicesAction(tenantId, { page: 1, pageSize: 20, sort: 'code', dir: 'asc', filters: { 'description.contains': q } });
          return 'items' in r ? r.items.map((s) => ({ id: s.id, name: `${s.code} — ${s.description}` })) : []; }} /></FormField>;
      case 'category_id': return <FormField key={f} label={label} htmlFor="sr_cat"><select id="sr_cat" className={sel} value={draft.category_id ?? ''}
        onChange={(e) => set(f, e.target.value, categories.find((c) => c.id === e.target.value)?.name ?? '')}><option value="">همه</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>;
      case 'warehouse_id': return <FormField key={f} label={label} htmlFor="sr_wh"><select id="sr_wh" className={sel} value={draft.warehouse_id ?? ''}
        onChange={(e) => set(f, e.target.value, warehouses.find((w) => w.id === e.target.value)?.name ?? '')}><option value="">همه‌ی انبارها</option>
        {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></FormField>;
      case 'party_type': return <FormField key={f} label={label} htmlFor="sr_ptype"><select id="sr_ptype" className={sel} value={draft.party_type ?? ''}
        onChange={(e) => set(f, e.target.value)}><option value="">همه</option>{PARTY_TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</select></FormField>;
    }
  };
  const profit = meta.group === 'profit';
  const totalCols = meta.columns.filter((c) => c.total);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4 print:hidden">
        <FormField label="از تاریخ" htmlFor="sr_from" required><JalaliDateInput id="sr_from" value={draft.from} onChange={(v) => set('from', v)} /></FormField>
        <FormField label="تا تاریخ" htmlFor="sr_to" required><JalaliDateInput id="sr_to" value={draft.to} onChange={(v) => set('to', v)} /></FormField>
        {meta.filters.map(field)}
        <div className="flex items-end gap-2">
          <Button variant="primary" className="flex-1" onClick={apply} disabled={missing.length > 0 || !draft.from || !draft.to}>نمایش گزارش</Button>
          {applied && <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} loading={pending}>Excel</Button>}
        </div>
      </div>
      {missing.length > 0 && <p className="text-sm text-[var(--text-secondary)]">{missing.map((f) => LABEL[f]).join('، ')} را انتخاب کنید.</p>}
      {error && <Alert variant="danger">{error}</Alert>}
      {profit && <p className="text-xs text-[var(--text-tertiary)] print:hidden">بهای تمام‌شده فقط بهای واقعی حواله‌ی انبار همان فروش است (نه حسابداری، نه قیمت خرید یا فروش)؛ برگشت از فروش، درآمد و بهای بازگشتی همان ردیف را معکوس می‌کند.</p>}
      {profit && totals.unresolved !== undefined && totals.unresolved !== null && (
        <Alert variant="warning">{num(totals.unresolved)} ردیف هنوز سند انبار قطعی ندارد؛ بهای آن‌ها نامعلوم است و سود کل و حاشیه‌ی سود محاسبه نشد.</Alert>
      )}
      {applied && (
        <>
          <div className="mb-2 hidden border-b border-black pb-2 text-center print:block">
            <div className="text-xs">{company}</div><div className="text-base font-bold">{meta.title}</div>
            <div className="text-xs">{summary.join(' — ')}</div><div className="text-xs">تاریخ تهیه: {new Date().toLocaleString('fa-IR')}</div>
          </div>
          <div className="text-xs text-[var(--text-secondary)] print:hidden">{summary.join(' — ')}</div>
          <ServerDataTable key={JSON.stringify(extra)} columns={columns} fetchPage={fetchPage} rowKey={(r) => String(r.line_id ?? r.id ?? r.variant_id ?? r.party_id ?? r.service_id ?? r.employee_id ?? JSON.stringify(r))}
            defaultSort={meta.default_sort} defaultDir={meta.desc ? 'desc' : 'asc'} extra={extra} title={meta.title} printMeta={[summary[0], summary.slice(1).join(' — '), '']} emptyText="در بازه‌ی انتخاب‌شده موردی یافت نشد."
            footer={<div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {totalCols.map((c) => <span key={c.key}>{c.header}: <b className="tabular-nums">{fmtNum(c.key, totals[c.key])}</b></span>)}
              {profit && totals.margin !== undefined && <span>حاشیه‌ی سود کل: <b>{totals.margin === null ? '—' : `${num(totals.margin, 2)}٪`}</b></span>}
            </div>} />
        </>
      )}
    </div>
  );
}
