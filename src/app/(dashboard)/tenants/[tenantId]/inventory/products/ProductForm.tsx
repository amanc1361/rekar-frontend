'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2, Lock, ArrowLeft, Check } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  createProductAction, updateProductAction, deleteProductAction, nextProductCodeAction,
} from '@/features/inventory/actions';
import { ProductImageUpload } from '@/features/inventory/components/ProductImageUpload';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { PRODUCT_TYPE_LABELS, VALUATION_LABELS, COMMON_UNITS, ALL_COMMON_UNITS } from '@/features/inventory/helpers';
import type { Product, ProductCategory } from '@/types/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  product?: Product;
  categories: ProductCategory[];
};

/**
 * ProductForm — فرم ساخت/ویرایش کالا
 *
 * کد کالا: در ساخت، خودکار پیشنهاد می‌شود (بر اساس کد گروه کالا) و قابل تغییر است؛
 * در ویرایش هم قابل تغییر است به شرط یکتا بودن (سرور کد تکراری را رد می‌کند).
 * در حالت edit، نوع و روش قیمت‌گذاری قابل تغییر نیستند.
 */
export function ProductForm({ tenantId, mode, product, categories }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  // پس از ساخت موفق در حالت create: شناسه کالای ساخته‌شده برای مرحله‌ی عکس
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);

  // Fields
  const [code, setCode] = useState(product?.code ?? '');
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '');
  const [productType, setProductType] = useState(product?.product_type ?? 'goods');
  const [baseUnit, setBaseUnit] = useState(product?.base_unit ?? 'عدد');
  // اگر واحد فعلی در لیست رایج نباشد، حالت «سایر» (تایپ دستی) فعال می‌شود
  const [customUnit, setCustomUnit] = useState(
    product?.base_unit ? !ALL_COMMON_UNITS.includes(product.base_unit) : false
  );
  const [valuationMethod, setValuationMethod] = useState(product?.valuation_method ?? 'weighted_average');
  const [trackStock, setTrackStock] = useState(product?.track_stock ?? true);
  const [trackingMode, setTrackingMode] = useState(product?.tracking_mode ?? 'none');
  const [minStock, setMinStock] = useState(product?.min_stock_level ?? '0');
  const [reorderPoint, setReorderPoint] = useState(product?.reorder_point ?? '');
  const [barcode, setBarcode] = useState(product?.barcode ?? '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [taxRate, setTaxRate] = useState(product?.tax_rate ?? '0');
  const [isActive, setIsActive] = useState(product?.is_active ?? true);

  // کد پیشنهادی خودکار (فقط ساخت): با تغییر گروه کالا دوباره گرفته می‌شود،
  // مگر کاربر کد را دستی عوض کرده باشد.
  const codeTouchedRef = useRef(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeNonce, setCodeNonce] = useState(0);
  useEffect(() => {
    if (mode !== 'create' || codeTouchedRef.current) return;
    let cancelled = false;
    setCodeLoading(true);
    nextProductCodeAction(tenantId, categoryId || null).then((r) => {
      if (cancelled || codeTouchedRef.current) return;
      if (r.status === 'success') setCode(r.data);
    }).finally(() => { if (!cancelled) setCodeLoading(false); });
    return () => { cancelled = true; };
  }, [mode, tenantId, categoryId, codeNonce]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim()) {
      setError('نام کالا الزامی است');
      return;
    }
    if (mode === 'edit' && !code.trim()) {
      setError('کد کالا نمی‌تواند خالی باشد');
      return;
    }

    startTransition(async () => {
      if (mode === 'create') {
        const result = await createProductAction(tenantId, {
          code: code.trim(), name: name.trim(), description,
          category_id: categoryId || null,
          product_type: productType,
          base_unit: baseUnit,
          valuation_method: valuationMethod,
          track_stock: trackStock,
          tracking_mode: trackingMode,
          min_stock_level: minStock,
          reorder_point: reorderPoint || null,
          barcode, sku, tax_rate: taxRate,
        });
        if (result.status === 'success') {
          // به‌جای redirect فوری، مرحله‌ی افزودن عکس را نمایش می‌دهیم
          setCreatedProductId(result.data.id);
          setSuccess('کالا با موفقیت ساخته شد. اکنون می‌توانید عکس اضافه کنید.');
        } else {
          setError(result.message ?? 'خطا در ساخت کالا');
        }
      } else {
        const result = await updateProductAction(tenantId, product!.id, {
          code: code.trim(),
          name: name.trim(), description,
          category_id: categoryId || null,
          base_unit: baseUnit,
          tracking_mode: trackingMode,
          min_stock_level: minStock,
          reorder_point: reorderPoint || null,
          barcode, sku, tax_rate: taxRate,
          is_active: isActive,
        });
        if (result.status === 'success') {
          setSuccess('کالا با موفقیت به‌روزرسانی شد');
          router.refresh();
        } else {
          setError(result.message ?? 'خطا در به‌روزرسانی');
        }
      }
    });
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!await confirmAction(`کالای "${product.name}" حذف خواهد شد. مطمئن هستید؟\n\nنکته: کالاهایی که حرکت موجودی دارند قابل حذف نیستند — به جای آن غیرفعال کنید.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteProductAction(tenantId, product.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/inventory/products`);
      } else {
        setError(result.message ?? 'خطا در حذف');
      }
    });
  };

  // مرحله‌ی افزودن عکس پس از ساخت موفق کالا (فقط در حالت create)
  if (createdProductId) {
    return (
      <div className="space-y-5">
        <Alert variant="success">
          کالای «{name}» ساخته شد. در صورت تمایل عکس کالا را اضافه کنید یا این مرحله را رد کنید.
        </Alert>

        <Card>
          <CardContent className="p-5">
            <ProductImageUpload
              tenantId={tenantId}
              productId={createdProductId}
            />
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            iconStart={<Check size={16} />}
            onClick={() => router.push(`/tenants/${tenantId}/inventory/products/${createdProductId}`)}
          >
            پایان و مشاهده کالا
          </Button>
          <Button
            type="button"
            variant="ghost"
            iconStart={<Save size={16} />}
            onClick={() => {
              // ساخت کالای دیگر: ریست فرم
              setCreatedProductId(null);
              setSuccess(null);
              setError(null);
              setCode(''); setName(''); setDescription('');
              codeTouchedRef.current = false; setCodeNonce((n) => n + 1);
              setCategoryId(''); setBarcode(''); setSku('');
              setMinStock('0'); setReorderPoint(''); setTaxRate('0');
            }}
          >
            افزودن کالای دیگر
          </Button>
          <Button
            type="button"
            variant="ghost"
            iconStart={<ArrowLeft size={16} />}
            onClick={() => router.push(`/tenants/${tenantId}/inventory/products`)}
          >
            بازگشت به فهرست کالاها
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">اطلاعات اصلی</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
              label="کد کالا"
              required={mode === 'edit'}
              htmlFor="p_code"
              hint={mode === 'create'
                ? (codeLoading ? 'در حال محاسبه‌ی کد…' : 'خودکار (بر اساس کد گروه کالا)؛ در صورت نیاز تغییر دهید')
                : 'قابل تغییر؛ کد نباید تکراری باشد'}
            >
              <Input
                id="p_code" value={code} dir="ltr"
                onChange={(e) => { codeTouchedRef.current = true; setCode(e.target.value); }}
                placeholder={mode === 'create' ? 'خودکار' : ''}
                required={mode === 'edit'}
              />
            </FormField>
            <FormField label="نام کالا" required htmlFor="p_name">
              <Input id="p_name" value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          </div>

          <FormField label="توضیحات" htmlFor="p_desc">
            <Input id="p_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>

          <FormField label="دسته‌بندی" htmlFor="p_cat">
            <select id="p_cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">بدون دسته‌بندی</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.path || c.name}</option>
              ))}
            </select>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">نوع و قیمت‌گذاری</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="نوع کالا" required htmlFor="p_type">
              <select
                id="p_type" value={productType} onChange={(e) => setProductType(e.target.value as any)}
                disabled={mode === 'edit'}
                className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] disabled:opacity-50')}
              >
                {Object.entries(PRODUCT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </FormField>
            <FormField label="واحد اندازه‌گیری" required htmlFor="p_unit">
              {customUnit ? (
                <div className="flex gap-2">
                  <Input
                    id="p_unit"
                    value={baseUnit}
                    onChange={(e) => setBaseUnit(e.target.value)}
                    placeholder="واحد دلخواه را بنویسید"
                    required
                    autoFocus
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => { setCustomUnit(false); setBaseUnit('عدد'); }}
                  >
                    لیست
                  </Button>
                </div>
              ) : (
                <select
                  id="p_unit"
                  value={baseUnit}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setCustomUnit(true);
                      setBaseUnit('');
                    } else {
                      setBaseUnit(e.target.value);
                    }
                  }}
                  className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]"
                  required
                >
                  {COMMON_UNITS.map((g) => (
                    <optgroup key={g.group} label={g.group}>
                      {g.units.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="__custom__">واحد دیگر (تایپ دستی)…</option>
                </select>
              )}
            </FormField>
          </div>

          <FormField label="روش محاسبه قیمت تمام‌شده" required htmlFor="p_val">
            <select
              id="p_val" value={valuationMethod} onChange={(e) => setValuationMethod(e.target.value as any)}
              disabled={mode === 'edit'}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)] disabled:opacity-50')}
            >
              {Object.entries(VALUATION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            {mode === 'edit' && (
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                <Lock size={10} className="inline me-1" />
                نوع و روش پس از ثبت اولین حرکت قابل تغییر نیست
              </p>
            )}
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">سطوح موجودی</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="حداقل موجودی" htmlFor="p_min">
              <MoneyInput value={minStock} onChange={setMinStock} />
            </FormField>
            <FormField label="نقطه سفارش" htmlFor="p_reorder">
              <MoneyInput value={reorderPoint} onChange={setReorderPoint} />
            </FormField>
          </div>

          <FormField label="نوع ردیابی کالا" htmlFor="p_track">
            <select
              id="p_track" value={trackingMode} onChange={(e) => setTrackingMode(e.target.value as 'none' | 'batch' | 'serial')}
              className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]"
            >
              <option value="none">بدون ردیابی</option>
              <option value="batch">بچ / سری ساخت (با تاریخ انقضا)</option>
              <option value="serial">شماره سریال (هر واحد یکتا)</option>
            </select>
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">
              برای دارو و مواد غذایی «بچ»، برای کالاهای گارانتی‌دار «شماره سریال» را انتخاب کنید
            </p>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">شناسایی و مالیات</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="بارکد" htmlFor="p_barcode">
              <Input id="p_barcode" value={barcode} onChange={(e) => setBarcode(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="SKU" htmlFor="p_sku">
              <Input id="p_sku" value={sku} onChange={(e) => setSku(e.target.value)} dir="ltr" />
            </FormField>
          </div>

          <FormField label="نرخ مالیات (٪)" htmlFor="p_tax">
            <MoneyInput value={taxRate} onChange={setTaxRate} />
          </FormField>
        </CardContent>
      </Card>

      {mode === 'edit' && (
        <div className="flex items-center justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
          <div>
            <span className="text-sm font-medium text-[var(--text-primary)]">کالای فعال</span>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              کالاهای غیرفعال در جستجوها و فرم‌های جدید نمایش داده نمی‌شوند
            </p>
          </div>
          <input
            type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4"
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-4 border-t border-[var(--border-primary)]">
        {mode === 'edit' && (
          <Button
            type="button" variant="ghost"
            iconStart={<Trash2 size={14} />}
            onClick={handleDelete}
            disabled={pending}
          >
            حذف
          </Button>
        )}
        <div className="flex items-center gap-2 ms-auto">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
            بازگشت
          </Button>
          <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
            {mode === 'create' ? 'ساخت کالا' : 'ذخیره تغییرات'}
          </Button>
        </div>
      </div>
    </form>
  );
}
