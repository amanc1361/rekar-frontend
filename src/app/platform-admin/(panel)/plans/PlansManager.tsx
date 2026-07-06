'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Pencil, Trash2, X, Package, Percent, Users as UsersIcon, Tag, CheckCircle2,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createAdminPlanAction, updateAdminPlanAction, deleteAdminPlanAction,
} from '@/features/platform-admin/actions';
import { cn, toFa } from '@/lib/utils';
import type { AdminModule, PlanItem, PlanInput, ModuleFeature } from '@/features/platform-admin/types';

type Props = {
  initialPlans: PlanItem[];
  modules: AdminModule[];
  features?: ModuleFeature[];
};

const EMPTY_FORM: PlanInput = {
  code: '',
  name: '',
  description: '',
  duration_days: 30,
  price_irr: 0,
  discount_percent: 0,
  is_active: true,
  modules: [],
  features: [],
  max_users: 5,
  display_order: 0,
};

function toToman(irr: number): string {
  return toFa(Math.round(irr / 10).toLocaleString('en-US'));
}

export function PlansManager({ initialPlans, modules, features = [] }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanInput>(EMPTY_FORM);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMsg(null);
    setShowForm(true);
  }

  function openEdit(p: PlanItem) {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      description: p.description,
      duration_days: p.duration_days,
      price_irr: p.price_irr,
      discount_percent: p.discount_percent,
      is_active: p.is_active,
      modules: [...(p.modules ?? [])],
      features: [...(p.features ?? [])],
      max_users: p.max_users,
      display_order: p.display_order,
    });
    setMsg(null);
    setShowForm(true);
  }

  function toggleModule(code: string) {
    setForm((f) => {
      const removing = f.modules.includes(code);
      return {
        ...f,
        modules: removing ? f.modules.filter((m) => m !== code) : [...f.modules, code],
        // اگر ماژول حذف شد، زیرمجموعه‌هایش هم از لیست features خارج شوند
        features: removing
          ? f.features.filter((fc) => !features.some((mf) => mf.module_code === code && mf.feature_code === fc))
          : f.features,
      };
    });
  }

  function toggleFeature(featureCode: string) {
    setForm((f) => ({
      ...f,
      features: f.features.includes(featureCode)
        ? f.features.filter((x) => x !== featureCode)
        : [...f.features, featureCode],
    }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!form.name.trim()) {
      setMsg({ type: 'error', text: 'نام پلن الزامی است' });
      return;
    }
    if (!editingId && !form.code?.trim()) {
      setMsg({ type: 'error', text: 'کد پلن الزامی است' });
      return;
    }
    startTransition(async () => {
      const r = editingId
        ? await updateAdminPlanAction(editingId, form)
        : await createAdminPlanAction(form);
      if (r.status === 'error') {
        setMsg({ type: 'error', text: r.message });
      } else {
        setShowForm(false);
        router.refresh();
      }
    });
  }

  async function onDelete(p: PlanItem) {
    if (!await confirmAction(`پلن «${p.name}» حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deleteAdminPlanAction(p.id);
      if (r.status === 'error') {
        setMsg({ type: 'error', text: r.message });
      } else {
        router.refresh();
      }
    });
  }

  const moduleName = (code: string) => modules.find((m) => m.code === code)?.name ?? code;

  return (
    <div className="space-y-5">
      {msg && (
        <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>
      )}

      {!showForm && (
        <div className="flex justify-end">
          <Button onClick={openCreate} iconStart={<Plus size={15} />}>
            افزودن پلن جدید
          </Button>
        </div>
      )}

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Package size={16} />
                {editingId ? 'ویرایش پلن' : 'پلن جدید'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="نام پلن" required>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="مثل: حرفه‌ای"
                    required
                  />
                </FormField>
                <FormField label="کد پلن" required hint={editingId ? 'کد قابل تغییر نیست' : 'انگلیسی، یکتا'}>
                  <Input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="pro"
                    dir="ltr"
                    disabled={!!editingId}
                    required={!editingId}
                  />
                </FormField>
              </div>

              <FormField label="توضیحات">
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="توضیح کوتاه درباره این پلن"
                />
              </FormField>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <FormField label="قیمت (تومان)" hint="قیمت پایه">
                  <Input
                    type="number"
                    value={String(Math.round(form.price_irr / 10))}
                    onChange={(e) => setForm({ ...form, price_irr: Number(e.target.value) * 10 })}
                    dir="ltr"
                    min={0}
                  />
                </FormField>
                <FormField label="تخفیف (درصد)" hint="۰ تا ۱۰۰">
                  <Input
                    type="number"
                    value={String(form.discount_percent)}
                    onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })}
                    dir="ltr"
                    min={0}
                    max={100}
                  />
                </FormField>
                <FormField label="مدت (روز)" hint="۳۰ = ماهانه، ۳۶۵ = سالانه">
                  <Input
                    type="number"
                    value={String(form.duration_days)}
                    onChange={(e) => setForm({ ...form, duration_days: Number(e.target.value) })}
                    dir="ltr"
                    min={1}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="حداکثر کاربر" hint="۰ = نامحدود">
                  <Input
                    type="number"
                    value={String(form.max_users)}
                    onChange={(e) => setForm({ ...form, max_users: Number(e.target.value) })}
                    dir="ltr"
                    min={0}
                  />
                </FormField>
                <FormField label="ترتیب نمایش">
                  <Input
                    type="number"
                    value={String(form.display_order)}
                    onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                    dir="ltr"
                  />
                </FormField>
              </div>

              {/* انتخاب ماژول‌ها */}
              <div>
                <label className="block text-sm font-medium mb-2">ماژول‌های فعال در این پلن</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {modules.map((m) => {
                    const selected = form.modules.includes(m.code);
                    return (
                      <label
                        key={m.code}
                        className={cn(
                          'relative flex items-center gap-2 rounded-md border-2 p-2.5 pe-9 cursor-pointer transition-all',
                          selected
                            ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                            : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--interactive-hover)]',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleModule(m.code)}
                          className="h-4 w-4 accent-[var(--color-brand-500)] cursor-pointer"
                        />
                        {selected && (
                          <CheckCircle2 size={16} className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--color-brand-500)]" aria-hidden="true" />
                        )}
                        <span className="text-sm select-none">{m.name}</span>
                      </label>
                    );
                  })}
                  {modules.length === 0 && (
                    <p className="col-span-full text-sm text-[var(--text-tertiary)] py-2">
                      ماژولی برای انتخاب وجود ندارد.
                    </p>
                  )}
                </div>
              </div>

              {/* انتخاب زیرمجموعه‌ها (اختیاری) — فقط برای ماژول‌های انتخاب‌شده */}
              {form.modules.length > 0 && features.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-1">زیرمجموعه‌های شامل پلن (اختیاری)</label>
                  <p className="text-xs text-[var(--text-tertiary)] mb-3">
                    اگر برای یک ماژول هیچ زیرمجموعه‌ای انتخاب نکنید، همه‌ی زیرمجموعه‌های آن ماژول در دسترس خواهند بود.
                    با انتخاب، فقط موارد انتخاب‌شده در دسترس قرار می‌گیرند.
                  </p>
                  <div className="space-y-3">
                    {form.modules.map((mc) => {
                      const modFeatures = features.filter((f) => f.module_code === mc);
                      if (modFeatures.length === 0) return null;
                      const modName = modules.find((m) => m.code === mc)?.name ?? mc;
                      return (
                        <div key={mc} className="rounded-md border border-[var(--border-primary)] p-3">
                          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">{modName}</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {modFeatures.map((f) => {
                              const checked = form.features.includes(f.feature_code);
                              return (
                                <label
                                  key={f.feature_code}
                                  className="flex items-center gap-2 text-sm cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleFeature(f.feature_code)}
                                    className="h-4 w-4 accent-[var(--color-brand-500)] cursor-pointer"
                                  />
                                  <span className="select-none">{f.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* فعال بودن */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span className="text-sm">این پلن فعال و قابل خرید باشد</span>
              </label>

              {/* پیش‌نمایش قیمت نهایی */}
              {form.discount_percent > 0 && form.price_irr > 0 && (
                <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-sm">
                  قیمت نهایی پس از {toFa(form.discount_percent)}٪ تخفیف:{' '}
                  <span className="font-bold text-[var(--brand-success)]">
                    {toToman(Math.round(form.price_irr * (1 - form.discount_percent / 100)))} تومان
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-secondary)]">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>
                  انصراف
                </Button>
                <Button type="submit" loading={pending}>
                  {editingId ? 'ذخیره تغییرات' : 'ایجاد پلن'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* لیست پلن‌ها */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {initialPlans.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base">{p.name}</h3>
                    <Badge variant="default" size="sm">{p.code}</Badge>
                    {p.is_active ? (
                      <Badge variant="success" size="sm">فعال</Badge>
                    ) : (
                      <Badge variant="warning" size="sm">غیرفعال</Badge>
                    )}
                  </div>
                  {p.description && (
                    <p className="text-sm text-[var(--text-tertiary)] mt-1">{p.description}</p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-primary)] hover:bg-[var(--interactive-hover)]"
                    title="ویرایش"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => onDelete(p)}
                    className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)]"
                    title="حذف"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* قیمت */}
              <div className="mt-3 flex items-baseline gap-2">
                {p.discount_percent > 0 ? (
                  <>
                    <span className="text-lg font-bold text-[var(--brand-success)] tabular-nums">
                      {toToman(p.final_price)}
                    </span>
                    <span className="text-sm text-[var(--text-tertiary)] line-through tabular-nums">
                      {toToman(p.price_irr)}
                    </span>
                    <Badge variant="danger" size="sm">
                      <Percent size={10} /> {toFa(p.discount_percent)}٪ تخفیف
                    </Badge>
                  </>
                ) : (
                  <span className="text-lg font-bold tabular-nums">{toToman(p.price_irr)}</span>
                )}
                <span className="text-xs text-[var(--text-tertiary)]">
                  تومان / {toFa(p.duration_days)} روز
                </span>
              </div>

              {/* محدودیت‌ها */}
              <div className="mt-3 flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
                <span className="flex items-center gap-1">
                  <UsersIcon size={12} />
                  {p.max_users === 0 ? 'کاربر نامحدود' : `حداکثر ${toFa(p.max_users)} کاربر`}
                </span>
                <span className="flex items-center gap-1">
                  <Tag size={12} />
                  {toFa((p.modules ?? []).length)} ماژول
                </span>
              </div>

              {/* ماژول‌ها */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(p.modules ?? []).length === 0 ? (
                  <span className="text-xs text-[var(--text-tertiary)]">بدون ماژول</span>
                ) : (
                  (p.modules ?? []).map((code) => (
                    <span
                      key={code}
                      className="text-xs px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                    >
                      {moduleName(code)}
                    </span>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {initialPlans.length === 0 && !showForm && (
        <Card>
          <CardContent className="p-8 text-center text-[var(--text-tertiary)]">
            هنوز پلنی تعریف نشده است. با دکمه «افزودن پلن جدید» شروع کنید.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
