'use client';

import { useState, useTransition, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Info, CheckCircle2 } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { createAssetAction } from '@/features/fixedassets/actions';
import { cn, formatNumber } from '@/lib/utils';
import type { AssetCategory, DepreciationMethod } from '@/features/fixedassets/types';
import type { Employee } from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  categories: AssetCategory[];
  employees: Employee[];
};

const METHOD_OPTIONS: { value: DepreciationMethod; label: string; hint: string }[] = [
  { value: 'straight_line',       label: 'خطی',         hint: 'مبلغ ماهانه ثابت' },
  { value: 'declining',           label: 'نزولی',        hint: 'با نرخ ثابت بر مانده دفتری' },
  { value: 'units_of_production', label: 'واحد تولید',   hint: 'بر اساس میزان استفاده' },
];

export function CreateAssetForm({ tenantId, categories, employees }: Props) {
  const router = useRouter();

  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [assetNo, setAssetNo] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [serialNo, setSerialNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [inServiceDate, setInServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [acquisitionCost, setAcquisitionCost] = useState('0');
  const [salvageValue, setSalvageValue] = useState('0');
  const [method, setMethod] = useState<DepreciationMethod>('straight_line');
  const [usefulLifeYears, setUsefulLifeYears] = useState('5');
  const [decliningRate, setDecliningRate] = useState('0.20');
  const [totalUnits, setTotalUnits] = useState('0');
  const [location, setLocation] = useState('');
  const [custodianId, setCustodianId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId),
    [categories, categoryId],
  );

  // وقتی category عوض می‌شود، پیش‌فرض‌های آن را پر کن
  useEffect(() => {
    if (!selectedCategory) return;
    setMethod(selectedCategory.default_dep_method);
    setUsefulLifeYears(String(selectedCategory.default_useful_life_years));
    // ارزش اسقاط محاسبه بر اساس درصد
    const salvagePct = Number(selectedCategory.default_salvage_percent);
    const cost = Number(acquisitionCost);
    if (salvagePct > 0 && cost > 0) {
      setSalvageValue(String(Math.round((cost * salvagePct) / 100)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId]);

  // پیش‌نمایش استهلاک ماهانه (تخمینی)
  const monthlyDep = useMemo(() => {
    const cost = Number(acquisitionCost);
    const salvage = Number(salvageValue);
    const years = Number(usefulLifeYears);
    if (cost <= 0 || years <= 0) return 0;
    const months = years * 12;
    const base = cost - salvage;
    if (base <= 0) return 0;
    if (method === 'straight_line') {
      return Math.round(base / months);
    }
    if (method === 'declining') {
      const rate = Number(decliningRate);
      return rate > 0 ? Math.round((cost * rate) / 12) : 0;
    }
    // units_of_production نمی‌توان از پیش تخمین زد
    return 0;
  }, [acquisitionCost, salvageValue, usefulLifeYears, method, decliningRate]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!categoryId) {
      setError('انتخاب گروه دارایی الزامی است');
      return;
    }
    if (!name.trim()) {
      setError('نام دارایی الزامی است');
      return;
    }
    const cost = Number(acquisitionCost);
    if (!cost || cost <= 0) {
      setError('بهای تمام‌شده باید مثبت باشد');
      return;
    }
    const salvage = Number(salvageValue) || 0;
    if (salvage >= cost) {
      setError('ارزش اسقاط نمی‌تواند بیش از بهای تمام‌شده باشد');
      return;
    }
    const years = parseInt(usefulLifeYears);
    if (!years || years < 1) {
      setError('عمر مفید نامعتبر است');
      return;
    }
    if (method === 'declining' && (!Number(decliningRate) || Number(decliningRate) <= 0)) {
      setError('نرخ نزولی باید مثبت باشد');
      return;
    }
    if (method === 'units_of_production' && (!Number(totalUnits) || Number(totalUnits) <= 0)) {
      setError('کل واحدهای قابل تولید باید مثبت باشد');
      return;
    }
    if (inServiceDate < purchaseDate) {
      setError('تاریخ بهره‌برداری نمی‌تواند قبل از خرید باشد');
      return;
    }

    startTransition(async () => {
      const r = await createAssetAction(tenantId, {
        category_id: categoryId,
        asset_no: assetNo.trim() || undefined,
        name: name.trim(),
        description: description.trim() || undefined,
        serial_no: serialNo.trim() || undefined,
        purchase_date: purchaseDate,
        in_service_date: inServiceDate,
        acquisition_cost: acquisitionCost,
        salvage_value: salvageValue || '0',
        depreciation_method: method,
        useful_life_months: years * 12,
        declining_rate: method === 'declining' ? decliningRate : '0',
        total_units: method === 'units_of_production' ? totalUnits : '0',
        location: location.trim() || undefined,
        custodian_employee_id: custodianId || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/assets/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 max-w-3xl">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">اطلاعات اولیه</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="گروه دارایی" required>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="شماره دارایی" hint="خالی = خودکار">
              <Input value={assetNo} onChange={(e) => setAssetNo(e.target.value)} placeholder="FA-000001" dir="ltr" />
            </FormField>
            <FormField label="نام دارایی" required className="md:col-span-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label="شماره سریال">
              <Input value={serialNo} onChange={(e) => setSerialNo(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="محل استقرار">
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="مثلاً انبار مرکزی" />
            </FormField>
            <FormField label="توضیحات" className="md:col-span-2">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
            <FormField label="پرسنل امانت‌دار" className="md:col-span-2">
              <select
                value={custodianId}
                onChange={(e) => setCustodianId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                <option value="">— هیچ‌کدام —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.full_name} — {e.personnel_code}</option>
                ))}
              </select>
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">تاریخ‌ها و مبالغ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تاریخ خرید" required>
              <JalaliDateInput value={purchaseDate} onChange={(isoDate) => setPurchaseDate(isoDate)} required />
            </FormField>
            <FormField label="تاریخ بهره‌برداری" required hint="شروع استهلاک">
              <JalaliDateInput value={inServiceDate} onChange={(isoDate) => setInServiceDate(isoDate)} required />
            </FormField>
            <FormField label="بهای تمام‌شده (ریال)" required>
              <Input type="number" value={acquisitionCost} onChange={(e) => setAcquisitionCost(e.target.value)} dir="ltr" min={0} required />
            </FormField>
            <FormField label="ارزش اسقاط (ریال)" hint="در پایان عمر مفید">
              <Input type="number" value={salvageValue} onChange={(e) => setSalvageValue(e.target.value)} dir="ltr" min={0} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">پارامترهای استهلاک</h2>
          <FormField label="روش استهلاک" required>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {METHOD_OPTIONS.map((m) => (
                <label
                  key={m.value}
                  className={cn(
                    'relative block min-h-[5.5rem] overflow-hidden rounded-md border-2 p-3 pe-10 text-start cursor-pointer transition-all',
                    'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                    method === m.value
                      ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] shadow-sm'
                      : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                  )}
                >
                  <input
                    type="radio"
                    name="method"
                    value={m.value}
                    checked={method === m.value}
                    onChange={() => setMethod(m.value)}
                    className="sr-only"
                  />
                  {method === m.value && (
                    <>
                      <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                      <CheckCircle2
                        size={18}
                        className="absolute end-3 top-3 text-[var(--color-brand-500)]"
                        aria-hidden="true"
                      />
                    </>
                  )}
                  <div className="font-semibold">{m.label}</div>
                  <div
                    className={cn(
                      'text-xs mt-1',
                      method === m.value ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]',
                    )}
                  >
                    {m.hint}
                  </div>
                </label>
              ))}
            </div>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="عمر مفید (سال)" required>
              <Input type="number" value={usefulLifeYears} onChange={(e) => setUsefulLifeYears(e.target.value)} dir="ltr" min={1} max={100} required />
            </FormField>
            {method === 'declining' && (
              <FormField label="نرخ سالانه (کسری)" required hint="مثل ۰.۲ برای ۲۰٪">
                <Input type="number" value={decliningRate} onChange={(e) => setDecliningRate(e.target.value)} dir="ltr" min={0} max={1} step="0.01" required />
              </FormField>
            )}
            {method === 'units_of_production' && (
              <FormField label="کل واحدهای قابل تولید" required>
                <Input type="number" value={totalUnits} onChange={(e) => setTotalUnits(e.target.value)} dir="ltr" min={1} required />
              </FormField>
            )}
          </div>

          {monthlyDep > 0 && (
            <div className="rounded-md bg-[var(--bg-secondary)] p-3 flex items-center gap-2 text-sm">
              <Info size={14} className="text-[var(--brand-primary)] shrink-0" />
              <span className="text-[var(--text-tertiary)]">استهلاک ماهانه تخمینی:</span>
              <span className="font-bold tabular-nums">{formatNumber(monthlyDep)} ریال</span>
            </div>
          )}
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ذخیره دارایی
        </Button>
      </div>
    </form>
  );
}
