'use client';

import { useState, useTransition } from 'react';
import { Plus, Trash2, Save, Ruler, Check } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { replaceProductUnitsAction } from '@/features/inventory/actions';
import type { Product, ProductUnit } from '@/types/api';

type Props = {
  tenantId: string;
  product: Product;
};

type EditableUnit = {
  uid: string;
  unit_name: string;
  conversion_to_base: string;
  barcode: string;
};

function rowFromUnit(u: ProductUnit): EditableUnit {
  return {
    uid: u.id,
    unit_name: u.unit_name,
    conversion_to_base: u.conversion_to_base,
    barcode: u.barcode ?? '',
  };
}

function emptyUnit(): EditableUnit {
  return {
    uid: Math.random().toString(36).slice(2, 9),
    unit_name: '',
    conversion_to_base: '',
    barcode: '',
  };
}

/**
 * ProductUnitsPanel — مدیریت واحدهای فرعی کالا.
 * واحد پایه ثابت است (product.base_unit). واحدهای فرعی هرکدام ضریب تبدیل دارند.
 * مثال: واحد پایه «عدد»، واحد فرعی «کارتن» با ضریب ۱۲.
 */
export function ProductUnitsPanel({ tenantId, product }: Props) {
  const [units, setUnits] = useState<EditableUnit[]>(
    (product.units ?? []).map(rowFromUnit)
  );
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();

  const updateRow = (idx: number, patch: Partial<EditableUnit>) => {
    setUnits((prev) => prev.map((u, i) => (i === idx ? { ...u, ...patch } : u)));
    setSaved(false);
  };

  const addRow = () => { setUnits((prev) => [...prev, emptyUnit()]); setSaved(false); };
  const removeRow = (idx: number) => { setUnits((prev) => prev.filter((_, i) => i !== idx)); setSaved(false); };

  const save = () => {
    setError(null);
    // اعتبارسنجی محلی
    const cleaned = units
      .map((u) => ({ ...u, unit_name: u.unit_name.trim() }))
      .filter((u) => u.unit_name !== '');
    for (const u of cleaned) {
      const conv = Number(u.conversion_to_base);
      if (isNaN(conv) || conv <= 0) {
        setError(`ضریب تبدیل واحد «${u.unit_name}» باید عددی بزرگ‌تر از صفر باشد`);
        return;
      }
    }
    const names = cleaned.map((u) => u.unit_name);
    if (new Set(names).size !== names.length) {
      setError('نام واحدها نباید تکراری باشد');
      return;
    }

    startTransition(async () => {
      const res = await replaceProductUnitsAction(
        tenantId,
        product.id,
        cleaned.map((u) => ({
          unit_name: u.unit_name,
          conversion_to_base: u.conversion_to_base,
          barcode: u.barcode || undefined,
        }))
      );
      if (res.status === 'success') {
        setUnits(res.data.map(rowFromUnit));
        setSaved(true);
      } else {
        setError(res.message);
      }
    });
  };

  return (
    <div className="mt-6 p-5 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)]">
      <div className="flex items-center gap-2 mb-1">
        <Ruler size={18} className="text-[var(--color-brand-600)]" />
        <h2 className="text-base font-semibold text-[var(--text-primary)]">واحدهای فرعی</h2>
      </div>
      <p className="text-xs text-[var(--text-tertiary)] mb-4">
        واحد پایه‌ی این کالا «<span className="font-medium text-[var(--text-secondary)]">{product.base_unit}</span>» است.
        می‌توانید واحدهای فرعی با ضریب تبدیل تعریف کنید — مثلاً «کارتن» با ضریب ۱۲ یعنی هر کارتن = ۱۲ {product.base_unit}.
      </p>

      {units.length > 0 && (
        <div className="rounded-lg border border-[var(--border-primary)] overflow-hidden mb-3">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="px-3 py-2 text-start font-medium">نام واحد</th>
                <th className="px-3 py-2 text-start font-medium">ضریب به {product.base_unit}</th>
                <th className="px-3 py-2 text-start font-medium">بارکد (اختیاری)</th>
                <th className="px-3 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {units.map((u, idx) => (
                <tr key={u.uid} className="border-t border-[var(--border-primary)]">
                  <td className="px-3 py-2">
                    <Input
                      value={u.unit_name}
                      onChange={(e) => updateRow(idx, { unit_name: e.target.value })}
                      placeholder="مثلاً کارتن"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      dir="ltr"
                      value={u.conversion_to_base}
                      onChange={(e) => updateRow(idx, { conversion_to_base: e.target.value })}
                      placeholder="12"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={u.barcode}
                      onChange={(e) => updateRow(idx, { barcode: e.target.value })}
                      placeholder="—"
                      dir="ltr"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="text-[var(--danger)] hover:opacity-70 p-1"
                      aria-label="حذف واحد"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {units.length === 0 && (
        <p className="text-sm text-[var(--text-tertiary)] py-4 text-center border border-dashed border-[var(--border-primary)] rounded-lg mb-3">
          واحد فرعی‌ای تعریف نشده — برای فروش/خرید با واحدهای مختلف، واحد اضافه کنید
        </p>
      )}

      {error && (
        <p className="text-sm text-[var(--danger)] mb-3">{error}</p>
      )}

      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={addRow} iconStart={<Plus size={15} />}>
          افزودن واحد
        </Button>
        <Button onClick={save} loading={saving} iconStart={saved ? <Check size={15} /> : <Save size={15} />}>
          {saved ? 'ذخیره شد' : 'ذخیره واحدها'}
        </Button>
      </div>
    </div>
  );
}
