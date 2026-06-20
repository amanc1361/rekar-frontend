'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, Info, Calculator } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { createCouponAction, updateCouponAction } from '@/features/pricing/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { Coupon, CreateCouponRequest, DiscountType } from '@/features/pricing/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  initialCoupon?: Coupon;
};

export function CouponFormClient({ tenantId, mode, initialCoupon }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState<CreateCouponRequest>(() => {
    if (mode === 'edit' && initialCoupon) {
      return {
        code: initialCoupon.code,
        name: initialCoupon.name,
        description: initialCoupon.description,
        discount_type: initialCoupon.discount_type,
        discount_value: initialCoupon.discount_value,
        min_invoice_amount: initialCoupon.min_invoice_amount,
        max_discount_amount: initialCoupon.max_discount_amount,
        valid_from: initialCoupon.valid_from,
        valid_to: initialCoupon.valid_to,
        max_usage_total: initialCoupon.max_usage_total,
        max_usage_per_customer: initialCoupon.max_usage_per_customer,
        is_active: initialCoupon.is_active,
      };
    }
    return {
      code: '',
      name: '',
      description: '',
      discount_type: 'percentage',
      discount_value: '',
      min_invoice_amount: '0',
      max_discount_amount: null,
      valid_from: today,
      valid_to: nextMonth,
      max_usage_total: null,
      max_usage_per_customer: 1,
      is_active: true,
    };
  });
  const [hasMaxDiscount, setHasMaxDiscount] = useState(
    mode === 'edit' && initialCoupon?.max_discount_amount !== null,
  );
  const [hasMaxUsageTotal, setHasMaxUsageTotal] = useState(
    mode === 'edit' && initialCoupon?.max_usage_total !== null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Sample calculation
  const sampleInvoiceAmount = 1000000; // ۱ میلیون ریال نمونه
  const sampleDiscount = useMemo(() => {
    const value = Number(form.discount_value) || 0;
    let disc = form.discount_type === 'percentage'
      ? sampleInvoiceAmount * value / 100
      : value;
    if (hasMaxDiscount && form.max_discount_amount) {
      const max = Number(form.max_discount_amount);
      if (disc > max) disc = max;
    }
    if (disc > sampleInvoiceAmount) disc = sampleInvoiceAmount;
    return disc;
  }, [form, hasMaxDiscount]);

  const handleSubmit = () => {
    if (!form.code.trim()) { setError('کد کوپن الزامی است'); return; }
    if (!form.name.trim()) { setError('نام کوپن الزامی است'); return; }
    if (!form.discount_value || Number(form.discount_value) <= 0) {
      setError('مقدار تخفیف باید مثبت باشد'); return;
    }
    if (form.discount_type === 'percentage' && Number(form.discount_value) > 100) {
      setError('درصد تخفیف نمی‌تواند بیش از ۱۰۰ باشد'); return;
    }
    if (form.valid_to < form.valid_from) {
      setError('تاریخ پایان نمی‌تواند قبل از شروع باشد'); return;
    }
    setError(null);
    const body: CreateCouponRequest = {
      ...form,
      code: form.code.trim().toUpperCase(),
      max_discount_amount: hasMaxDiscount ? form.max_discount_amount : null,
      max_usage_total: hasMaxUsageTotal ? form.max_usage_total : null,
    };
    startTransition(async () => {
      const r = mode === 'create'
        ? await createCouponAction(tenantId, body)
        : await updateCouponAction(tenantId, initialCoupon!.id, body);
      if (r.status === 'error') { setError(r.message); return; }
      router.push(`/tenants/${tenantId}/sales/pricing/coupons`);
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {mode === 'create' ? 'کوپن جدید' : `ویرایش: ${initialCoupon?.code}`}
        </h1>
        <Link href={`/tenants/${tenantId}/sales/pricing/coupons`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Basic Info */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اطلاعات کوپن</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                کد <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                disabled={pending || mode === 'edit'} dir="ltr"
                placeholder="WINTER2024"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums font-mono"
              />
              {mode === 'edit' && (
                <p className="text-xs text-[var(--text-tertiary)] mt-1">کد قابل تغییر نیست</p>
              )}
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                نام <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={pending}
                placeholder="مثلاً: تخفیف نوروز ۱۴۰۳"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">توضیحات</label>
            <input
              type="text" value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Discount Configuration */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">پیکربندی تخفیف</h3>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">نوع تخفیف</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, discount_type: 'percentage' })}
                disabled={pending}
                className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  form.discount_type === 'percentage'
                    ? 'bg-[var(--accent,#3b82f6)] text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                }`}
              >
                درصدی (٪)
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, discount_type: 'fixed' })}
                disabled={pending}
                className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  form.discount_type === 'fixed'
                    ? 'bg-[var(--accent,#3b82f6)] text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                }`}
              >
                مبلغ ثابت (ریال)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              مقدار {form.discount_type === 'percentage' ? '(درصد ۰-۱۰۰)' : '(ریال)'}
              <span className="text-[var(--danger)]"> *</span>
            </label>
            <input
              type="number" min={0}
              max={form.discount_type === 'percentage' ? 100 : undefined}
              step={form.discount_type === 'percentage' ? 0.1 : 1}
              value={form.discount_value} dir="ltr"
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox" checked={hasMaxDiscount}
              onChange={(e) => setHasMaxDiscount(e.target.checked)}
              disabled={pending}
              className="w-4 h-4"
            />
            حداکثر مبلغ تخفیف
          </label>

          {hasMaxDiscount && (
            <div>
              <input
                type="number" min={0}
                value={form.max_discount_amount || ''} dir="ltr"
                onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value || null })}
                disabled={pending}
                placeholder="مبلغ حداکثر (ریال)"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                مفید برای تخفیف درصدی — مثلاً ۱۰٪ ولی حداکثر ۵۰,۰۰۰
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حداقل مبلغ فاکتور برای فعال شدن
            </label>
            <input
              type="number" min={0} value={form.min_invoice_amount || '0'} dir="ltr"
              onChange={(e) => setForm({ ...form, min_invoice_amount: e.target.value })}
              disabled={pending}
              placeholder="۰ = بدون محدودیت"
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            />
          </div>
        </CardContent>
      </Card>

      {/* Validity */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اعتبار زمانی</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                از تاریخ <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={form.valid_from}
                onChange={(value) => setForm({ ...form, valid_from: value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تا تاریخ <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={form.valid_to}
                onChange={(value) => setForm({ ...form, valid_to: value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage Limits */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">محدودیت استفاده</h3>

          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox" checked={hasMaxUsageTotal}
              onChange={(e) => setHasMaxUsageTotal(e.target.checked)}
              disabled={pending}
              className="w-4 h-4"
            />
            حداکثر تعداد کل استفاده
          </label>

          {hasMaxUsageTotal && (
            <input
              type="number" min={1}
              value={form.max_usage_total || ''} dir="ltr"
              onChange={(e) => setForm({ ...form, max_usage_total: parseInt(e.target.value) || null })}
              disabled={pending}
              placeholder="مثلاً ۱۰۰"
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            />
          )}

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حداکثر استفاده per مشتری
            </label>
            <input
              type="number" min={1}
              value={form.max_usage_per_customer} dir="ltr"
              onChange={(e) => setForm({ ...form, max_usage_per_customer: parseInt(e.target.value) || 1 })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            />
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              ۱ = هر مشتری فقط یک بار، ۰ = نامحدود
            </p>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox" checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              disabled={pending}
              className="w-4 h-4"
            />
            کوپن فعال است
          </label>
        </CardContent>
      </Card>

      {/* Preview */}
      {form.discount_value && Number(form.discount_value) > 0 && (
        <Alert variant="info">
          <div className="flex items-start gap-2 text-xs">
            <Calculator size={13} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-medium mb-1">پیش‌نمایش محاسبه:</p>
              <p>
                برای فاکتور <span className="font-medium tabular-nums">{formatNumber(sampleInvoiceAmount)}</span> ریال،
                مبلغ تخفیف:{' '}
                <span className="font-medium tabular-nums text-[var(--success)]">
                  {formatNumber(sampleDiscount)} ریال
                </span>
              </p>
            </div>
          </div>
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Link href={`/tenants/${tenantId}/sales/pricing/coupons`}>
          <Button variant="ghost" iconStart={<X size={14} />}>انصراف</Button>
        </Link>
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          {mode === 'create' ? 'ساخت کوپن' : 'ذخیره تغییرات'}
        </Button>
      </div>
    </div>
  );
}
