'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { Alert, Button, FormField, Input, SearchableSelect } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { createServiceAction, deleteServiceAction, listServiceUnitsAction, updateServiceAction } from './actions';
import type { CodeMode, Service, ServiceInput, ServiceUnit } from './types';

/**
 * فرم خدمت: کد (اتوماتیک/دستی)، شرح، فی پیش‌فرض، واحد شمارش، وضعیت.
 * backend منبع حقیقت قواعد است؛ همین قواعد اینجا زودتر نشان داده می‌شوند.
 */
export function ServiceForm({ tenantId, existing }: { tenantId: string; existing?: Service }) {
  const router = useRouter();
  const [f, setF] = useState<ServiceInput>({
    code_mode: existing?.code_mode ?? 'auto',
    code: existing?.code_mode === 'manual' ? existing.code : '',
    description: existing?.description ?? '',
    unit_price: existing ? existing.unit_price : '',
    unit_id: existing?.unit_id ?? '',
    is_active: existing?.is_active ?? true,
  });
  const [units, setUnits] = useState<ServiceUnit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ServiceInput>(k: K, v: ServiceInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const base = `/tenants/${tenantId}/store/services`;

  useEffect(() => {
    listServiceUnitsAction(tenantId).then((r) => (r.status === 'success' ? setUnits(r.data) : setError(r.message)));
  }, [tenantId]);

  const clientError = (): string | null => {
    if (f.code_mode === 'manual' && !f.code.trim()) return 'در حالت دستی، کد خدمت الزامی است';
    if (!f.description.trim()) return 'شرح خدمت الزامی است';
    if (Number(f.unit_price || 0) < 0) return 'فی خدمت نمی‌تواند منفی باشد';
    if (!f.unit_id) return 'واحد شمارش را انتخاب کنید';
    return null;
  };

  const save = () => start(async () => {
    const ce = clientError();
    if (ce) return setError(ce);
    setError(null);
    const body: ServiceInput = { ...f, unit_price: f.unit_price || '0' };
    const r = existing ? await updateServiceAction(tenantId, existing.id, body) : await createServiceAction(tenantId, body);
    if (r.status === 'error') return setError(r.message);
    router.push(base);
    router.refresh();
  });

  const remove = async () => {
    if (!existing || !await confirmAction(`خدمت «${existing.description}» حذف شود؟`, { danger: true })) return;
    start(async () => {
      const r = await deleteServiceAction(tenantId, existing.id);
      if (r.status === 'error') return setError(r.message);
      router.push(base);
      router.refresh();
    });
  };

  const autoCode = f.code_mode === 'auto';
  return (
    <form className="max-w-2xl space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}>
      {error && <Alert variant="danger">{error}</Alert>}
      <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="نوع تولید کد" htmlFor="s_mode">
            <div id="s_mode" role="radiogroup" aria-label="نوع تولید کد" className="flex h-10 items-center gap-5 text-sm">
              {([['auto', 'اتوماتیک'], ['manual', 'دستی']] as [CodeMode, string][]).map(([v, l]) => (
                <label key={v} className="flex items-center gap-2">
                  <input type="radio" name="code_mode" value={v} checked={f.code_mode === v} onChange={() => set('code_mode', v)} /> {l}
                </label>
              ))}
            </div>
          </FormField>
          <FormField label="کد" htmlFor="s_code" required={!autoCode}
            hint={autoCode ? (existing?.code_mode === 'auto' ? undefined : 'پس از ذخیره خودکار تعیین می‌شود') : undefined}>
            <Input id="s_code" dir="ltr" disabled={autoCode}
              value={autoCode ? (existing?.code_mode === 'auto' ? existing.code : 'خودکار') : f.code}
              onChange={(e) => set('code', e.target.value)} maxLength={30} />
          </FormField>
          <div className="md:col-span-2">
            <FormField label="شرح خدمت" htmlFor="s_desc" required>
              <Input id="s_desc" value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={300} />
            </FormField>
          </div>
          <FormField label="فی خدمت (ریال)" htmlFor="s_price" hint="قیمت پیش‌فرض؛ در خرید و فروش قابل تغییر است">
            <MoneyInput value={f.unit_price} onChange={(v) => set('unit_price', v)} />
          </FormField>
          <FormField label="واحد شمارش" htmlFor="s_unit" required>
            <SearchableSelect id="s_unit" aria-label="واحد شمارش" placeholder="انتخاب واحد"
              options={units.map((u) => ({ id: u.id, name: u.name }))} value={f.unit_id || null}
              selectedLabel={existing?.unit_name} onChange={(v) => set('unit_id', v ?? '')} />
          </FormField>
          <FormField label="وضعیت" htmlFor="s_active">
            <label className="flex h-10 items-center gap-2 text-sm">
              <input id="s_active" type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال
            </label>
          </FormField>
        </div>
      </section>
      <div className="flex justify-between gap-2">
        <div>{existing && <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} disabled={pending} onClick={remove}>حذف</Button>}</div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push(base)}>انصراف</Button>
          <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
        </div>
      </div>
    </form>
  );
}
