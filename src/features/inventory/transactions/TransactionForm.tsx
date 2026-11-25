'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { VariantPicker } from '@/features/inventory/components/VariantPicker';
import { getProductDetailAction, getVariantAction } from '@/features/inventory/catalog/actions';
import type { SpecificationDefinition, SpecificationValues, VariantInfo } from '@/features/inventory/catalog/types';
import type { Tafsili, Warehouse } from '@/types/api';
import type { CostCenter } from '@/features/accounting/api';
import type { FiscalYearAccounting } from '@/types/api';
import { availableBatchesAction, createTransactionAction, finalizeTransactionAction, updateTransactionAction } from './actions';
import { CounterpartyPicker } from './CounterpartyPicker';
import type { AvailableBatch, Direction, SaveTransactionRequest, Transaction, TransactionType } from './types';
import { DIRECTION_LABEL } from './types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

// ═══════════════════════════════════════════════════════════════════════
// فرم رسید و حواله — یک فرم برای هر دو جهت، ساخت و ویرایش پیش‌نویس.
// جمع‌ها و بهای حواله را backend محاسبه می‌کند؛ جمع فرم فقط پیش‌نمایش است.
// ═══════════════════════════════════════════════════════════════════════

const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٬,]/g, '').trim();
const num = (s: string) => Number(toLatin(s)) || 0;
const fmt = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 4 });

type UnitOpt = { unit_id: string; unit_name: string; factor: number; is_base: boolean };

type Line = {
  key: string;
  variant: VariantInfo | null;
  units: UnitOpt[];
  unit_id: string;
  quantity: string;
  unit_cost: string;
  batch_number: string;
  production_date: string;
  expiration_date: string;
  batch_id: string;
  batches: AvailableBatch[];
  serials: string;
  description: string;
  receiptSpecifications: SpecificationDefinition[];
  receiptSpecificationValues: SpecificationValues;
};

let seq = 0;
const blank = (): Line => ({ key: `l${++seq}`, variant: null, units: [], unit_id: '', quantity: '', unit_cost: '', batch_number: '',
  production_date: '', expiration_date: '', batch_id: '', batches: [], serials: '', description: '', receiptSpecifications: [], receiptSpecificationValues: {} });

const selectCls = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';
const cellCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm tabular-nums outline-none focus:border-[var(--color-brand-500)]';

type Props = {
  tenantId: string;
  direction: Direction;
  types: TransactionType[];
  warehouses: Warehouse[];
  projects: Tafsili[];
  costCenters: CostCenter[];
  existing?: Transaction | null;
  /** دوره مالی فعال (سوییچر بالای صفحه)؛ تاریخ برگه باید در محدوده‌اش باشد */
  fiscalYear: FiscalYearAccounting | null;
  /** مسیر ساده‌ی عملیات مشخص؛ نوع سند را از قبل انتخاب و ثابت می‌کند. */
  presetTypeCode?: string;
};

export function TransactionForm({ tenantId, direction, types, warehouses, projects, costCenters, existing, fiscalYear, presetTypeCode }: Props) {
  const router = useRouter();
  const receipt = direction === 'receipt';
  const presetType = presetTypeCode ? types.find((t) => t.code === presetTypeCode) : undefined;
  const transfer = presetTypeCode === 'INV_I_TRANSFER' && presetType?.requires_destination_warehouse;
  const [typeId, setTypeId] = useState(existing?.transaction_type_id ?? presetType?.id ?? types[0]?.id ?? '');
  const [warehouseId, setWarehouseId] = useState(existing?.warehouse_id ?? (warehouses.find((w) => w.is_default) ?? warehouses[0])?.id ?? '');
  const [destId, setDestId] = useState(existing?.destination_warehouse_id ?? '');
  // تاریخ پیش‌فرض: امروز اگر در دوره مالی فعال است، وگرنه آغاز دوره
  const [date, setDate] = useState(() => {
    if (existing?.document_date) return existing.document_date;
    const today = new Date().toISOString().slice(0, 10);
    if (!fiscalYear || (today >= fiscalYear.start_date && today <= fiscalYear.end_date)) return today;
    return fiscalYear.start_date;
  });
  const fyOpen = !!fiscalYear && fiscalYear.status === 'open';
  const dateInFY = !!fiscalYear && date >= fiscalYear.start_date && date <= fiscalYear.end_date;
  const [description, setDescription] = useState(existing?.description ?? '');
  const [counterpartyId, setCounterpartyId] = useState<string | null>(existing?.counterparty_detail_id ?? null);
  const [projectId, setProjectId] = useState(existing?.project_detail_id ?? '');
  const [costCenterId, setCostCenterId] = useState(existing?.cost_center_id ?? '');
  const [lines, setLines] = useState<Line[]>(() => [blank()]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const unitCache = useRef(new Map<string, UnitOpt[]>());
  const specificationCache = useRef(new Map<string, SpecificationDefinition[]>());
  const type = types.find((t) => t.id === typeId);
  const finalized = existing?.status === 'finalized';

  const unitsFor = async (productId: string): Promise<UnitOpt[]> => {
    const hit = unitCache.current.get(productId);
    if (hit) return hit;
    const r = await getProductDetailAction(tenantId, productId);
    const units = r.status === 'success'
      ? r.data.units.filter((u) => u.is_active || u.is_base).map((u) => ({ unit_id: u.unit_id, unit_name: u.unit_name, factor: Number(u.conversion_factor), is_base: u.is_base }))
      : [];
    unitCache.current.set(productId, units);
    return units;
  };
  const batchesFor = async (variantId: string) => {
    if (receipt || !warehouseId) return [];
    const r = await availableBatchesAction(tenantId, variantId, warehouseId);
    return r.status === 'success' ? r.data : [];
  };
  const receiptSpecificationsFor = async (productId: string) => {
    const hit = specificationCache.current.get(productId);
    if (hit) return hit;
    const result = await getProductDetailAction(tenantId, productId);
    const definitions = result.status === 'success' ? (result.data.specification_definitions ?? []).filter((definition) => definition.scope === 'receipt') : [];
    specificationCache.current.set(productId, definitions);
    return definitions;
  };

  // ویرایش پیش‌نویس: ردیف‌ها با اطلاعات گونه و واحدها (یک درخواست برای هر گونه‌ی متمایز)
  useEffect(() => {
    if (!existing?.lines?.length) return;
    let alive = true;
    (async () => {
      const out: Line[] = [];
      for (const l of existing.lines!) {
        const v = await getVariantAction(tenantId, l.variant_id);
        const variant = v.status === 'success' ? v.data : null;
        out.push({ ...blank(), variant, units: variant ? await unitsFor(variant.product_id) : [], unit_id: l.unit_id,
          quantity: l.quantity, unit_cost: l.unit_cost ?? '', batch_number: l.batch_number, production_date: l.production_date ?? '',
          expiration_date: l.expiration_date ?? '', batch_id: l.batch_id ?? '', batches: variant ? await batchesFor(variant.variant_id) : [],
          serials: l.serials.join('\n'), description: l.description,
          receiptSpecifications: l.receipt_specification_definitions ?? (variant ? await receiptSpecificationsFor(variant.product_id) : []),
          receiptSpecificationValues: l.receipt_specification_values ?? {} });
      }
      if (alive) setLines(out);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  const update = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const pickVariant = async (key: string, v: VariantInfo | null) => {
    if (!v) return update(key, { variant: null, units: [], unit_id: '', batches: [] });
    const [units, batches, receiptSpecifications] = await Promise.all([unitsFor(v.product_id), batchesFor(v.variant_id), receiptSpecificationsFor(v.product_id)]);
    update(key, { variant: v, units, unit_id: units.find((u) => u.is_base)?.unit_id ?? units[0]?.unit_id ?? '', batches, batch_id: '', receiptSpecifications, receiptSpecificationValues: {} });
  };

  const totals = useMemo(() => lines.reduce((acc, l) => {
    const f = l.units.find((u) => u.unit_id === l.unit_id)?.factor ?? 1;
    return { qty: acc.qty + num(l.quantity) * f, cost: acc.cost + (receipt ? num(l.quantity) * num(l.unit_cost) : 0) };
  }, { qty: 0, cost: 0 }), [lines, receipt]);

  const body = (): SaveTransactionRequest => ({
    fiscal_year_id: fiscalYear?.id ?? '',
    transaction_type_id: typeId, warehouse_id: warehouseId, document_date: date, description: description.trim(),
    destination_warehouse_id: type?.requires_destination_warehouse ? destId || null : null,
    counterparty_detail_id: type?.requires_counterparty ? counterpartyId : null,
    project_detail_id: type?.requires_project ? projectId || null : null,
    cost_center_id: type?.requires_cost_center ? costCenterId || null : null,
    lines: lines.filter((l) => l.variant).map((l) => ({
      variant_id: l.variant!.variant_id, unit_id: l.unit_id || null, quantity: toLatin(l.quantity), unit_cost: receipt ? toLatin(l.unit_cost) || '0' : '0',
      batch_number: l.variant!.tracking_type === 'batch' && receipt ? l.batch_number.trim() : '',
      production_date: receipt && l.production_date ? l.production_date : null, expiration_date: receipt && l.expiration_date ? l.expiration_date : null,
      batch_id: l.variant!.tracking_type === 'batch' && !receipt ? l.batch_id || null : null,
      serials: l.variant!.tracking_type === 'serial' ? l.serials.split(/[\n,،]/).map((s) => s.trim()).filter(Boolean) : [],
      description: l.description.trim(),
      receipt_specification_values: receipt ? l.receiptSpecificationValues : {},
      receipt_specification_definitions: receipt ? l.receiptSpecifications : [],
    })),
  });

  const save = (finalize: boolean) => start(async () => {
    setError(null);
    if (!fyOpen) return setError('دوره مالی فعالِ باز انتخاب نشده است؛ از سوییچر بالای صفحه یک دوره مالی باز انتخاب کنید.');
    if (!dateInFY) return setError(`تاریخ برگه در محدوده‌ی دوره مالی فعال (${fiscalYear!.name}) نیست.`);
    const missingReceiptSpecification = receipt && lines.flatMap((line) => line.receiptSpecifications.filter((definition) => definition.required && !line.receiptSpecificationValues[definition.id]?.trim()).map((definition) => definition.label))[0];
    if (missingReceiptSpecification) return setError(`مقدار مشخصه «${missingReceiptSpecification}» هنگام ورود کالا الزامی است.`);
    const r = existing ? await updateTransactionAction(tenantId, existing.id, body()) : await createTransactionAction(tenantId, body());
    if (r.status === 'error') return setError(r.message);
    if (finalize) {
      const f = await finalizeTransactionAction(tenantId, r.data.id);
      if (f.status === 'error') {
        // پیش‌نویس ذخیره شد ولی قطعی نشد (هیچ اثری روی موجودی و حسابداری نماند)
        router.push(`/tenants/${tenantId}/inventory/documents/${r.data.id}?finalize_error=${encodeURIComponent(f.message)}`);
        return;
      }
    }
    router.push(`/tenants/${tenantId}/inventory/documents/${r.data.id}`);
  });

  const anyBatch = lines.some((l) => l.variant?.tracking_type === 'batch');
  const anySerial = lines.some((l) => l.variant?.tracking_type === 'serial');

  return (
    <div className="space-y-5 pb-24">
      {error && <Alert variant="danger">{error}</Alert>}
      {finalized && (
        <Alert variant="warning">
          این سند قطعی است. با ذخیره، اثر قبلی آن روی موجودی برگردانده و سند با مقادیر جدید دوباره قطعی می‌شود؛ سند حسابداری‌اش هم با همان شماره ثبت مجدد می‌شود.
          اگر سند حسابداری دائم شده باشد، ویرایش ممکن نیست.
        </Alert>
      )}
      {transfer && (
        <Alert variant="info">
          کالا با ثبت نهایی از انبار مبدأ خارج و رسید متناظر آن به‌صورت خودکار در انبار مقصد ثبت می‌شود.
        </Alert>
      )}
      <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-5 md:grid-cols-4">
        {transfer ? (
          <FormField label="نوع عملیات">
            <Input value="انتقال بین انبارها" disabled />
          </FormField>
        ) : (
          <FormField label={`نوع ${DIRECTION_LABEL[direction]}`} required htmlFor="t_type">
            <select id="t_type" className={selectCls} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
              {types.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </FormField>
        )}
        <FormField label={type?.requires_destination_warehouse ? 'انبار مبدأ' : 'انبار'} required htmlFor="t_wh">
          <select id="t_wh" className={selectCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.filter((w) => w.is_active).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </FormField>
        {type?.requires_destination_warehouse && (
          <FormField label="انبار مقصد" required htmlFor="t_dest">
            <select id="t_dest" className={selectCls} value={destId} onChange={(e) => setDestId(e.target.value)}>
              <option value="">— انتخاب —</option>
              {warehouses.filter((w) => w.is_active && w.id !== warehouseId).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
        )}
        <FormField label="تاریخ" required htmlFor="t_date">
          <JalaliDateInput id="t_date" value={date} onChange={(isoDate) => setDate(isoDate)} min={fiscalYear?.start_date} max={fiscalYear?.end_date} required error={!!date && !dateInFY} />
        </FormField>
        <FormField label="شماره" hint="پس از ذخیره خودکار">
          <Input value={existing ? String(existing.transaction_number) : '—'} disabled dir="ltr" />
        </FormField>
        {type?.requires_counterparty && (
          <div className="md:col-span-2">
            <FormField label="طرف مقابل" required>
              <CounterpartyPicker tenantId={tenantId} value={counterpartyId} label={existing?.counterparty_name} onChange={setCounterpartyId} />
            </FormField>
          </div>
        )}
        {type?.requires_project && (
          <FormField label="پروژه" required htmlFor="t_prj">
            <select id="t_prj" className={selectCls} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">— انتخاب پروژه —</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </FormField>
        )}
        {type?.requires_cost_center && (
          <FormField label="مرکز هزینه" required htmlFor="t_cc">
            <select id="t_cc" className={selectCls} value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)}>
              <option value="">— انتخاب مرکز هزینه —</option>
              {(['non_production', 'production', 'service'] as const).map((g) => {
                const list = costCenters.filter((c) => c.center_type === g && c.is_active);
                return list.length ? (
                  <optgroup key={g} label={{ non_production: 'غیرتولیدی', production: 'تولیدی', service: 'خدماتی' }[g]}>
                    {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                ) : null;
              })}
            </select>
          </FormField>
        )}
        <FormField label="شرح" htmlFor="t_desc" className="md:col-span-4">
          <Input id="t_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
      </section>

      <section className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className="w-8 px-2 py-2">#</th>
              <th className="px-2 py-2 text-start font-medium">کالا</th>
              <th className="w-32 px-2 py-2 text-start font-medium">واحد</th>
              <th className="w-28 px-2 py-2 text-start font-medium">مقدار</th>
              {receipt && <th className="w-36 px-2 py-2 text-start font-medium">بهای واحد</th>}
              <th className="w-36 px-2 py-2 text-start font-medium">مبلغ</th>
              {anyBatch && <th className="w-56 px-2 py-2 text-start font-medium">بچ</th>}
              {anySerial && <th className="w-48 px-2 py-2 text-start font-medium">شماره سریال‌ها</th>}
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const unit = l.units.find((u) => u.unit_id === l.unit_id);
              const base = l.units.find((u) => u.is_base);
              const amount = receipt ? num(l.quantity) * num(l.unit_cost) : 0;
              return (
                <tr key={l.key} className="border-t border-[var(--border-primary)] align-top">
                  <td className="px-2 py-2 text-center text-xs text-[var(--text-tertiary)]">{fmt(i + 1)}</td>
                  <td className="px-2 py-1.5">
                    <VariantPicker tenantId={tenantId} value={l.variant} onChange={(v) => pickVariant(l.key, v)} />
                    {receipt && l.receiptSpecifications.length > 0 && (
                      <div className="mt-2 grid gap-2 rounded-md bg-[var(--bg-secondary)] p-2 sm:grid-cols-2">
                        {l.receiptSpecifications.map((definition) => (
                          <label key={definition.id} className="space-y-1 text-xs">
                            <span className="block text-[var(--text-secondary)]">{definition.label}{definition.required ? ' *' : ''}{definition.unit ? ` (${definition.unit})` : ''}</span>
                            {definition.kind === 'select' ? (
                              <select className={cellCls} value={l.receiptSpecificationValues[definition.id] ?? ''}
                                onChange={(e) => update(l.key, { receiptSpecificationValues: { ...l.receiptSpecificationValues, [definition.id]: e.target.value } })}>
                                <option value="">— انتخاب —</option>{definition.options.map((option) => <option key={option} value={option}>{option}</option>)}
                              </select>
                            ) : definition.kind === 'boolean' ? (
                              <select className={cellCls} value={l.receiptSpecificationValues[definition.id] ?? ''}
                                onChange={(e) => update(l.key, { receiptSpecificationValues: { ...l.receiptSpecificationValues, [definition.id]: e.target.value } })}>
                                <option value="">— انتخاب —</option><option value="true">بله</option><option value="false">خیر</option>
                              </select>
                            ) : definition.kind === 'date' ? (
                              <JalaliDateInput aria-label={definition.label} required={definition.required}
                                value={l.receiptSpecificationValues[definition.id] ?? ''}
                                onChange={(date) => update(l.key, { receiptSpecificationValues: { ...l.receiptSpecificationValues, [definition.id]: date } })} />
                            ) : (
                              <input className={cellCls} type={definition.kind === 'number' ? 'number' : 'text'}
                                value={l.receiptSpecificationValues[definition.id] ?? ''}
                                onChange={(e) => update(l.key, { receiptSpecificationValues: { ...l.receiptSpecificationValues, [definition.id]: e.target.value } })} />
                            )}
                          </label>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <select className={cellCls} value={l.unit_id} disabled={!l.variant} onChange={(e) => update(l.key, { unit_id: e.target.value })}>
                      {l.units.map((u) => <option key={u.unit_id} value={u.unit_id}>{u.unit_name}{u.is_base ? '' : ` (${fmt(u.factor)})`}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input className={cellCls} dir="ltr" inputMode="decimal" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} />
                    {unit && !unit.is_base && num(l.quantity) > 0 && (
                      <p className="mt-0.5 text-[10px] text-[var(--text-tertiary)]">= {fmt(num(l.quantity) * unit.factor)} {base?.unit_name}</p>
                    )}
                  </td>
                  {receipt && (
                    <td className="px-2 py-1.5">
                      <MoneyInput className={cellCls} value={l.unit_cost} placeholder={unit ? `هر ${unit.unit_name}` : ''}
                        onChange={(value) => update(l.key, { unit_cost: value })} />
                    </td>
                  )}
                  <td className="px-2 py-2 tabular-nums">{receipt ? (amount ? fmt(amount) : '—') : <span className="text-xs text-[var(--text-tertiary)]">به بهای میانگین</span>}</td>
                  {anyBatch && (
                    <td className="px-2 py-1.5">
                      {l.variant?.tracking_type === 'batch' && (receipt ? (
                        <div className="space-y-1">
                          <input className={cellCls} dir="ltr" placeholder="شماره‌ی بچ" value={l.batch_number} onChange={(e) => update(l.key, { batch_number: e.target.value })} />
                          <div className="grid grid-cols-2 gap-1">
                            <JalaliDateInput aria-label="تاریخ تولید" value={l.production_date} onChange={(isoDate) => update(l.key, { production_date: isoDate })} />
                            <JalaliDateInput aria-label="تاریخ انقضا" value={l.expiration_date} onChange={(isoDate) => update(l.key, { expiration_date: isoDate })} />
                          </div>
                        </div>
                      ) : (
                        <select className={cellCls} value={l.batch_id} onChange={(e) => update(l.key, { batch_id: e.target.value })}>
                          <option value="">— انتخاب بچ —</option>
                          {l.batches.map((b) => <option key={b.id} value={b.id}>{b.batch_number} — موجود {fmt(Number(b.quantity))}{b.expiration_date ? ` — انقضا ${new Date(b.expiration_date).toLocaleDateString('fa-IR')}` : ''}</option>)}
                        </select>
                      ))}
                    </td>
                  )}
                  {anySerial && (
                    <td className="px-2 py-1.5">
                      {l.variant?.tracking_type === 'serial' && (
                        <textarea className={`${cellCls} h-16 py-1 font-mono text-xs`} dir="ltr" placeholder="هر سریال در یک خط" value={l.serials}
                          onChange={(e) => update(l.key, { serials: e.target.value })} />
                      )}
                    </td>
                  )}
                  <td className="px-1 py-1.5">
                    <button type="button" aria-label="حذف ردیف" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : [blank()]))}
                      className="flex h-9 w-9 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><Trash2 size={15} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)]/50 text-sm font-medium">
            <tr>
              <td colSpan={3} className="px-2 py-2">
                <button type="button" onClick={() => setLines((ls) => [...ls, blank()])} className="flex items-center gap-1 text-[var(--color-brand-600)] hover:underline">
                  <Plus size={14} /> ردیف
                </button>
              </td>
              <td className="px-2 py-2 tabular-nums" title="به واحد اصلی">{fmt(totals.qty)}</td>
              {receipt && <td />}
              <td className="px-2 py-2 tabular-nums">{receipt ? fmt(totals.cost) : '—'}</td>
              <td colSpan={(anyBatch ? 1 : 0) + (anySerial ? 1 : 0) + 1} />
            </tr>
          </tfoot>
        </table>
      </section>
      <p className="text-xs text-[var(--text-tertiary)]">
        جمع مقدار به واحد اصلی است. {receipt ? 'جمع ارزش را سرور دوباره محاسبه می‌کند.' : 'بهای حواله هنگام قطعی‌سازی از میانگین موزون موجودی محاسبه می‌شود.'}
      </p>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border-primary)] bg-[var(--bg-primary)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 px-6 py-3">
          {finalized ? (
            // سند قطعی: سرور اثر قبلی را برمی‌گرداند، دوباره قطعی می‌کند و سند حسابداری را ثبت مجدد می‌کند
            <Button type="button" variant="primary" iconStart={<CheckCircle2 size={15} />} loading={pending} onClick={() => save(false)}>ذخیره و ثبت مجدد</Button>
          ) : (
            <>
              <Button type="button" variant="secondary" iconStart={<Save size={15} />} loading={pending} onClick={() => save(false)}>{transfer ? 'ذخیره پیش‌نویس انتقال' : 'ذخیره‌ی پیش‌نویس'}</Button>
              <Button type="button" variant="primary" iconStart={<CheckCircle2 size={15} />} loading={pending} onClick={() => save(true)}>{transfer ? 'ثبت انتقال' : 'ذخیره و قطعی‌سازی'}</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
