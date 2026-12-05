'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { Check, Lock, Pencil, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { INVENTORY_PRODUCT_TYPES, PRODUCT_TYPE_LABELS } from '@/features/inventory/helpers';
import { ProductGalleryPanel } from '@/features/inventory/components/ProductGalleryPanel';
import type { ProductCategory, ProductType } from '@/types/api';
import {
  createProductAction, createUnitAction, deleteProductAction, generateVariantsAction, nextProductCodeAction, saveAttributeAction, saveTaxProfileAction, updateProductAction,
} from './actions';
import type {
  Attribute, BarcodeInput, CatalogUnit, PriceInput, PriceList, ProductDetail, SaveProductRequest, StructureType, TaxProfile,
  TrackingType, UnitGroup, VariantInput, SpecificationDefinition, SpecificationValues,
} from './types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { resolveTaxUnitCode } from '@/features/tax/moadian/unitCodes';
import { itemCodesAction, setProductTaxMappingAction, unitCodesAction } from '@/features/tax/moadian/actions';
import type { OfficialCatalogItem, OfficialTaxUnit } from '@/features/tax/moadian/types';
import { TaxCatalogPicker, type TaxMappingDraft } from '@/features/tax/moadian/TaxCatalogPicker';

// ═══════════════════════════════════════════════════════════════════════
// فرم واحد کالا — تعریف و ویرایش با یک ساختار.
//   کالای ساده: سیستم خودش گونه‌ی پیش‌فرض را می‌سازد؛ کاربر درگیر گونه نیست
//   کالای متغیر: ویژگی‌ها ← مقادیر ← تولید گونه‌ها ← SKU / بارکد / قیمت / وضعیت
// ═══════════════════════════════════════════════════════════════════════

const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٬,]/g, '').trim();
const fa = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const GROUP_LABEL: Record<UnitGroup, string> = { count: 'شمارشی', weight: 'وزنی', volume: 'حجمی', length: 'طول', area: 'سطح', other: 'سایر' };
const TRACKING: { v: TrackingType; label: string; hint: string }[] = [
  { v: 'none', label: 'بدون ردیابی', hint: 'کالای عادی' },
  { v: 'batch', label: 'بچ / سری ساخت', hint: 'مواد غذایی، دارو، مواد اولیه — با تاریخ تولید و انقضا' },
  { v: 'serial', label: 'شماره سریال', hint: 'موبایل، لپ‌تاپ، تجهیزات — هر واحد یک سریال' },
];

const EXPIRATION_SPECIFICATION_ID = 'builtin-expiration-date';
const isExpirationSpecification = (definition: SpecificationDefinition) =>
  definition.id === EXPIRATION_SPECIFICATION_ID ||
  (definition.label.trim() === 'تاریخ مصرف' && definition.kind === 'date' && definition.scope === 'receipt');

const card = 'min-w-0 space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] p-3 sm:p-4';
const selectCls = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm disabled:opacity-60';
const numCls = 'h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm tabular-nums outline-none focus:border-[var(--color-brand-500)]';

function Section({ title, hint, children, aside }: { title: string; hint?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{hint}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Segmented<T extends string>({ value, options, onChange, disabled }: {
  value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean;
}) {
  return (
    <div className="inline-grid gap-1 rounded-md bg-[var(--bg-secondary)] p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.v} type="button" disabled={disabled} onClick={() => onChange(o.v)} aria-pressed={value === o.v}
          className={`h-9 rounded px-4 text-sm disabled:cursor-not-allowed ${value === o.v ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

type Props = {
  tenantId: string;
  product?: ProductDetail | null;
  units: CatalogUnit[];
  categories: ProductCategory[];
  taxProfiles: TaxProfile[];
  priceLists: PriceList[];
  attributes: Attribute[];
  nextCode?: string;
  openTax?: boolean;
  saveNotice?: { kind: 'ok' | 'err'; text: string };
};

function initial(p: ProductDetail | null | undefined, units: CatalogUnit[], taxes: TaxProfile[], lists: PriceList[], nextCode?: string): SaveProductRequest {
  const defaultList = lists.find((l) => l.is_default) ?? lists[0];
  if (!p) {
    return {
      code: nextCode ?? '', name: '', description: '', category_id: null, product_type: 'goods',
      base_unit_id: units.find((u) => u.name === 'عدد')?.id ?? units[0]?.id ?? '', structure_type: 'simple', tracking_type: 'none',
      reorder_point: '0', tax_profile_id: taxes.find((t) => t.is_default)?.id ?? null, is_active: true, units: [], parametric: null,
      sku: null, barcodes: [], attribute_ids: [], variants: [],
      specification_definitions: [], specification_values: {},
      prices: defaultList ? [{ price_list_id: defaultList.id, unit_id: null, price: '', start_date: null, end_date: null, is_active: true }] : [],
    };
  }
  const simple = p.structure_type === 'simple';
  const def = p.variants.find((v) => v.is_default) ?? p.variants[0];
  const strip = (v: (typeof p.variants)[number]): VariantInput => ({
    id: v.id, sku: v.sku, is_active: v.is_active, values: v.values, specification_values: v.specification_values ?? {},
    barcodes: v.barcodes.map((b) => ({ barcode: b.barcode, unit_id: b.unit_id, is_primary: b.is_primary })),
    prices: v.prices.map((x) => ({ price_list_id: x.price_list_id, unit_id: x.unit_id, price: x.price, start_date: x.start_date, end_date: x.end_date, is_active: x.is_active })),
  });
  return {
    code: p.code, name: p.name, description: p.description, category_id: p.category_id, product_type: p.product_type,
    base_unit_id: p.base_unit_id, structure_type: p.structure_type, tracking_type: p.tracking_type, reorder_point: p.reorder_point,
    tax_profile_id: p.tax_profile_id, is_active: p.is_active, parametric: p.parametric,
    units: p.units.filter((u) => !u.is_base).map((u) => ({ unit_id: u.unit_id, conversion_factor: u.conversion_factor, is_active: u.is_active })),
    sku: simple && def ? def.sku : null,
    barcodes: simple && def ? strip(def).barcodes : [],
    prices: simple && def ? strip(def).prices : [],
    attribute_ids: simple ? [] : p.attributes.map((a) => a.id),
    variants: simple ? [] : p.variants.filter((v) => v.is_active || v.has_transactions).map(strip),
    specification_definitions: p.specification_definitions ?? [], specification_values: p.specification_values ?? {},
  };
}

export function ProductEditor({ tenantId, product, units: unitsInit, categories, taxProfiles: taxesInit, priceLists, attributes: attrsInit, nextCode, openTax = false, saveNotice }: Props) {
  const router = useRouter();
  const editing = !!product;
  const locked = !!product?.has_transactions;
  const [units, setUnits] = useState(unitsInit);
  const [taxProfiles, setTaxProfiles] = useState(taxesInit);
  const [addingTax, setAddingTax] = useState(false);
  const [taxTitle, setTaxTitle] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [taxError, setTaxError] = useState('');
  const [attributes, setAttributes] = useState(attrsInit);
  const [f, setF] = useState<SaveProductRequest>(() => initial(product, unitsInit, taxProfiles, priceLists, nextCode));
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [taxMapping, setTaxMapping] = useState<TaxMappingDraft>({ item: null, code: '', unitCode: '' });
  const [pending, start] = useTransition();
  const set = <K extends keyof SaveProductRequest>(k: K, v: SaveProductRequest[K]) => setF((s) => ({ ...s, [k]: v }));
  const hasExpirationDate = f.specification_definitions.some(isExpirationSpecification);
  const setHasExpirationDate = (enabled: boolean) => setF((current) => {
    const definitions = current.specification_definitions.filter((definition) => !isExpirationSpecification(definition));
    if (enabled) {
      definitions.push({
        id: EXPIRATION_SPECIFICATION_ID,
        label: 'تاریخ مصرف',
        kind: 'date',
        scope: 'receipt',
        unit: '',
        required: false,
        options: [],
      });
    }
    const values = { ...current.specification_values };
    for (const definition of current.specification_definitions.filter(isExpirationSpecification)) delete values[definition.id];
    return { ...current, specification_definitions: definitions, specification_values: values };
  });

  const unitName = (id: string | null) => units.find((u) => u.id === (id ?? f.base_unit_id))?.name ?? '';
  const productUnits = [f.base_unit_id, ...f.units.map((u) => u.unit_id)].filter(Boolean);

  useEffect(() => {
    if (!product) return;
    let current = true;
    void Promise.all([itemCodesAction(tenantId), unitCodesAction(tenantId)]).then(([items, mappedUnits]) => {
      if (!current) return;
      const code = items.status === 'success'
        ? product.variants.map((v) => items.data[`goods:${v.id}`]).find(Boolean) ?? ''
        : '';
      const baseName = units.find((u) => u.id === f.base_unit_id)?.name ?? '';
      const mappedVariant = product.variants.find((v) => mappedUnits.status === 'success' && mappedUnits.data[`goods:${v.id}:${baseName}`]) ?? product.variants[0];
      const unitCode = mappedUnits.status === 'success'
        ? resolveTaxUnitCode(mappedUnits.data, 'goods', mappedVariant?.id ?? '', baseName) : '';
      setTaxMapping((old) => ({ ...old, code: old.item ? old.code : code, unitCode: unitCode || old.unitCode }));
    });
    return () => { current = false; };
  // Initial persisted mapping is loaded once for this product revision.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, tenantId]);

  // ── ذخیره ─────────────────────────────────────────────────────────
  const normalize = (r: SaveProductRequest): SaveProductRequest => {
    const fixPrice = (p: PriceInput): PriceInput => ({ ...p, price: toLatin(p.price) || '0', unit_id: p.unit_id === r.base_unit_id ? null : p.unit_id });
    const fixBarcode = (b: BarcodeInput): BarcodeInput => ({ ...b, barcode: toLatin(b.barcode), unit_id: b.unit_id === r.base_unit_id ? null : b.unit_id });
    const simple = r.structure_type === 'simple';
    return {
      ...r, code: r.code.trim(), name: r.name.trim(), reorder_point: toLatin(r.reorder_point) || '0',
      units: r.units.map((u) => ({ ...u, conversion_factor: toLatin(u.conversion_factor) })),
      sku: null, // فرم کالای ساده SKU ندارد (بند ۴۱)
      barcodes: simple ? r.barcodes.filter((b) => b.barcode.trim()).map(fixBarcode) : [],
      prices: simple ? r.prices.filter((p) => p.price.trim() !== '').map(fixPrice) : [],
      attribute_ids: simple ? [] : r.attribute_ids,
      variants: simple ? [] : r.variants.map((v) => ({
        ...v, sku: v.sku?.trim() ? v.sku.trim() : null,
        barcodes: v.barcodes.filter((b) => b.barcode.trim()).map(fixBarcode),
        prices: v.prices.filter((p) => p.price.trim() !== '').map(fixPrice),
      })),
    };
  };
  const addTax = () => start(async () => {
    setTaxError('');
    const rate = toLatin(taxRate).replace('٫', '.');
    if (!taxTitle.trim()) return setTaxError('عنوان نرخ مالیات را وارد کنید');
    if (!/^\d+(\.\d{1,2})?$/.test(rate) || Number(rate) > 100) return setTaxError('نرخ مالیات باید بین صفر تا صد و حداکثر دو رقم اعشار باشد');
    const result = await saveTaxProfileAction(tenantId, null, { title: taxTitle.trim(), rate, is_default: false, is_active: true });
    if (result.status === 'error') return setTaxError(result.message);
    setTaxProfiles((old) => [...old, result.data]);
    set('tax_profile_id', result.data.id);
    setAddingTax(false);
    setTaxTitle('');
    setTaxRate('');
  });
  const copyTaxSpecifications = (item: OfficialCatalogItem, officialUnit: OfficialTaxUnit) => start(async () => {
    setMsg(null);
    const rate = Number(item.vat_rate);
    if (!item.vat_rate.trim() || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      return setMsg({ kind: 'err', text: 'نرخ مالیات شناسه انتخاب‌شده معتبر نیست' });
    }
    const normalizeName = (name: string) => name.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s_-]+/g, '').toLowerCase();
    let unit = units.find((u) => u.is_active && normalizeName(u.name) === normalizeName(officialUnit.name));
    if (locked && unit?.id !== f.base_unit_id) {
      return setMsg({ kind: 'err', text: 'واحد اصلی کالای دارای گردش قابل تغییر نیست' });
    }
    let profile = taxProfiles.find((t) => t.is_active && Number(t.rate) === rate);
    if (!profile) {
      const baseTitle = 'مالیات بر ارزش افزوده';
      let title = baseTitle;
      if (taxProfiles.some((t) => t.title === title)) title = `${baseTitle} ${fa(rate)}٪`;
      const rateTitle = title;
      let suffix = 2;
      while (taxProfiles.some((t) => t.title === title)) title = `${rateTitle} (${fa(suffix++)})`;
      const result = await saveTaxProfileAction(tenantId, null, { title, rate: String(rate), is_default: false, is_active: true });
      if (result.status === 'error') return setMsg({ kind: 'err', text: result.message });
      profile = result.data;
      setTaxProfiles((old) => [...old, result.data]);
    }
    if (!unit) {
      const result = await createUnitAction(tenantId, officialUnit.name, 'other');
      if (result.status === 'error') return setMsg({ kind: 'err', text: result.message });
      unit = result.data;
      setUnits((old) => [...old, result.data]);
    }
    const baseUnitId = unit.id;
    const name = item.description.replace(/^([^,،]*[,،][^,،]*)[,،][\s\S]*$/, '$1').trim();
    setF((old) => ({ ...old, code: item.code, name, tax_profile_id: profile.id,
      base_unit_id: baseUnitId, units: old.units.filter((u) => u.unit_id !== baseUnitId) }));
  });
  const save = (andNew = false) => start(async () => {
    setMsg(null);
    if (!f.code.trim() || !f.name.trim()) return setMsg({ kind: 'err', text: 'کد و نام کالا الزامی است' });
    if (f.specification_definitions.some((definition) => !definition.label.trim())) return setMsg({ kind: 'err', text: 'عنوان همه مشخصات اختصاصی را وارد کنید' });
    const missingProductSpec = f.specification_definitions.find((definition) => definition.scope === 'product' && definition.required && !f.specification_values[definition.id]?.trim());
    if (missingProductSpec) return setMsg({ kind: 'err', text: `مقدار مشخصه «${missingProductSpec.label}» الزامی است` });
    const missingVariantSpec = f.structure_type === 'variable' && f.specification_definitions.find((definition) => definition.scope === 'variant' && definition.required && f.variants.some((variant) => !variant.specification_values?.[definition.id]?.trim()));
    if (missingVariantSpec) return setMsg({ kind: 'err', text: `مقدار مشخصه «${missingVariantSpec.label}» برای همه گونه‌ها الزامی است` });
    if (taxMapping.code && !taxMapping.unitCode) return setMsg({ kind: 'err', text: 'برای ثبت شناسه مالیاتی، واحد رسمی سامانه را انتخاب کنید.' });
    const body = normalize(f);
    const r = editing ? await updateProductAction(tenantId, product!.id, body) : await createProductAction(tenantId, body);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    if (taxMapping.code) {
      const mapping = await setProductTaxMappingAction(tenantId, {
        item_type: 'goods', item_ids: r.data.variants.filter((v) => v.is_active).map((v) => v.id), item_code: taxMapping.code,
        unit_name: units.find((u) => u.id === body.base_unit_id)?.name ?? '', unit_code: taxMapping.unitCode,
      });
      if (mapping.status === 'error') {
        if (!editing) router.push(`/tenants/${tenantId}/inventory/products/${r.data.id}?created=1&tax_mapping_error=1#product-tax`);
        else setMsg({ kind: 'err', text: `کالا ذخیره شد، اما نگاشت مالیاتی ذخیره نشد: ${mapping.message}` });
        return;
      }
    }
    if (andNew && !editing) {
      const code = await nextProductCodeAction(tenantId);
      setF(initial(null, units, taxProfiles, priceLists, code));
      setTaxMapping({ item: null, code: '', unitCode: '' });
      setAddingTax(false);
      setTaxTitle('');
      setTaxRate('');
      setTaxError('');
      setMsg({ kind: 'ok', text: 'کالا ثبت شد؛ کالای جدید را وارد کنید.' });
      document.getElementById('p_name')?.focus();
      return;
    }
    if (!editing) {
      router.push(`/tenants/${tenantId}/inventory/products/${r.data.id}?created=1${taxMapping.code ? '' : '&tax=1#product-tax'}`);
      return;
    }
    if (openTax && taxMapping.code) {
      router.replace(`/tenants/${tenantId}/inventory/products/${r.data.id}?tax_saved=1#product-tax`);
      return;
    }
    setF(initial(r.data, units, taxProfiles, priceLists));
    setMsg({ kind: 'ok', text: 'ذخیره شد' });
    router.refresh();
  });
  const notice = msg ?? saveNotice;
  const remove = () => start(async () => {
    if (!(await confirmAction(`کالای «${product!.name}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) return;
    const r = await deleteProductAction(tenantId, product!.id);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    router.push(`/tenants/${tenantId}/inventory/products`);
  });

  return (
    <div className="min-w-0 space-y-2.5">
      {locked && (
        <p className="flex items-center gap-2 rounded-lg bg-[var(--bg-secondary)] px-4 py-2.5 text-sm text-[var(--text-secondary)]">
          <Lock size={15} /> این کالا گردش انبار دارد؛ واحد اصلی و ساختار (ساده/متغیر) قابل تغییر نیستند.
        </p>
      )}

      <Section title="اطلاعات اصلی کالا">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)] [&>*]:min-w-0">
          <FormField label="کد کالا" required htmlFor="p_code">
            <Input id="p_code" value={f.code} onChange={(e) => set('code', e.target.value)} dir="ltr" />
          </FormField>
          <FormField label="نام کالا" required htmlFor="p_name">
            <Input id="p_name" value={f.name} onChange={(e) => set('name', e.target.value)} />
          </FormField>
          <FormField label="واحد اصلی" required htmlFor="product_base_unit">
            <UnitSelect id="product_base_unit" units={units} value={f.base_unit_id} disabled={locked} exclude={f.units.map((u) => u.unit_id)}
              onChange={(v) => { set('base_unit_id', v); setTaxMapping((old) => ({ ...old, unitCode: '' })); }} />
          </FormField>
          <FormField label="نوع کالا" required htmlFor="p_type">
            <select id="p_type" className={selectCls} value={f.product_type} onChange={(e) => set('product_type', e.target.value)}>
              {INVENTORY_PRODUCT_TYPES.map((t) => <option key={t} value={t}>{PRODUCT_TYPE_LABELS[t as ProductType]}</option>)}
            </select>
          </FormField>
          <FormField label="دسته‌بندی" htmlFor="p_cat">
            <select id="p_cat" className={selectCls} value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
              <option value="">— بدون دسته —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{'— '.repeat(c.level ?? 0)}{c.name}</option>)}
            </select>
          </FormField>
        </div>
        <section id="product-tax" aria-label="شناسه مالیاتی سامانه مودیان" className={`scroll-mt-16 ${card}`}>
          <TaxCatalogPicker tenantId={tenantId} productName={f.name} unitName={unitName(null)} value={taxMapping} onChange={setTaxMapping} onCopy={copyTaxSpecifications} copying={pending} />
          {taxMapping.item && f.tax_profile_id && (() => {
            const localRate = Number(taxProfiles.find((t) => t.id === f.tax_profile_id)?.rate ?? 0);
            const officialRate = Number(taxMapping.item.vat_rate);
            return localRate !== officialRate ? <Alert variant="warning">نرخ پروفایل کالا {localRate.toLocaleString('fa-IR')}٪ است، اما نرخ رسمی شناسه انتخاب‌شده {officialRate.toLocaleString('fa-IR')}٪ است. قبل از صدور صورتحساب نرخ کالا را اصلاح کنید.</Alert> : null;
          })()}
          {f.structure_type === 'variable' && <p className="text-xs text-[var(--text-tertiary)]">این شناسه برای همه گونه‌های فعال کالا ذخیره می‌شود؛ نگاشت هر گونه بعداً از کارتابل مودیان قابل تغییر است.</p>}
        </section>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-2 sm:gap-3 [&>*]:min-w-0">
          <FormField label="توضیحات کالا" htmlFor="p_desc">
            <Input id="p_desc" value={f.description} onChange={(e) => set('description', e.target.value)} />
          </FormField>
          <FormField label="مالیات بر ارزش افزوده" htmlFor="p_tax">
            <select id="p_tax" className={selectCls} value={f.tax_profile_id ?? ''} onChange={(e) => set('tax_profile_id', e.target.value || null)}>
              <option value="">بدون مالیات</option>
              {taxProfiles.filter((t) => t.is_active).map((t) => <option key={t.id} value={t.id}>{t.title} — {fa(Number(t.rate))}٪</option>)}
            </select>
            <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={14} />} disabled={pending} onClick={() => { setAddingTax(!addingTax); setTaxError(''); }}>افزودن نرخ مالیات</Button>
          </FormField>
        </div>
        {addingTax && <div className="space-y-2 rounded-lg border border-[var(--border-primary)] p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="عنوان نرخ مالیات" htmlFor="p_tax_title"><Input id="p_tax_title" value={taxTitle} onChange={(e) => setTaxTitle(e.target.value)} disabled={pending} /></FormField>
            <FormField label="نرخ مالیات (درصد)" htmlFor="p_tax_rate"><Input id="p_tax_rate" inputMode="decimal" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} disabled={pending} /></FormField>
          </div>
          <div className="flex gap-2">
            <Button type="button" onClick={addTax} loading={pending}>ثبت نرخ مالیات</Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setAddingTax(false)}>انصراف</Button>
          </div>
          {taxError && <Alert variant="danger">{taxError}</Alert>}
        </div>}
      </Section>

      {f.structure_type === 'simple' && (
        <details className="rounded-xl border border-[var(--border-primary)]">
          <summary className="cursor-pointer px-3 py-3 text-sm font-semibold">قیمت و بارکد</summary>
          <div className="space-y-2 px-2 pb-2">
            <BarcodesSection rows={f.barcodes} onChange={(rows) => set('barcodes', rows)} productUnits={productUnits} unitName={unitName} />
            <PricesSection rows={f.prices} onChange={(rows) => set('prices', rows)} productUnits={productUnits} unitName={unitName} priceLists={priceLists} />
          </div>
        </details>
      )}

      <details className="rounded-xl border border-[var(--border-primary)]">
        <summary className="cursor-pointer px-3 py-3 text-sm font-semibold">تنظیمات بیشتر کالا</summary>
        <div className="space-y-3 px-2 pb-2 sm:px-3">
          <Section title="ساختار و وضعیت کالا">
            <div className="flex flex-wrap items-center gap-6">
              <FormField label="ساختار کالا">
                <Segmented<StructureType> value={f.structure_type} disabled={locked}
                  options={[{ v: 'simple', label: 'ساده' }, { v: 'variable', label: 'متغیر (رنگ، سایز، …)' }]}
                  onChange={(v) => set('structure_type', v)} />
              </FormField>
              <label className="flex items-center gap-2 pt-6 text-sm">
                <input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال
              </label>
            </div>
          </Section>

          {f.structure_type === 'variable' && (
            <VariantsSection tenantId={tenantId} f={f} set={set} attributes={attributes} setAttributes={setAttributes}
              priceLists={priceLists} product={product} />
          )}

          <UnitsSection tenantId={tenantId} f={f} set={set} units={units} setUnits={setUnits} />

          <Section title="موجودی و ردیابی">
            <div className="max-w-48">
              <FormField label="نقطه سفارش" htmlFor="p_reorder" hint={`بر حسب ${unitName(null) || 'واحد اصلی'}`}>
                <input id="p_reorder" className={numCls} dir="ltr" inputMode="decimal" value={f.reorder_point} onChange={(e) => set('reorder_point', e.target.value)} />
              </FormField>
            </div>
            <FormField label="ردیابی">
              <Segmented<TrackingType> value={f.tracking_type} options={TRACKING.map((t) => ({ v: t.v, label: t.label }))} onChange={(v) => set('tracking_type', v)} />
            </FormField>
            {f.tracking_type !== 'none' && (
              <p className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                {TRACKING.find((t) => t.v === f.tracking_type)?.hint}. {f.tracking_type === 'batch'
                  ? 'شماره‌ی بچ و تاریخ تولید و انقضا در رسید انبار ثبت می‌شود.'
                  : 'شماره سریال هر واحد در رسید انبار ثبت می‌شود و در خروج، تعداد سریال‌ها باید با مقدار برابر باشد.'}
              </p>
            )}
            <label className="flex items-start gap-2 rounded-md border border-[var(--border-primary)] px-3 py-2.5 text-sm">
              <input type="checkbox" className="mt-0.5" checked={hasExpirationDate} onChange={(e) => setHasExpirationDate(e.target.checked)} />
              <span>
                <span className="block font-medium">ثبت تاریخ مصرف در فاکتور خرید</span>
                <span className="mt-0.5 block text-xs text-[var(--text-tertiary)]">
                  مشخصهٔ «تاریخ مصرف» با نوع تاریخ و محل مقداردهی هنگام ورود انبار برای این کالا ساخته می‌شود.
                </span>
              </span>
            </label>
          </Section>

          <SpecificationsSection definitions={f.specification_definitions} values={f.specification_values}
            onDefinitions={(definitions) => set('specification_definitions', definitions)} onValues={(values) => set('specification_values', values)} />

        </div>
      </details>

      {editing && <details className="rounded-xl border border-[var(--border-primary)]">
        <summary className="cursor-pointer px-3 py-3 text-sm font-semibold">تصاویر کالا</summary>
        <ProductGalleryPanel tenantId={tenantId} productId={product!.id} />
      </details>}

      <div className="flex flex-col items-stretch gap-2 pt-1 sm:flex-row sm:items-center">
        <Button type="button" variant="primary" iconStart={<Save size={15} />} loading={pending} onClick={() => save()}>
          {taxMapping.code ? (editing ? 'ذخیره تغییرات و شناسه' : 'ثبت کالا و شناسه') : (editing ? 'ذخیره‌ی تغییرات' : 'ثبت کالا')}
        </Button>
        {!editing && <Button type="button" variant="secondary" iconStart={<Plus size={15} />} disabled={pending} onClick={() => save(true)}>ثبت و جدید</Button>}
        {notice && <Alert variant={notice.kind === 'ok' ? 'success' : 'danger'}>{notice.text}</Alert>}
        {editing && !locked && (
          <Button type="button" variant="ghost" className="self-end sm:ms-auto" iconStart={<Trash2 size={15} />} onClick={remove} disabled={pending}>حذف کالا</Button>
        )}
      </div>
    </div>
  );
}

// ── واحدها: اصلی از فهرست شرکت، فرعی با ضریب تبدیل ────────────────────

function UnitSelect({ id, units, value, onChange, disabled, exclude = [] }: {
  id?: string; units: CatalogUnit[]; value: string; onChange: (id: string) => void; disabled?: boolean; exclude?: string[];
}) {
  const groups = (Object.keys(GROUP_LABEL) as UnitGroup[]).map((g) => [g, units.filter((u) => u.group === g && u.is_active && (u.id === value || !exclude.includes(u.id)))] as const);
  return (
    <select id={id} className={selectCls} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {groups.filter(([, list]) => list.length).map(([g, list]) => (
        <optgroup key={g} label={GROUP_LABEL[g]}>
          {list.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function UnitsSection({ tenantId, f, set, units, setUnits }: {
  tenantId: string; f: SaveProductRequest; set: <K extends keyof SaveProductRequest>(k: K, v: SaveProductRequest[K]) => void;
  units: CatalogUnit[]; setUnits: (u: CatalogUnit[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [group, setGroup] = useState<UnitGroup>('count');
  const [err, setErr] = useState<string | null>(null);
  const used = [f.base_unit_id, ...f.units.map((u) => u.unit_id)];
  const base = units.find((u) => u.id === f.base_unit_id)?.name ?? '';
  const addUnit = async () => {
    const r = await createUnitAction(tenantId, name.trim(), group);
    if (r.status === 'error') return setErr(r.message);
    setUnits([...units, r.data]);
    setAdding(false); setName(''); setErr(null);
  };
  return (
    <Section title="واحدها" hint="موجودی همیشه بر حسب واحد اصلی نگه داشته می‌شود؛ واحد فرعی = چند واحد اصلی"
      aside={<button type="button" onClick={() => setAdding(!adding)} className="flex items-center gap-1 text-xs text-[var(--color-brand-600)] hover:underline"><Plus size={13} /> واحد جدید در فهرست</button>}>
      {adding && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-[var(--bg-secondary)] p-3">
          <FormField label="نام واحد" htmlFor="u_name"><Input id="u_name" value={name} onChange={(e) => setName(e.target.value)} className="w-40" /></FormField>
          <FormField label="گروه" htmlFor="u_group">
            <select id="u_group" className={`${selectCls} w-32`} value={group} onChange={(e) => setGroup(e.target.value as UnitGroup)}>
              {(Object.keys(GROUP_LABEL) as UnitGroup[]).map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
            </select>
          </FormField>
          <Button type="button" size="sm" variant="primary" disabled={!name.trim()} onClick={addUnit}>افزودن</Button>
          {err && <span className="text-xs text-[var(--danger)]">{err}</span>}
        </div>
      )}
      <div>
        <div className="space-y-2">
          <span className="text-sm font-medium">واحدهای فرعی</span>
          {f.units.map((u, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <div className="w-40"><UnitSelect units={units} value={u.unit_id} exclude={used} onChange={(v) => set('units', f.units.map((x, j) => (j === i ? { ...x, unit_id: v } : x)))} /></div>
              <span className="text-sm text-[var(--text-tertiary)]">=</span>
              <input className={`${numCls} w-28`} dir="ltr" inputMode="decimal" value={u.conversion_factor} placeholder="ضریب"
                onChange={(e) => set('units', f.units.map((x, j) => (j === i ? { ...x, conversion_factor: e.target.value } : x)))} />
              <span className="text-sm text-[var(--text-secondary)]">{base}</span>
              <button type="button" aria-label="حذف واحد" onClick={() => set('units', f.units.filter((_, j) => j !== i))}
                className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={15} /></button>
            </div>
          ))}
          <button type="button" className="flex items-center gap-1 text-sm text-[var(--color-brand-600)] hover:underline"
            onClick={() => {
              const free = units.find((u) => u.is_active && !used.includes(u.id));
              if (free) set('units', [...f.units, { unit_id: free.id, conversion_factor: '', is_active: true }]);
            }}>
            <Plus size={14} /> واحد فرعی (مثلاً بسته، کارتن)
          </button>
        </div>
      </div>
    </Section>
  );
}

// ── بارکد و قیمت کالای ساده ──────────────────────────────────────────

function BarcodesSection({ rows, onChange, productUnits, unitName }: {
  rows: BarcodeInput[]; onChange: (r: BarcodeInput[]) => void; productUnits: string[]; unitName: (id: string | null) => string;
}) {
  return (
    <Section title="بارکد" hint="هر واحد می‌تواند بارکد خودش را داشته باشد (عدد، بسته، کارتن)">
      {rows.map((b, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <input className={`${numCls} w-56 font-mono`} dir="ltr" value={b.barcode} placeholder="بارکد"
            onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, barcode: e.target.value } : x)))} />
          <select className={`${selectCls} w-36`} value={b.unit_id ?? productUnits[0]} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, unit_id: e.target.value } : x)))}>
            {productUnits.map((u) => <option key={u} value={u}>{unitName(u)}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="radio" name="primary_barcode" checked={b.is_primary} onChange={() => onChange(rows.map((x, j) => ({ ...x, is_primary: j === i })))} /> اصلی
          </label>
          <button type="button" aria-label="حذف بارکد" onClick={() => onChange(rows.filter((_, j) => j !== i))}
            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={15} /></button>
        </div>
      ))}
      <button type="button" className="flex items-center gap-1 text-sm text-[var(--color-brand-600)] hover:underline"
        onClick={() => onChange([...rows, { barcode: '', unit_id: null, is_primary: rows.length === 0 }])}>
        <Plus size={14} /> بارکد
      </button>
    </Section>
  );
}

function PricesSection({ rows, onChange, productUnits, unitName, priceLists }: {
  rows: PriceInput[]; onChange: (r: PriceInput[]) => void; productUnits: string[]; unitName: (id: string | null) => string; priceLists: PriceList[];
}) {
  const [dated, setDated] = useState(rows.some((r) => r.start_date || r.end_date));
  const upd = (i: number, patch: Partial<PriceInput>) => onChange(rows.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <Section title="قیمت‌گذاری" hint="قیمت فروش (جدا از بهای تمام‌شده‌ی انبار). بدون قیمت مستقل برای واحد فرعی، قیمت = واحد اصلی × ضریب"
      aside={<label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={dated} onChange={(e) => setDated(e.target.checked)} /> قیمت دوره‌دار</label>}>
      {rows.map((p, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <select className={`${selectCls} w-40`} value={p.price_list_id} onChange={(e) => upd(i, { price_list_id: e.target.value })}>
            {priceLists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </select>
          <select className={`${selectCls} w-32`} value={p.unit_id ?? productUnits[0]} onChange={(e) => upd(i, { unit_id: e.target.value })}>
            {productUnits.map((u) => <option key={u} value={u}>{unitName(u)}</option>)}
          </select>
          <MoneyInput className={`${numCls} w-40`} currency={priceLists.find((list) => list.id === p.price_list_id)?.currency_code?.replace(/^IRR$/, 'ریال')} value={p.price} placeholder="قیمت" onChange={(value) => upd(i, { price: value })} />
          {dated && (
            <>
              <JalaliDateInput className={`${numCls} w-36`} value={p.start_date ?? ''} onChange={(isoDate) => upd(i, { start_date: isoDate || null })} />
              <JalaliDateInput className={`${numCls} w-36`} value={p.end_date ?? ''} onChange={(isoDate) => upd(i, { end_date: isoDate || null })} />
            </>
          )}
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={p.is_active} onChange={(e) => upd(i, { is_active: e.target.checked })} /> فعال</label>
          <button type="button" aria-label="حذف قیمت" onClick={() => onChange(rows.filter((_, j) => j !== i))}
            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><X size={15} /></button>
        </div>
      ))}
      <button type="button" className="flex items-center gap-1 text-sm text-[var(--color-brand-600)] hover:underline"
        onClick={() => onChange([...rows, { price_list_id: (priceLists.find((l) => l.is_default) ?? priceLists[0])?.id ?? '', unit_id: null, price: '', start_date: null, end_date: null, is_active: true }])}>
        <Plus size={14} /> قیمت
      </button>
    </Section>
  );
}

function SpecificationValueField({ definition, value, onChange }: {
  definition: SpecificationDefinition; value: string; onChange: (value: string) => void;
}) {
  if (definition.kind === 'select') return (
    <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— انتخاب —</option>
      {definition.options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
  if (definition.kind === 'boolean') return (
    <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— انتخاب —</option><option value="true">بله</option><option value="false">خیر</option>
    </select>
  );
  return <Input type={definition.kind === 'number' ? 'number' : definition.kind === 'date' ? 'date' : 'text'} value={value}
    onChange={(e) => onChange(e.target.value)} dir={definition.kind === 'number' ? 'ltr' : undefined}
    placeholder={definition.unit ? `بر حسب ${definition.unit}` : undefined} />;
}

function SpecificationsSection({ definitions, values, onDefinitions, onValues }: {
  definitions: SpecificationDefinition[]; values: SpecificationValues;
  onDefinitions: (definitions: SpecificationDefinition[]) => void; onValues: (values: SpecificationValues) => void;
}) {
  const add = () => onDefinitions([...definitions, { id: crypto.randomUUID(), label: '', kind: 'text', scope: 'product', unit: '', required: false, options: [] }]);
  const update = (i: number, patch: Partial<SpecificationDefinition>) => onDefinitions(definitions.map((d, j) => j === i ? { ...d, ...patch } : d));
  const remove = (i: number) => {
    const id = definitions[i].id;
    onDefinitions(definitions.filter((_, j) => j !== i));
    const next = { ...values }; delete next[id]; onValues(next);
  };
  return (
    <Section title="مشخصات اختصاصی کالا" hint="هر مشخصه را برای خود کالا، گونه‌ها یا هنگام ورود به انبار تعریف کنید"
      aside={<button type="button" onClick={add} className="flex items-center gap-1 text-xs text-[var(--color-brand-600)] hover:underline"><Plus size={13} /> افزودن مشخصه</button>}>
      {definitions.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">هنوز مشخصه‌ای برای این کالا تعریف نشده است.</p>}
      <div className="space-y-3">
        {definitions.map((d, i) => (
          <div key={d.id} className="grid gap-2 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-[1.3fr_.8fr_.9fr_.7fr_auto]">
            <FormField label="عنوان مشخصه" required><Input value={d.label} placeholder="مثلاً مدل پردازنده" onChange={(e) => update(i, { label: e.target.value })} /></FormField>
            <FormField label="نوع مقدار"><select className={selectCls} value={d.kind} onChange={(e) => update(i, { kind: e.target.value as SpecificationDefinition['kind'] })}>
              <option value="text">متن</option><option value="number">عدد</option><option value="select">انتخابی</option><option value="boolean">بله / خیر</option><option value="date">تاریخ</option>
            </select></FormField>
            <FormField label="محل مقداردهی"><select className={selectCls} value={d.scope} onChange={(e) => update(i, { scope: e.target.value as SpecificationDefinition['scope'] })}>
              <option value="product">خود کالا</option><option value="variant">هر گونه</option><option value="receipt">هنگام ورود انبار</option>
            </select></FormField>
            <FormField label="واحد"><Input value={d.unit} placeholder="گیگابایت" onChange={(e) => update(i, { unit: e.target.value })} /></FormField>
            <div className="flex items-end gap-2 pb-1"><label className="flex h-10 items-center gap-1 text-xs"><input type="checkbox" checked={d.required} onChange={(e) => update(i, { required: e.target.checked })} /> اجباری</label>
              <button type="button" aria-label="حذف مشخصه" onClick={() => remove(i)} className="flex h-10 w-9 items-center justify-center text-[var(--danger)]"><Trash2 size={14} /></button></div>
            {d.kind === 'select' && <FormField label="گزینه‌ها (با ویرگول)" className="md:col-span-2"><Input value={d.options.join('، ')} onChange={(e) => update(i, { options: e.target.value.split(/[،,]/).map((x) => x.trim()).filter(Boolean) })} /></FormField>}
            {d.scope === 'product' && <FormField label="مقدار" className={d.kind === 'select' ? 'md:col-span-3' : 'md:col-span-5'}>
              <SpecificationValueField definition={d} value={values[d.id] ?? ''} onChange={(value) => onValues({ ...values, [d.id]: value })} />
            </FormField>}
          </div>
        ))}
      </div>
    </Section>
  );
}

// ── کالای متغیر: ویژگی‌ها ← مقادیر ← تولید گونه‌ها ← SKU / بارکد / قیمت ──

function VariantsSection({ tenantId, f, set, attributes, setAttributes, priceLists, product }: {
  tenantId: string; f: SaveProductRequest; set: <K extends keyof SaveProductRequest>(k: K, v: SaveProductRequest[K]) => void;
  attributes: Attribute[]; setAttributes: (a: Attribute[]) => void; priceLists: PriceList[]; product?: ProductDetail | null;
}) {
  const defaultList = priceLists.find((l) => l.is_default) ?? priceLists[0];
  const valueName = useMemo(() => new Map(attributes.flatMap((a) => a.values.map((v) => [v.id, v.value] as const))), [attributes]);
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const m: Record<string, string[]> = {};
    for (const v of f.variants) for (const vv of v.values) m[vv.attribute_id] = Array.from(new Set([...(m[vv.attribute_id] ?? []), vv.value_id]));
    return m;
  });
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [editingVariant, setEditingVariant] = useState<number | null>(null);
  const [bulkPrice, setBulkPrice] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [newAttr, setNewAttr] = useState<{ name: string; values: string } | null>(null);
  const txVariant = new Set(product?.variants.filter((v) => v.has_transactions).map((v) => v.id));

  const label = (v: VariantInput) => f.attribute_ids.map((a) => valueName.get(v.values.find((x) => x.attribute_id === a)?.value_id ?? '') ?? '').filter(Boolean).join(' / ');
  const toggleValue = (attrId: string, valueId: string) => {
    const cur = selected[attrId] ?? [];
    const next = cur.includes(valueId) ? cur.filter((x) => x !== valueId) : [...cur, valueId];
    setSelected({ ...selected, [attrId]: next });
    if (next.length && !f.attribute_ids.includes(attrId)) set('attribute_ids', [...f.attribute_ids, attrId]);
    if (!next.length) set('attribute_ids', f.attribute_ids.filter((a) => a !== attrId));
  };
  const generate = () => start(async () => {
    setErr(null);
    const attrs = f.attribute_ids.map((a) => {
      const order = attributes.find((x) => x.id === a)?.values.map((v) => v.id) ?? [];
      return { attribute_id: a, value_ids: (selected[a] ?? []).slice().sort((x, y) => order.indexOf(x) - order.indexOf(y)) };
    }).filter((a) => a.value_ids.length);
    if (!attrs.length) return setErr('دست‌کم یک مقدار از یک ویژگی انتخاب کنید');
    const r = await generateVariantsAction(tenantId, attrs, f.variants);
    if (r.status === 'error') return setErr(r.message);
    set('variants', r.data.map((v) => ({ ...v, barcodes: v.barcodes ?? [], prices: v.prices ?? [], specification_values: v.specification_values ?? {} })));
    setChecked(new Set());
  });
  const createAttr = () => start(async () => {
    if (!newAttr) return;
    const vals = newAttr.values.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    const r = await saveAttributeAction(tenantId, null, { code: newAttr.name.trim(), name: newAttr.name.trim(), is_active: true,
      values: vals.map((v) => ({ code: v, value: v, is_active: true })) });
    if (r.status === 'error') return setErr(r.message);
    setAttributes([...attributes, r.data]);
    setNewAttr(null);
  });

  const updV = (i: number, patch: Partial<VariantInput>) => set('variants', f.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const setVariantValue = (variantIndex: number, attributeId: string, valueId: string) => {
    const variant = f.variants[variantIndex];
    const values = variant.values.map((value) => value.attribute_id === attributeId ? { ...value, value_id: valueId } : value);
    updV(variantIndex, { values });
  };
  const removeVariant = async (i: number) => {
    const variant = f.variants[i];
    const used = !!variant.id && txVariant.has(variant.id);
    if (used || f.variants.length <= 1) return;
    if (!(await confirmAction(`گونه‌ی «${label(variant) || 'بدون نام'}» حذف شود؟`, { danger: true, confirmLabel: 'حذف گونه' }))) return;
    set('variants', f.variants.filter((_, j) => j !== i));
    setChecked(new Set());
    setEditingVariant(null);
  };
  const basePrice = (v: VariantInput) => v.prices.find((p) => p.price_list_id === defaultList?.id && !p.unit_id)?.price ?? '';
  const setBasePrice = (v: VariantInput, price: string): PriceInput[] => {
    const others = v.prices.filter((p) => !(p.price_list_id === defaultList?.id && !p.unit_id));
    return price.trim() === '' || !defaultList ? others : [...others, { price_list_id: defaultList.id, unit_id: null, price, start_date: null, end_date: null, is_active: true }];
  };
  const baseBarcode = (v: VariantInput) => v.barcodes.find((b) => !b.unit_id)?.barcode ?? '';
  const setBaseBarcode = (v: VariantInput, code: string): BarcodeInput[] => {
    const others = v.barcodes.filter((b) => b.unit_id);
    return code.trim() === '' ? others : [{ barcode: code, unit_id: null, is_primary: true }, ...others];
  };
  const bulk = (fn: (v: VariantInput, i: number) => VariantInput) => set('variants', f.variants.map((v, i) => (checked.has(i) ? fn(v, i) : v)));
  const allChecked = f.variants.length > 0 && checked.size === f.variants.length;

  return (
    <Section title="ویژگی‌ها و گونه‌ها" hint="مقادیر هر ویژگی را انتخاب و «تولید گونه‌ها» را بزنید؛ گونه‌های موجود حفظ می‌شوند"
      aside={<button type="button" onClick={() => setNewAttr(newAttr ? null : { name: '', values: '' })} className="flex items-center gap-1 text-xs text-[var(--color-brand-600)] hover:underline"><Plus size={13} /> ویژگی جدید</button>}>
      {err && <Alert variant="danger">{err}</Alert>}
      {newAttr && (
        <div className="flex flex-wrap items-end gap-2 rounded-md bg-[var(--bg-secondary)] p-3">
          <FormField label="نام ویژگی" htmlFor="a_name"><Input id="a_name" value={newAttr.name} onChange={(e) => setNewAttr({ ...newAttr, name: e.target.value })} className="w-40" placeholder="مثلاً رنگ" /></FormField>
          <FormField label="مقادیر (با ویرگول)" htmlFor="a_vals"><Input id="a_vals" value={newAttr.values} onChange={(e) => setNewAttr({ ...newAttr, values: e.target.value })} className="w-72" placeholder="مشکی، سفید، قرمز" /></FormField>
          <Button type="button" size="sm" variant="primary" disabled={!newAttr.name.trim() || pending} onClick={createAttr}>افزودن</Button>
        </div>
      )}
      <div className="space-y-3">
        {attributes.filter((a) => a.is_active).map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-2">
            <span className="w-24 shrink-0 text-sm font-medium">{a.name}</span>
            {a.values.filter((v) => v.is_active).map((v) => {
              const on = (selected[a.id] ?? []).includes(v.id);
              return (
                <button key={v.id} type="button" onClick={() => toggleValue(a.id, v.id)} aria-pressed={on}
                  className={`flex h-8 items-center gap-1 rounded-full border px-3 text-xs ${on ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white' : 'border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]'}`}>
                  {on && <Check size={12} />} {v.value}
                </button>
              );
            })}
          </div>
        ))}
        {attributes.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">هنوز ویژگی‌ای تعریف نشده؛ «ویژگی جدید» را بزنید.</p>}
      </div>
      <Button type="button" variant="secondary" iconStart={<Sparkles size={15} />} loading={pending} onClick={generate}>تولید گونه‌ها</Button>

      {f.variants.length > 0 && (
        <>
          {checked.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-[var(--color-brand-500)]/10 px-3 py-2 text-sm">
              <span>{fa(checked.size)} گونه انتخاب شده</span>
              <MoneyInput className={`${numCls} w-36`} placeholder="قیمت یکسان" currency={defaultList?.currency_code?.replace(/^IRR$/, 'ریال')} value={bulkPrice} onChange={(value) => setBulkPrice(value)} />
              <Button type="button" size="sm" variant="secondary" disabled={!bulkPrice.trim()} onClick={() => bulk((v) => ({ ...v, prices: setBasePrice(v, bulkPrice) }))}>اعمال قیمت</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => bulk((v) => ({ ...v, is_active: true }))}>فعال</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => bulk((v) => ({ ...v, is_active: false }))}>غیرفعال</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => bulk((v, i) => ({ ...v, sku: `${f.code || 'SKU'}-${i + 1}` }))}>SKU خودکار</Button>
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                <tr>
                  <th className="w-10 px-3 py-2"><input type="checkbox" checked={allChecked} onChange={() => setChecked(allChecked ? new Set() : new Set(f.variants.map((_, i) => i)))} aria-label="انتخاب همه" /></th>
                  {['گونه', 'SKU', 'بارکد', `قیمت (${defaultList?.title ?? 'فروش'})`, 'فعال', ''].map((h) => <th key={h || 'actions'} className="px-3 py-2 text-start font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {f.variants.map((v, i) => (
                  <tr key={v.id ?? i} className={`border-t border-[var(--border-primary)] ${v.is_active ? '' : 'opacity-50'}`}>
                    <td className="px-3 py-1.5"><input type="checkbox" checked={checked.has(i)} onChange={() => { const n = new Set(checked); if (n.has(i)) n.delete(i); else n.add(i); setChecked(n); }} aria-label="انتخاب" /></td>
                    <td className="px-3 py-1.5 font-medium">
                      {editingVariant === i ? (
                        <div className="flex min-w-56 flex-wrap gap-2">
                          {f.attribute_ids.map((attributeId) => {
                            const attribute = attributes.find((a) => a.id === attributeId);
                            const current = v.values.find((value) => value.attribute_id === attributeId)?.value_id ?? '';
                            return (
                              <label key={attributeId} className="space-y-1 text-xs font-normal">
                                <span className="block text-[var(--text-tertiary)]">{attribute?.name}</span>
                                <select className={`${selectCls} h-9 min-w-28`} value={current}
                                  onChange={(e) => setVariantValue(i, attributeId, e.target.value)}>
                                  {attribute?.values.filter((value) => value.is_active || value.id === current).map((value) => (
                                    <option key={value.id} value={value.id}>{value.value}</option>
                                  ))}
                                </select>
                              </label>
                            );
                          })}
                          {f.specification_definitions.filter((definition) => definition.scope === 'variant').map((definition) => (
                            <FormField key={definition.id} label={`${definition.label}${definition.unit ? ` (${definition.unit})` : ''}`} required={definition.required}>
                              <div className="min-w-36"><SpecificationValueField definition={definition}
                                value={v.specification_values?.[definition.id] ?? ''}
                                onChange={(value) => updV(i, { specification_values: { ...(v.specification_values ?? {}), [definition.id]: value } })} /></div>
                            </FormField>
                          ))}
                        </div>
                      ) : label(v)}
                      {v.id && txVariant.has(v.id) && <span className="ms-2 text-[10px] text-[var(--text-tertiary)]">(استفاده‌شده)</span>}
                      {!v.id && <span className="ms-2 text-[10px] text-[var(--color-brand-600)]">جدید</span>}
                    </td>
                    <td className="px-3 py-1.5"><input className={`${numCls} w-36 font-mono`} dir="ltr" value={v.sku ?? ''} onChange={(e) => updV(i, { sku: e.target.value })} /></td>
                    <td className="px-3 py-1.5"><input className={`${numCls} w-44 font-mono`} dir="ltr" value={baseBarcode(v)} onChange={(e) => updV(i, { barcodes: setBaseBarcode(v, e.target.value) })} /></td>
                    <td className="px-3 py-1.5"><MoneyInput className={`${numCls} w-36`} currency={defaultList?.currency_code?.replace(/^IRR$/, 'ریال')} value={basePrice(v)} onChange={(value) => updV(i, { prices: setBasePrice(v, value) })} /></td>
                    <td className="px-3 py-1.5"><input type="checkbox" checked={v.is_active} onChange={(e) => updV(i, { is_active: e.target.checked })} aria-label="فعال" /></td>
                    <td className="px-1 py-1.5">
                      <div className="flex items-center">
                        <button type="button" aria-label={editingVariant === i ? 'پایان ویرایش گونه' : 'ویرایش گونه'}
                          title={editingVariant === i ? 'پایان ویرایش' : 'ویرایش ترکیب گونه'} onClick={() => setEditingVariant(editingVariant === i ? null : i)}
                          className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--color-brand-600)]">
                          {editingVariant === i ? <Check size={14} /> : <Pencil size={14} />}
                        </button>
                        {(() => {
                          const used = !!v.id && txVariant.has(v.id);
                          const last = f.variants.length <= 1;
                          const why = used ? 'در اسناد انبار استفاده شده؛ حذف نمی‌شود — تیک «فعال» را بردارید'
                            : last ? 'کالای متغیر دست‌کم یک گونه لازم دارد' : 'حذف گونه';
                          return (
                            <button type="button" aria-label="حذف گونه" title={why} disabled={used || last}
                              onClick={() => void removeVariant(i)}
                              className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-[var(--text-tertiary)]">
                              <Trash2 size={14} />
                            </button>
                          );
                        })()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">گونه‌ی حذف‌شده با ذخیره پاک می‌شود. گونه‌ی «استفاده‌شده» (در اسناد انبار یا انبارگردانی) حذف نمی‌شود و فقط غیرفعال می‌شود. «تولید گونه‌ها» ترکیب‌های حذف‌شده را دوباره می‌سازد.</p>
        </>
      )}
    </Section>
  );
}
