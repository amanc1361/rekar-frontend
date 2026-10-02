'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Info, CheckCircle2 } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { createMaintenanceAction } from '@/features/fixedassets/actions';
import { cn } from '@/lib/utils';
import type { Asset, MaintenanceType } from '@/features/fixedassets/types';
import type { Employee } from '@/features/payroll/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

const TYPE_OPTIONS: { value: MaintenanceType; label: string }[] = [
  { value: 'routine',    label: 'نگه‌داری دوره‌ای' },
  { value: 'repair',     label: 'تعمیر' },
  { value: 'overhaul',   label: 'اورهال (اساسی)' },
  { value: 'inspection', label: 'بازرسی' },
];

type Props = {
  tenantId: string;
  assets: Asset[];
  employees: Employee[];
};

export function CreateMaintenanceForm({ tenantId, assets, employees }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [assetId, setAssetId] = useState(assets[0]?.id ?? '');
  const [type, setType] = useState<MaintenanceType>('repair');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('0');
  const [vendor, setVendor] = useState('');
  const [capitalize, setCapitalize] = useState(false);
  const [performedBy, setPerformedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!assetId) {
      setError('انتخاب دارایی الزامی است');
      return;
    }
    if (!description.trim()) {
      setError('شرح تعمیر الزامی است');
      return;
    }
    if (!date) {
      setError('تاریخ الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await createMaintenanceAction(tenantId, {
        asset_id: assetId,
        maintenance_type: type,
        maintenance_date: date,
        description: description.trim(),
        cost: cost || '0',
        vendor: vendor.trim() || undefined,
        capitalize,
        performed_by: performedBy || undefined,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/maintenance/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 max-w-3xl">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">دارایی و نوع تعمیر</h2>
          <FormField label="دارایی" required>
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              required
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.asset_no} — {a.name} ({a.category_name})
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="نوع" required>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MaintenanceType)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </FormField>
            <FormField label="تاریخ تعمیر" required>
              <JalaliDateInput value={date} onChange={(isoDate) => setDate(isoDate)} required />
            </FormField>
            <FormField label="شرح تعمیر" required className="md:col-span-2">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="مثلاً تعویض روغن و فیلتر هوا" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">هزینه و نحوه ثبت</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="هزینه (ریال)">
              <Input type="number" value={cost} onChange={(e) => setCost(e.target.value)} dir="ltr" min={0} />
            </FormField>
            <FormField label="تأمین‌کننده/تعمیرکار">
              <Input value={vendor} onChange={(e) => setVendor(e.target.value)} />
            </FormField>
            <FormField label="انجام‌دهنده (پرسنل داخلی)" className="md:col-span-2">
              <select
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                <option value="">— هیچ‌کدام —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.full_name} — {e.personnel_code}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="نحوه ثبت در حسابداری">
            <label
              className={cn(
                'relative block overflow-hidden rounded-md border-2 p-4 pe-10 cursor-pointer transition-all mb-2',
                'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                !capitalize
                  ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                  : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
              )}
            >
              <input
                type="radio"
                name="capitalize"
                checked={!capitalize}
                onChange={() => setCapitalize(false)}
                className="sr-only"
              />
              {!capitalize && (
                <>
                  <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                  <CheckCircle2 size={18} className="absolute end-3 top-4 text-[var(--color-brand-500)]" aria-hidden="true" />
                </>
              )}
              <div className="font-semibold text-sm">هزینه عادی</div>
              <div className={cn('text-xs mt-1', !capitalize ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]')}>
                مبلغ به حساب «هزینه تعمیرات» منظور می‌شود (Dr 513x)
              </div>
            </label>
            <label
              className={cn(
                'relative block overflow-hidden rounded-md border-2 p-4 pe-10 cursor-pointer transition-all',
                'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                capitalize
                  ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                  : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
              )}
            >
              <input
                type="radio"
                name="capitalize"
                checked={capitalize}
                onChange={() => setCapitalize(true)}
                className="sr-only"
              />
              {capitalize && (
                <>
                  <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                  <CheckCircle2 size={18} className="absolute end-3 top-4 text-[var(--color-brand-500)]" aria-hidden="true" />
                </>
              )}
              <div className="font-semibold text-sm flex items-center gap-2">
                تعمیر سرمایه‌ای (capitalize)
              </div>
              <div className={cn('text-xs mt-1', capitalize ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]')}>
                مبلغ به بهای تمام‌شده دارایی اضافه می‌شود و در آینده مستهلک می‌گردد (Dr 111x)
              </div>
            </label>
          </FormField>

          <FormField label="یادداشت">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>

          {Number(cost) > 0 && (
            <div className="rounded-md bg-[var(--bg-secondary)] p-3 flex items-start gap-2 text-sm">
              <Info size={14} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
              <span className="text-[var(--text-tertiary)]">
                {capitalize
                  ? 'با ثبت، بهای دارایی افزایش می‌یابد و سند Dr دارایی / Cr صندوق صادر می‌شود.'
                  : 'با ثبت، سند Dr هزینه تعمیر / Cr صندوق صادر می‌شود.'}
              </span>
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
          ثبت تعمیر
        </Button>
      </div>
    </form>
  );
}
