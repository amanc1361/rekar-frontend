'use client';

// فرم کارت دارایی (ساخت/ویرایش) — اطلاعات شناسایی، گروه، پارامترهای استهلاک، محل، تحویل‌گیرنده، مرکز هزینه

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input, Textarea } from '@/components/ui';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { createAssetAction, updateAssetAction } from '../actions';
import type { Asset, Category, Custodian, Location, Method } from '../types';
import { METHOD } from './labels';
import { DetailSelect, NativeSelect } from './ui';

type Props = { tenantId: string; categories: Category[]; locations: Location[]; custodians: Custodian[]; asset?: Asset };

export function AssetForm({ tenantId, categories, locations, custodians, asset }: Props) {
  const router = useRouter();
  const locked = !!asset?.has_financial_events;
  const [f, setF] = useState({
    title: asset?.title ?? '', asset_tag: asset?.asset_tag ?? '', category_id: asset?.category_id ?? '',
    useful_life_months: asset ? String(asset.useful_life_months) : '', depreciation_method: (asset?.depreciation_method ?? '') as Method | '',
    declining_rate: asset?.declining_rate ?? '', salvage_value: asset?.salvage_value ?? '',
    location_id: asset?.location_id ?? '', custodian_id: asset?.custodian_id ?? '', cost_center_detail_id: asset?.cost_center_detail_id ?? '',
    serial_no: asset?.serial_no ?? '', manufacturer: asset?.manufacturer ?? '', model: asset?.model ?? '',
    description: asset?.description ?? '', notes: asset?.notes ?? '',
  });
  const [ccName, setCcName] = useState(asset?.cost_center_name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof f>) => setF((p) => ({ ...p, ...patch }));

  // پیش‌فرض‌های گروه (فقط ساخت)
  useEffect(() => {
    if (asset || !f.category_id) return;
    const c = categories.find((x) => x.id === f.category_id);
    if (c) set({ useful_life_months: String(c.default_useful_life_months), depreciation_method: c.default_method, declining_rate: c.default_declining_rate });
  }, [f.category_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    setError(null);
    if (!f.title.trim()) return setError('عنوان دارایی الزامی است');
    if (!f.category_id) return setError('گروه دارایی را انتخاب کنید');
    const body = {
      ...f, useful_life_months: Number(f.useful_life_months) || undefined, salvage_value: f.salvage_value || '0', declining_rate: f.declining_rate || '0',
      location_id: f.location_id || null, custodian_id: f.custodian_id || null, cost_center_detail_id: f.cost_center_detail_id || null,
    };
    start(async () => {
      const r = asset ? await updateAssetAction(tenantId, asset.id, body) : await createAssetAction(tenantId, body);
      if (r.status === 'error') return setError(r.message);
      router.push(`/tenants/${tenantId}/fixed-assets/assets/${r.data.id}`);
    });
  };

  const activeCats = categories.filter((c) => c.is_active || c.id === f.category_id);
  return (
    <Card>
      <CardContent className="space-y-6 p-6">
        {error && <Alert variant="danger">{error}</Alert>}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField label="عنوان دارایی" required htmlFor="fa_title">
            <Input id="fa_title" value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
          </FormField>
          <FormField label="گروه دارایی" required htmlFor="fa_cat" hint={locked ? 'دارایی دارای رویداد مالی: گروه قفل است' : undefined}>
            <NativeSelect id="fa_cat" value={f.category_id} onChange={(v) => set({ category_id: v })}>
              <option value="">انتخاب گروه…</option>
              {activeCats.map((c) => <option key={c.id} value={c.id} disabled={locked && c.id !== asset?.category_id}>{c.code} — {c.name}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="پلاک اموال" htmlFor="fa_tag" hint="شماره‌ی پلاک فیزیکی (یکتا)">
            <Input id="fa_tag" value={f.asset_tag} onChange={(e) => set({ asset_tag: e.target.value })} dir="ltr" />
          </FormField>
        </section>
        <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <FormField label="روش استهلاک" htmlFor="fa_method">
            <NativeSelect id="fa_method" value={f.depreciation_method} onChange={(v) => set({ depreciation_method: v as Method })}>
              <option value="">پیش‌فرض گروه</option>
              {(Object.keys(METHOD) as Method[]).map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="عمر مفید (ماه)" htmlFor="fa_life">
            <Input id="fa_life" inputMode="numeric" value={f.useful_life_months} onChange={(e) => set({ useful_life_months: e.target.value.replace(/\D/g, '') })} dir="ltr" />
          </FormField>
          {f.depreciation_method === 'declining_balance' && (
            <FormField label="نرخ سالانه‌ی نزولی (٪)" htmlFor="fa_rate">
              <Input id="fa_rate" inputMode="decimal" value={f.declining_rate} onChange={(e) => set({ declining_rate: e.target.value })} dir="ltr" />
            </FormField>
          )}
          <FormField label="ارزش اسقاط (ریال)">
            <MoneyInput value={f.salvage_value} onChange={(v) => set({ salvage_value: v })} />
          </FormField>
        </section>
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField label="محل استقرار" htmlFor="fa_loc">
            <NativeSelect id="fa_loc" value={f.location_id} onChange={(v) => set({ location_id: v })}>
              <option value="">—</option>
              {locations.filter((l) => l.is_active || l.id === f.location_id).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="تحویل‌گیرنده / مسئول" htmlFor="fa_cust">
            <NativeSelect id="fa_cust" value={f.custodian_id} onChange={(v) => set({ custodian_id: v })}>
              <option value="">—</option>
              {custodians.filter((c) => c.is_active || c.id === f.custodian_id).map((c) => <option key={c.id} value={c.id}>{c.name}{c.title ? ` (${c.title})` : ''}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="مرکز هزینه" hint="هزینه‌ی استهلاک به این مرکز ثبت می‌شود">
            <DetailSelect tenantId={tenantId} kind="cost_center" value={f.cost_center_detail_id || null} label={ccName}
              onChange={(id, name) => { set({ cost_center_detail_id: id ?? '' }); setCcName(name); }} />
          </FormField>
        </section>
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField label="شماره سریال" htmlFor="fa_serial"><Input id="fa_serial" value={f.serial_no} onChange={(e) => set({ serial_no: e.target.value })} dir="ltr" /></FormField>
          <FormField label="سازنده" htmlFor="fa_mfr"><Input id="fa_mfr" value={f.manufacturer} onChange={(e) => set({ manufacturer: e.target.value })} /></FormField>
          <FormField label="مدل" htmlFor="fa_model"><Input id="fa_model" value={f.model} onChange={(e) => set({ model: e.target.value })} /></FormField>
        </section>
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="شرح" htmlFor="fa_desc"><Textarea id="fa_desc" rows={2} value={f.description} onChange={(e) => set({ description: e.target.value })} /></FormField>
          <FormField label="یادداشت" htmlFor="fa_notes"><Textarea id="fa_notes" rows={2} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></FormField>
        </section>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={() => router.back()}>انصراف</Button>
          <Button type="button" onClick={submit} loading={pending} iconStart={<Save size={14} />}>{asset ? 'ذخیره' : 'ثبت کارت دارایی'}</Button>
        </div>
      </CardContent>
    </Card>
  );
}
