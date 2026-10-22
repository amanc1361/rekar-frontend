'use client';

import { useStorePath } from '@/features/store/workspace';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useState, useTransition } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { createServiceAction, deleteServiceAction, listServiceUnitsAction, nextServiceCodeAction, updateServiceAction } from './actions';
import type { Service, ServiceInput } from './types';

/**
 * فرم خدمت: کد (پیشنهاد خودکار، قابل ویرایش)، شرح، فی پیش‌فرض، واحد شمارش (متن آزاد
 * با پیشنهاد از واحدهای قبلی)، وضعیت. backend منبع حقیقت قواعد است.
 */
export function ServiceForm({ tenantId, existing }: { tenantId: string; existing?: Service }) {
  const storePath = useStorePath(tenantId);
  const { can } = usePermissions();
  const router = useRouter();
  const unitsListId = useId();
  const [f, setF] = useState<ServiceInput>({
    code: existing?.code ?? '',
    description: existing?.description ?? '',
    unit_price: existing ? existing.unit_price : '',
    unit: existing?.unit ?? '',
    is_active: existing?.is_active ?? true,
  });
  const [units, setUnits] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ServiceInput>(k: K, v: ServiceInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const base = storePath(`services`);

  useEffect(() => {
    listServiceUnitsAction(tenantId).then((r) => r.status === 'success' && setUnits(r.data));
    if (!existing) nextServiceCodeAction(tenantId).then((r) => r.status === 'success' && setF((p) => (p.code ? p : { ...p, code: r.data.code })));
  }, [tenantId, existing]);

  const clientError = (): string | null => {
    if (!f.description.trim()) return 'شرح خدمت الزامی است';
    if (Number(f.unit_price || 0) < 0) return 'فی خدمت نمی‌تواند منفی باشد';
    if (!f.unit.trim()) return 'واحد شمارش را وارد کنید';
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

  return (
    <form className="max-w-2xl space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {error && <Alert variant="danger">{error}</Alert>}
      <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="کد" htmlFor="s_code" hint="پیشنهاد خودکار (بیشترین کد + ۱)؛ قابل ویرایش">
            <Input id="s_code" dir="ltr" value={f.code} onChange={(e) => set('code', e.target.value)} maxLength={30} />
          </FormField>
          <div className="hidden md:block" />
          <div className="md:col-span-2">
            <FormField label="شرح خدمت" htmlFor="s_desc" required>
              <Input id="s_desc" value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={300} />
            </FormField>
          </div>
          <FormField label="فی خدمت (ریال)" htmlFor="s_price" hint="قیمت پیش‌فرض؛ در خرید و فروش قابل تغییر است">
            <MoneyInput value={f.unit_price} onChange={(v) => set('unit_price', v)} />
          </FormField>
          <FormField label="واحد شمارش" htmlFor="s_unit" required hint="متن دلخواه؛ واحدهای قبلی پیشنهاد می‌شوند">
            <Input id="s_unit" list={unitsListId} autoComplete="off" value={f.unit} onChange={(e) => set('unit', e.target.value)} maxLength={50} />
            <datalist id={unitsListId}>{units.map((u) => <option key={u} value={u} />)}</datalist>
          </FormField>
          <FormField label="وضعیت" htmlFor="s_active">
            <label className="flex h-10 items-center gap-2 text-sm">
              <input id="s_active" type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال
            </label>
          </FormField>
        </div>
      </section>
      <div className="flex justify-between gap-2">
        <div>{existing && can('store:service:delete') && <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} disabled={pending} onClick={remove}>حذف</Button>}</div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push(base)}>انصراف</Button>
          <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
        </div>
      </div>
    </form>
  );
}
