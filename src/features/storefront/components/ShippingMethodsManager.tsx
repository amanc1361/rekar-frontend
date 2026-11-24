'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Truck, Pencil, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui';
import { toFa } from '@/lib/utils/format';
import {
  createShippingMethodAction,
  updateShippingMethodAction,
  deleteShippingMethodAction,
  type ShippingMethod,
  type ShippingMethodInput,
} from '@/features/storefront/actions/shipping';

type Props = {
  tenantId: string;
  methods: ShippingMethod[];
};

const COST_TYPE_LABELS: Record<string, string> = {
  flat: 'هزینه ثابت',
  free: 'رایگان',
  threshold: 'رایگان بالای آستانه',
};

const emptyForm: ShippingMethodInput = {
  name: '',
  description: '',
  cost_type: 'flat',
  base_cost: '0',
  free_above: '',
  estimated_days: '',
  is_active: true,
  sort_order: 0,
};

function toToman(irr: string): string {
  const n = Math.round(Number(irr) / 10);
  return toFa(n.toLocaleString('en-US'));
}

export function ShippingMethodsManager({ tenantId, methods }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ShippingMethodInput>(emptyForm);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function openCreate() {
    setForm(emptyForm);
    setEditId(null);
    setShowForm(true);
    setMsg(null);
  }

  function openEdit(m: ShippingMethod) {
    setForm({
      name: m.name,
      description: m.description,
      cost_type: m.cost_type,
      base_cost: m.base_cost,
      free_above: m.free_above ?? '',
      estimated_days: m.estimated_days,
      is_active: m.is_active,
      sort_order: m.sort_order,
    });
    setEditId(m.id);
    setShowForm(true);
    setMsg(null);
  }

  function save() {
    if (!form.name.trim()) {
      setMsg({ type: 'error', text: 'نام روش ارسال الزامی است' });
      return;
    }
    const payload: ShippingMethodInput = {
      ...form,
      free_above: form.cost_type === 'threshold' && form.free_above ? form.free_above : null,
      base_cost: form.cost_type === 'free' ? '0' : form.base_cost,
    };
    startTransition(async () => {
      const r = editId
        ? await updateShippingMethodAction(tenantId, editId, payload)
        : await createShippingMethodAction(tenantId, payload);
      if (r.status === 'success') {
        setShowForm(false);
        router.refresh();
      } else {
        setMsg({ type: 'error', text: r.message });
      }
    });
  }

  async function remove(m: ShippingMethod) {
    if (!await confirmAction(`روش ارسال «${m.name}» حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deleteShippingMethodAction(tenantId, m.id);
      if (r.status === 'success') router.refresh();
      else setMsg({ type: 'error', text: r.message });
    });
  }

  const inputClass = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 text-sm';
  const labelClass = 'block text-sm text-[var(--text-secondary)] mb-1';

  return (
    <div className="space-y-4">
      {msg && <Alert variant={msg.type === 'error' ? 'danger' : 'success'}>{msg.text}</Alert>}

      {!showForm && (
        <div className="flex justify-end">
          <Button iconStart={<Plus size={16} />} onClick={openCreate}>
            افزودن روش ارسال
          </Button>
        </div>
      )}

      {/* فرم ساخت/ویرایش */}
      {showForm && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{editId ? 'ویرایش روش ارسال' : 'روش ارسال جدید'}</h3>
              <button onClick={() => setShowForm(false)} className="text-[var(--text-tertiary)]">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>نام روش ارسال *</label>
                <input
                  className={inputClass} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثلاً پست پیشتاز"
                />
              </div>
              <div>
                <label className={labelClass}>مدت تخمینی تحویل</label>
                <input
                  className={inputClass} value={form.estimated_days}
                  onChange={(e) => setForm({ ...form, estimated_days: e.target.value })}
                  placeholder="مثلاً ۲ تا ۳ روز کاری"
                />
              </div>
              <div>
                <label className={labelClass}>نوع هزینه</label>
                <select
                  className={inputClass} value={form.cost_type}
                  onChange={(e) => setForm({ ...form, cost_type: e.target.value as ShippingMethodInput['cost_type'] })}
                >
                  <option value="flat">هزینه ثابت</option>
                  <option value="free">رایگان</option>
                  <option value="threshold">رایگان بالای آستانه</option>
                </select>
              </div>
              {form.cost_type !== 'free' && (
                <div>
                  <label className={labelClass}>هزینه پایه (ریال)</label>
                  <MoneyInput
                    className={inputClass} value={form.base_cost}
                    onChange={(value) => setForm({ ...form, base_cost: value })}
                  />
                </div>
              )}
              {(form.cost_type === 'threshold' || form.cost_type === 'flat') && (
                <div>
                  <label className={labelClass}>
                    رایگان برای سفارش بالای (ریال) {form.cost_type === 'flat' ? '(اختیاری)' : ''}
                  </label>
                  <MoneyInput
                    className={inputClass} value={form.free_above ?? ''}
                    onChange={(value) => setForm({ ...form, free_above: value })}
                    placeholder="خالی = بدون آستانه"
                  />
                </div>
              )}
              <div>
                <label className={labelClass}>ترتیب نمایش</label>
                <input
                  className={inputClass} type="number" value={form.sort_order ?? 0}
                  onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>توضیحات</label>
              <input
                className={inputClass} value={form.description ?? ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox" checked={form.is_active ?? true}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              فعال
            </label>

            <div className="flex gap-2">
              <Button onClick={save} disabled={pending}>{editId ? 'ذخیره تغییرات' : 'ایجاد'}</Button>
              <Button variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>انصراف</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* لیست روش‌ها */}
      {methods.length === 0 && !showForm ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-2 text-[var(--text-tertiary)]">
            <Truck size={32} />
            <span className="text-sm">هنوز روش ارسالی تعریف نشده است</span>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {methods.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-4 flex items-start gap-3 sm:items-center sm:gap-4">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg flex-shrink-0"
                  style={{ backgroundColor: 'color-mix(in oklch, var(--accent) 12%, transparent)', color: 'var(--accent)' }}
                >
                  <Truck size={20} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{m.name}</span>
                    {!m.is_active && (
                      <span className="text-xs rounded px-1.5 py-0.5 bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]">غیرفعال</span>
                    )}
                  </div>
                  <div className="text-sm text-[var(--text-tertiary)] mt-0.5 break-words">
                    {COST_TYPE_LABELS[m.cost_type]}
                    {m.cost_type !== 'free' && ` — ${toToman(m.base_cost)} تومان`}
                    {m.free_above && ` (رایگان بالای ${toToman(m.free_above)} تومان)`}
                    {m.estimated_days && ` — ${m.estimated_days}`}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button
                    size="sm" variant="ghost"
                    iconStart={<Pencil size={14} />}
                    onClick={() => openEdit(m)} disabled={pending}
                    aria-label="ویرایش"
                  >
                    <span className="hidden sm:inline">ویرایش</span>
                  </Button>
                  <Button
                    size="sm" variant="ghost"
                    iconStart={<Trash2 size={14} />}
                    onClick={() => remove(m)} disabled={pending}
                    aria-label="حذف"
                  >
                    <span className="hidden sm:inline">حذف</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
