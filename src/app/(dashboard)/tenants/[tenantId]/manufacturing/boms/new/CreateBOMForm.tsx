'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Save } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { VariantPicker } from '@/features/inventory/components/VariantPicker';
import type { VariantInfo } from '@/features/inventory/catalog/types';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { createBOMAction } from '@/features/manufacturing/actions';
import { getProductDetailAction } from '@/features/inventory/catalog/actions';
import type { Product } from '@/types/api';

type ItemRow = {
  uid: string;
  component: Product | null;
  variant: VariantInfo | null;
  quantity: string;
  unit: string;
  /** واحد از واحدهای تعریف‌شده‌ی خود کالا (به انبار وصل؛ حواله به همین واحد ثبت و انبار به واحد اصلی تبدیل می‌کند) */
  unit_id: string;
  units: { unit_id: string; unit_name: string; conversion_factor: string; is_base: boolean }[];
  wastage_percent: string;
  notes: string;
};

function newRow(): ItemRow {
  return {
    uid: Math.random().toString(36).slice(2),
    component: null, variant: null,
    quantity: '',
    unit: '',
    unit_id: '',
    units: [],
    wastage_percent: '0',
    notes: '',
  };
}

export function CreateBOMForm({ tenantId }: { tenantId: string }) {
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [outputVariant, setOutputVariant] = useState<VariantInfo | null>(null);
  const [code, setCode] = useState('');
  const [purpose, setPurpose] = useState<'production' | 'rework'>('production');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [version, setVersion] = useState('1.0');
  const [outputQuantity, setOutputQuantity] = useState('1');
  const [minutesPerUnit, setMinutesPerUnit] = useState('0');
  const [outputUnit, setOutputUnit] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<ItemRow[]>([newRow()]);

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function updateRow(uid: string, patch: Partial<ItemRow>) {
    setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function removeRow(uid: string) {
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.uid !== uid) : rs));
  }

  function addRow() {
    setRows((rs) => [...rs, newRow()]);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!product) {
      setError('محصول هدف الزامی است');
      return;
    }
    if (!code.trim()) {
      setError('کد BOM الزامی است');
      return;
    }
    if (!name.trim()) {
      setError('نام فرمول الزامی است');
      return;
    }
    if (!outputUnit.trim()) {
      setError('واحد خروجی الزامی است');
      return;
    }

    const items = rows
      .filter((r) => r.component && r.quantity.trim())
      .map((r) => ({
        component_product_id: r.component!.id,
        component_variant_id: r.variant?.variant_id || undefined,
        quantity: r.quantity.trim(),
        unit: r.units.find((u) => u.unit_id === r.unit_id)?.unit_name ?? (r.unit.trim() || (r.component?.base_unit ?? 'عدد')),
        unit_id: r.unit_id || null,
        wastage_percent: r.wastage_percent.trim() || '0',
        notes: r.notes.trim(),
      }));

    if (items.length === 0 && purpose !== 'rework') {
      setError('حداقل یک ماده اولیه باید تعریف شود');
      return;
    }
    // چک self-reference در فرانت
    if (items.some((it) => it.component_product_id === product.id)) {
      setError('محصول نمی‌تواند ماده اولیه‌ی خودش باشد');
      return;
    }

    startTransition(async () => {
      const r = await createBOMAction(tenantId, {
        purpose, product_id: product.id,output_variant_id:outputVariant?.variant_id || undefined,
        code: code.trim(),
        name: name.trim(),
        description: description.trim(),
        version: version.trim() || '1.0',
        output_quantity: outputQuantity.trim() || '1',
        minutes_per_unit: minutesPerUnit.trim() || '0',
        output_unit: outputUnit.trim(),
        is_default: isDefault,
        is_active: isActive,
        notes: notes.trim(),
        items,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/boms/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات کلی</h2>

          <FormField label="محصول هدف" required>
            <ProductPicker
              tenantId={tenantId}
              value={product}
              onChange={(p) => { setProduct(p); setOutputVariant(null); }}
              placeholder="جستجوی محصول..."
            />
          </FormField>

          {product && <details><summary className="text-sm cursor-pointer">گونه خروجی (اختیاری)</summary><div className="mt-2"><VariantPicker tenantId={tenantId} value={outputVariant} onChange={(v) => { if (v && v.product_id !== product.id) { setError('گونه خروجی باید متعلق به محصول هدف باشد'); return; } setOutputVariant(v); }} /></div></details>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="کد فرمول" required>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="مثل: BOM-001"
                dir="ltr"
                required
              />
            </FormField>
            <FormField label="نام فرمول" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثل: فرمول صندلی چوبی نسخه استاندارد"
                required
              />
            </FormField>
          </div>

          <FormField label="توضیحات">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="نسخه" hint="مثل 1.0">
              <Input value={version} onChange={(e) => setVersion(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="مقدار خروجی" required hint="این فرمول چند واحد محصول می‌سازد">
              <Input
                type="number"
                value={outputQuantity}
                onChange={(e) => setOutputQuantity(e.target.value)}
                dir="ltr"
                min={0}
                step="0.0001"
                required
              />
            </FormField>
            <FormField label="زمان تولید هر واحد (دقیقه)"><Input type="number" min={0} step="0.0001" value={minutesPerUnit} onChange={(e) => setMinutesPerUnit(e.target.value)} /></FormField>
            <FormField label="واحد خروجی" required>
              <Input
                value={outputUnit}
                onChange={(e) => setOutputUnit(e.target.value)}
                placeholder="عدد / کیلو / متر"
                required
              />
            </FormField>
          </div>

          <div className="flex gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span className="text-sm">فرمول پیش‌فرض برای این محصول</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span className="text-sm">فعال</span>
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">مواد اولیه</h2>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={purpose === 'rework'} onChange={e => setPurpose(e.target.checked ? 'rework' : 'production')} />فرمول مواد تکمیلی دوباره‌کاری</label>
            {purpose === 'rework' && <p className="text-sm text-[var(--text-tertiary)]">فقط مواد اضافی تعمیر را وارد کنید؛ خالی بودن فهرست مجاز است. محصول معیوب از ارتباط دستور با رسید مبدأ به نیاز مواد اضافه می‌شود. بدون تعیین مبدأ، دستور تأیید نمی‌شود.</p>}
            <Button type="button" variant="outline" size="sm" onClick={addRow} iconStart={<Plus size={13} />}>
              افزودن ماده
            </Button>
          </div>

          <div className="space-y-2">
            {rows.map((r, idx) => (
              <div
                key={r.uid}
                className="grid grid-cols-12 gap-2 items-end rounded-md border border-[var(--border-secondary)] p-3"
              >
                <div className="col-span-12 md:col-span-4">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">ماده {idx + 1}</label>
                  <ProductPicker
                    tenantId={tenantId}
                    value={r.component}
                    onChange={(p) => {
                      updateRow(r.uid, { component: p, variant: null, unit: p?.base_unit ?? '', unit_id: '', units: [] });
                      if (p) {
                        // واحدهای خود کالا؛ پیش‌فرض واحد اصلی
                        getProductDetailAction(tenantId, p.id).then((res) => {
                          if (res.status !== 'success') return;
                          const units = res.data.units.filter((u) => u.is_active !== false)
                            .map((u) => ({ unit_id: u.unit_id, unit_name: u.unit_name, conversion_factor: u.conversion_factor, is_base: u.is_base }));
                          const base = units.find((u) => u.is_base) ?? units[0];
                          updateRow(r.uid, { units, unit_id: base?.unit_id ?? '', unit: base?.unit_name ?? (p.base_unit ?? '') });
                        });
                      }
                    }}
                    placeholder="جستجوی ماده..."
                  />
                  {r.component && <details className="mt-2"><summary className="text-xs cursor-pointer">گونه ماده (اختیاری)</summary><VariantPicker tenantId={tenantId} value={r.variant} compact onChange={(v) => { if (v && v.product_id !== r.component!.id) { setError('گونه ماده باید متعلق به کالای انتخابی باشد'); return; } updateRow(r.uid, { variant: v }); }} /></details>}
                </div>
                <div className="col-span-4 md:col-span-2">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">مقدار</label>
                  <Input
                    type="number"
                    value={r.quantity}
                    onChange={(e) => updateRow(r.uid, { quantity: e.target.value })}
                    dir="ltr"
                    min={0}
                    step="0.0001"
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">واحد</label>
                  {r.units.length > 0 ? (
                    <select
                      value={r.unit_id}
                      onChange={(e) => updateRow(r.uid, { unit_id: e.target.value, unit: r.units.find((u) => u.unit_id === e.target.value)?.unit_name ?? '' })}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
                      aria-label="واحد"
                    >
                      {r.units.map((u) => (
                        <option key={u.unit_id} value={u.unit_id}>
                          {u.unit_name}{u.is_base ? ' (اصلی)' : ` (= ${u.conversion_factor} ${r.units.find((x) => x.is_base)?.unit_name ?? ''})`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input value={r.unit} disabled placeholder="ابتدا ماده را انتخاب کنید" />
                  )}
                </div>
                <div className="col-span-4 md:col-span-2">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">ضایعات (٪)</label>
                  <Input
                    type="number"
                    value={r.wastage_percent}
                    onChange={(e) => updateRow(r.uid, { wastage_percent: e.target.value })}
                    dir="ltr"
                    min={0}
                    max={100}
                    step="0.01"
                  />
                </div>
                <div className="col-span-10 md:col-span-1">
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
                  <Input
                    value={r.notes}
                    onChange={(e) => updateRow(r.uid, { notes: e.target.value })}
                  />
                </div>
                <div className="col-span-2 md:col-span-1 flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() => removeRow(r.uid)}
                    disabled={rows.length === 1}
                    className="p-2 rounded-md text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
                    title="حذف"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <FormField label="یادداشت کلی">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ذخیره فرمول
        </Button>
      </div>
    </form>
  );
}
