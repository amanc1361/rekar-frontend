'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import { variantColumnKey } from './presets';
import type { TemplateColumn, VariantAttributeChoice } from './types';

export function VariantColumnPicker({ attributes, columns, onChange, loading, error, onRetry }: {
  attributes: VariantAttributeChoice[]; columns: TemplateColumn[]; onChange: (v: TemplateColumn[]) => void;
  loading: boolean; error: string | null; onRetry: () => void;
}) {
  const [selected, setSelected] = useState('');
  const available = attributes.filter((a) => !columns.some((c) => c.key === variantColumnKey(a.id)));
  const value = available.some((a) => a.id === selected) ? selected : available[0]?.id ?? '';
  const add = () => {
    const attribute = available.find((a) => a.id === value);
    if (!attribute || columns.length >= 64) return;
    const next = [...columns];
    let index = next.findIndex((c) => c.key === 'description') + 1;
    while (next[index]?.key.startsWith('variant:')) index++;
    next.splice(index, 0, { key: variantColumnKey(attribute.id), label: attribute.name, visible: true, width: 8 });
    onChange(next);
    setSelected('');
  };
  return <div className="space-y-2 rounded-md border border-[var(--border-secondary)] p-2">
    <p className="text-xs font-semibold">ستون ویژگی گونهٔ کالا</p>
    {loading ? <p className="text-xs">در حال دریافت ویژگی‌ها…</p> : error ?
      <div className="text-xs text-[var(--danger)]">{error} <Button size="sm" variant="ghost" onClick={onRetry}>تلاش مجدد</Button></div> :
      available.length ? <div className="flex items-center gap-2">
        <select aria-label="ویژگی گونه برای ستون چاپ" value={value} onChange={(e) => setSelected(e.target.value)} className="h-8 min-w-0 flex-1 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs">
          {available.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <Button size="sm" variant="outline" onClick={add} disabled={columns.length >= 64} iconStart={<Plus size={13} />}>افزودن ستون</Button>
      </div> : <p className="text-xs text-[var(--text-tertiary)]">{attributes.length ? 'همهٔ ویژگی‌ها به ستون‌ها اضافه شده‌اند.' : 'ابتدا ویژگی‌های کالای متغیر، مثل رنگ و سایز، را در کاتالوگ کالا تعریف کنید.'}</p>}
    <p className="text-[11px] text-[var(--text-tertiary)]">مقدار هر ستون از گونهٔ انتخاب‌شده در ردیف فاکتور خوانده می‌شود. برای خدمات، کالای بدون این ویژگی و اسناد قدیمی فاقد اطلاعات ذخیره‌شده، خانه خالی است.</p>
  </div>;
}
