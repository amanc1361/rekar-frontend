'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Save, AlertCircle, TrendingUp, TrendingDown, CheckCircle2 } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { createDisposalAction } from '@/features/fixedassets/actions';
import { cn, formatNumber } from '@/lib/utils';
import type { Asset, DisposalType } from '@/features/fixedassets/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  assets: Asset[];
};

const TYPE_OPTIONS: { value: DisposalType; label: string; hint: string; allowsAmount: boolean }[] = [
  { value: 'sale',      label: 'فروش',       hint: 'فروش به خریدار با مبلغ مشخص', allowsAmount: true },
  { value: 'scrap',     label: 'اوراق',      hint: 'فروش به‌عنوان قطعات یا فلز ضایعاتی', allowsAmount: true },
  { value: 'write_off', label: 'معدوم‌سازی',  hint: 'خروج بدون درآمد (دارایی غیرقابل استفاده)', allowsAmount: false },
  { value: 'transfer',  label: 'انتقال',     hint: 'انتقال به شعبه/انبار دیگر (بدون مبلغ مالی)', allowsAmount: false },
];

export function CreateDisposalForm({ tenantId, assets }: Props) {
  const router = useRouter();

  const [assetId, setAssetId] = useState(assets[0]?.id ?? '');
  const [type, setType] = useState<DisposalType>('sale');
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().slice(0, 10));
  const [saleAmount, setSaleAmount] = useState('0');
  const [buyerName, setBuyerName] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === assetId),
    [assets, assetId],
  );
  const typeMeta = TYPE_OPTIONS.find((t) => t.value === type)!;

  // پیش‌نمایش سود/زیان
  const preview = useMemo(() => {
    if (!selectedAsset) return null;
    const cost = Number(selectedAsset.acquisition_cost);
    const accDep = Number(selectedAsset.accumulated_depreciation);
    const bookValue = cost - accDep;
    const sale = typeMeta.allowsAmount ? Number(saleAmount) || 0 : 0;
    const gainLoss = sale - bookValue;
    return { cost, accDep, bookValue, sale, gainLoss };
  }, [selectedAsset, saleAmount, typeMeta]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!assetId) {
      setError('انتخاب دارایی الزامی است');
      return;
    }
    if (!disposalDate) {
      setError('تاریخ واگذاری الزامی است');
      return;
    }

    startTransition(async () => {
      const r = await createDisposalAction(tenantId, {
        asset_id: assetId,
        disposal_type: type,
        disposal_date: disposalDate,
        sale_amount: typeMeta.allowsAmount ? saleAmount : '0',
        buyer_name: buyerName.trim() || undefined,
        reason: reason.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/disposals/${r.data.id}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 max-w-3xl">
      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="font-semibold">دارایی و نوع واگذاری</h2>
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

          <FormField label="نوع واگذاری" required>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {TYPE_OPTIONS.map((t) => (
                <label
                  key={t.value}
                  className={cn(
                    'relative block min-h-[5rem] overflow-hidden rounded-md border-2 p-3 pe-9 cursor-pointer transition-all',
                    'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                    type === t.value
                      ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] shadow-sm'
                      : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={t.value}
                    checked={type === t.value}
                    onChange={() => setType(t.value)}
                    className="sr-only"
                  />
                  {type === t.value && (
                    <>
                      <span className="absolute inset-y-0 end-0 w-1 bg-[var(--color-brand-500)]" />
                      <CheckCircle2 size={17} className="absolute end-2.5 top-3 text-[var(--color-brand-500)]" aria-hidden="true" />
                    </>
                  )}
                  <div className="font-semibold text-sm">{t.label}</div>
                  <div className={cn('text-xs mt-1', type === t.value ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]')}>
                    {t.hint}
                  </div>
                </label>
              ))}
            </div>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تاریخ واگذاری" required>
              <JalaliDateInput value={disposalDate} onChange={(isoDate) => setDisposalDate(isoDate)} required />
            </FormField>
            {typeMeta.allowsAmount && (
              <FormField label="مبلغ دریافتی (ریال)">
                <Input type="number" value={saleAmount} onChange={(e) => setSaleAmount(e.target.value)} dir="ltr" min={0} />
              </FormField>
            )}
            {typeMeta.allowsAmount && (
              <FormField label="نام خریدار" className="md:col-span-2">
                <Input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} />
              </FormField>
            )}
            <FormField label="دلیل / توضیحات" className="md:col-span-2">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      {preview && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <AlertCircle size={15} className="text-[var(--brand-primary)]" />
              پیش‌نمایش سند
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="بهای تمام‌شده" value={preview.cost} />
              <Stat label="استهلاک انباشته" value={preview.accDep} color="text-[var(--brand-danger)]" />
              <Stat label="ارزش دفتری" value={preview.bookValue} color="text-[var(--brand-primary)]" />
              <Stat label="مبلغ واگذاری" value={preview.sale} bold />
            </div>
            <div className={`rounded-md p-3 flex items-center justify-between ${
              preview.gainLoss > 0
                ? 'bg-[var(--brand-success)]/10'
                : preview.gainLoss < 0
                  ? 'bg-[var(--brand-danger)]/10'
                  : 'bg-[var(--bg-secondary)]'
            }`}>
              <span className="text-sm font-medium flex items-center gap-2">
                {preview.gainLoss > 0 ? (
                  <><TrendingUp size={14} className="text-[var(--brand-success)]" /> سود واگذاری</>
                ) : preview.gainLoss < 0 ? (
                  <><TrendingDown size={14} className="text-[var(--brand-danger)]" /> زیان واگذاری</>
                ) : (
                  <>بدون سود/زیان</>
                )}
              </span>
              <span className={`text-lg font-bold tabular-nums ${
                preview.gainLoss > 0 ? 'text-[var(--brand-success)]' : preview.gainLoss < 0 ? 'text-[var(--brand-danger)]' : ''
              }`}>
                {formatNumber(Math.abs(preview.gainLoss))} ریال
              </span>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">
              با ثبت این فرم، دارایی به وضعیت «{type === 'scrap' || type === 'write_off' ? 'معدوم‌شده' : 'واگذار شده'}» می‌رود
              و سند حسابداری به‌طور خودکار صادر می‌شود.
            </p>
          </CardContent>
        </Card>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ثبت واگذاری
        </Button>
      </div>
    </form>
  );
}

function Stat({ label, value, color, bold }: { label: string; value: number; color?: string; bold?: boolean }) {
  return (
    <div>
      <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
      <div className={`tabular-nums mt-1 ${bold ? 'text-base font-bold' : 'text-sm font-medium'} ${color ?? ''}`}>
        {formatNumber(value)}
      </div>
    </div>
  );
}
