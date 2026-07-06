'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, Plus, Trash2, Search, Package } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import {
  createPriceListAction, updatePriceListAction,
  upsertItemAction, deleteItemAction, listItemsAction,
} from '@/features/pricing/actions';
import { listProductsAction } from '@/features/inventory/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type {
  PriceList, PriceListItem, CreatePriceListRequest, PricingMethod,
} from '@/features/pricing/api';
import type { Product } from '@/types/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  initialList?: PriceList;
  initialItems?: PriceListItem[];
};

export function PriceListFormClient({ tenantId, mode, initialList, initialItems }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<CreatePriceListRequest>(() => {
    if (mode === 'edit' && initialList) {
      return {
        name: initialList.name,
        code: initialList.code,
        description: initialList.description,
        default_pricing_method: initialList.default_pricing_method,
        currency_code: initialList.currency_code,
        fallback_to_product_price: initialList.fallback_to_product_price,
        is_active: initialList.is_active,
        is_default: initialList.is_default,
        valid_from: initialList.valid_from,
        valid_to: initialList.valid_to,
      };
    }
    return {
      name: '',
      code: '',
      description: '',
      default_pricing_method: 'absolute',
      currency_code: 'IRR',
      fallback_to_product_price: true,
      is_active: true,
      is_default: false,
      valid_from: '',
      valid_to: '',
    };
  });
  const [items, setItems] = useState<PriceListItem[]>(initialItems || []);
  const [savedListId, setSavedListId] = useState<string | null>(
    mode === 'edit' && initialList ? initialList.id : null
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSaveHeader = () => {
    if (!form.name.trim()) {
      setError('نام لیست الزامی است'); return;
    }
    setError(null);
    startTransition(async () => {
      const r = mode === 'create'
        ? await createPriceListAction(tenantId, form)
        : await updatePriceListAction(tenantId, initialList!.id, form);
      if (r.status === 'error') { setError(r.message); return; }
      if (mode === 'create') {
        // بعد از ساخت، به edit redirect می‌کنیم تا items قابل اضافه‌کردن باشد
        router.push(`/tenants/${tenantId}/sales/pricing/lists/${r.data.id}/edit`);
      } else {
        // refresh
        router.refresh();
      }
    });
  };

  const refreshItems = async () => {
    if (!savedListId) return;
    const r = await listItemsAction(tenantId, savedListId);
    if (r.status === 'success') setItems(r.data);
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {mode === 'create' ? 'لیست قیمت جدید' : `ویرایش: ${initialList?.name}`}
        </h1>
        <Link href={`/tenants/${tenantId}/sales/pricing/lists`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Header Form */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اطلاعات لیست</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                نام <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                type="text" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={pending}
                placeholder="مثلاً: قیمت عمده‌فروشی"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">کد</label>
              <input
                type="text" value={form.code || ''}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                disabled={pending} dir="ltr"
                placeholder="مثلاً: WHOLESALE"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">روش قیمت‌گذاری پیش‌فرض</label>
              <select
                value={form.default_pricing_method}
                onChange={(e) => setForm({ ...form, default_pricing_method: e.target.value as PricingMethod })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                <option value="absolute">مطلق (مبلغ ثابت)</option>
                <option value="formula">فرمول (روی قیمت پایه)</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-2 cursor-pointer text-sm mt-6">
                <input
                  type="checkbox" checked={form.fallback_to_product_price}
                  onChange={(e) => setForm({ ...form, fallback_to_product_price: e.target.checked })}
                  disabled={pending}
                  className="w-4 h-4"
                />
                اگر محصول در لیست نبود، قیمت پایه‌ی محصول استفاده شود
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">از تاریخ (اختیاری)</label>
              <JalaliDateInput value={form.valid_from || ''}
                onChange={(value) => setForm({ ...form, valid_from: value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تا تاریخ (اختیاری)</label>
              <JalaliDateInput value={form.valid_to || ''}
                onChange={(value) => setForm({ ...form, valid_to: value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="checkbox" checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                disabled={pending}
                className="w-4 h-4"
              />
              فعال
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="checkbox" checked={form.is_default}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                disabled={pending}
                className="w-4 h-4"
              />
              لیست پیش‌فرض (برای مشتریانی که لیست خاصی ندارند)
            </label>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="primary" onClick={handleSaveHeader} loading={pending}
          iconStart={<Save size={14} />}
        >
          {mode === 'create' ? 'ساخت لیست و افزودن محصولات' : 'ذخیره تغییرات'}
        </Button>
      </div>

      {/* Items Section — فقط در edit mode */}
      {savedListId && (
        <ItemsSection
          tenantId={tenantId}
          priceListId={savedListId}
          defaultMethod={form.default_pricing_method}
          items={items}
          onChange={refreshItems}
        />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// Items Section — مدیریت قیمت per محصول
// ════════════════════════════════════════════════════════════════

function ItemsSection({
  tenantId, priceListId, defaultMethod, items, onChange,
}: {
  tenantId: string;
  priceListId: string;
  defaultMethod: PricingMethod;
  items: PriceListItem[];
  onChange: () => void;
}) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (itemId: string, productName: string) => {
    if (!await confirmAction(`قیمت "${productName}" حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteItemAction(tenantId, priceListId, itemId);
      if (r.status === 'error') { setError(r.message); return; }
      onChange();
    });
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Package size={14} />
            قیمت‌های محصولات
            <Badge variant="default" size="sm">{toFa(items.length)}</Badge>
          </h3>
          <Button
            variant="primary" size="sm"
            iconStart={<Plus size={11} />}
            onClick={() => setShowAddDialog(true)}
          >
            افزودن محصول
          </Button>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {items.length === 0 ? (
          <div className="py-8 text-center">
            <Package size={28} className="mx-auto text-[var(--text-tertiary)] mb-2 opacity-50" />
            <p className="text-sm text-[var(--text-secondary)]">
              هنوز محصولی به این لیست اضافه نشده
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-2 text-start">کد</th>
                  <th className="p-2 text-start">محصول</th>
                  <th className="p-2 text-start">روش</th>
                  <th className="p-2 text-end">قیمت / فرمول</th>
                  <th className="p-2 text-end">حداقل مقدار</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  // محاسبه قیمت نمایشی — فقط اگر absolute باشد می‌دانیم
                  // در formula، base_price از products نمی‌آید (محصول قیمت پایه ثابت ندارد)
                  let computedPrice: string | null = null;
                  if (it.pricing_method === 'absolute' && it.absolute_price) {
                    computedPrice = it.absolute_price;
                  }
                  const hasBase = Number(it.base_price) > 0;
                  return (
                    <tr key={it.id} className="border-b border-[var(--border-primary)] last:border-0">
                      <td className="p-2 text-xs tabular-nums" dir="ltr">{it.product_code}</td>
                      <td className="p-2 text-xs">{it.product_name}</td>
                      <td className="p-2 text-xs">
                        <Badge variant="default" size="sm">
                          {it.pricing_method === 'absolute' ? 'مطلق' : 'فرمول'}
                        </Badge>
                      </td>
                      <td className="p-2 text-end tabular-nums text-xs">
                        {it.pricing_method === 'absolute' && it.absolute_price ? (
                          <span className="font-medium">{formatNumber(it.absolute_price)}</span>
                        ) : it.pricing_method === 'formula' ? (
                          <span className="text-[var(--text-tertiary)]" dir="ltr">
                            × {toFa(it.formula_multiplier || '1')}
                            {it.formula_offset && Number(it.formula_offset) !== 0 && (
                              <> {Number(it.formula_offset) > 0 ? '+' : ''}{toFa(it.formula_offset)}</>
                            )}
                          </span>
                        ) : (
                          <span className="text-[var(--text-tertiary)]">—</span>
                        )}
                      </td>
                      <td className="p-2 text-end tabular-nums text-xs">
                        {Number(it.min_quantity) > 0 ? toFa(it.min_quantity) : <span className="text-[var(--text-tertiary)]">—</span>}
                      </td>
                      <td className="p-2">
                        <button
                          type="button" title="حذف"
                          onClick={() => handleDelete(it.id, it.product_name)} disabled={pending}
                          className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                        >
                          <Trash2 size={11} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {showAddDialog && (
          <AddItemDialog
            tenantId={tenantId}
            priceListId={priceListId}
            defaultMethod={defaultMethod}
            existingProductIds={new Set(items.map((i) => i.product_id))}
            onClose={() => setShowAddDialog(false)}
            onAdded={() => {
              setShowAddDialog(false);
              onChange();
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// Add Item Dialog
// ════════════════════════════════════════════════════════════════

function AddItemDialog({
  tenantId, priceListId, defaultMethod, existingProductIds, onClose, onAdded,
}: {
  tenantId: string;
  priceListId: string;
  defaultMethod: PricingMethod;
  existingProductIds: Set<string>;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [method, setMethod] = useState<PricingMethod>(defaultMethod);
  const [absolutePrice, setAbsolutePrice] = useState('');
  const [multiplier, setMultiplier] = useState('');
  const [offset, setOffset] = useState('');
  const [minQuantity, setMinQuantity] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Fetch products
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await listProductsAction(tenantId, { active: true });
      if (cancelled) return;
      if (r.status === 'success') setProducts(r.data);
    })();
    return () => { cancelled = true; };
  }, [tenantId]);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products
      .filter((p) => !existingProductIds.has(p.id))
      .filter((p) => {
        if (!q) return true;
        return p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
      })
      .slice(0, 50);
  }, [products, existingProductIds, search]);

  const handleAdd = () => {
    if (!selectedProduct) { setError('محصول را انتخاب کنید'); return; }
    if (method === 'absolute' && !absolutePrice) {
      setError('قیمت مطلق را وارد کنید'); return;
    }
    if (method === 'formula' && !multiplier && !offset) {
      setError('حداقل یکی از ضریب یا offset را وارد کنید'); return;
    }
    setError(null);
    startTransition(async () => {
      const r = await upsertItemAction(tenantId, priceListId, {
        product_id: selectedProduct.id,
        pricing_method: method,
        absolute_price: method === 'absolute' ? absolutePrice : null,
        formula_multiplier: method === 'formula' ? (multiplier || null) : null,
        formula_offset: method === 'formula' ? (offset || null) : null,
        min_quantity: minQuantity || '0',
      });
      if (r.status === 'error') { setError(r.message); return; }
      onAdded();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e: any) => e.stopPropagation()}>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">افزودن محصول به لیست</h3>
            <button onClick={onClose} className="text-[var(--text-tertiary)]">
              <X size={14} />
            </button>
          </div>

          {/* Product Search */}
          {!selectedProduct ? (
            <>
              <div className="relative">
                <Search size={12} className="absolute top-1/2 -translate-y-1/2 right-3 text-[var(--text-tertiary)]" />
                <input
                  type="text" value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجوی محصول..."
                  className="w-full h-9 ps-9 pe-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
                />
              </div>
              <div className="max-h-64 overflow-y-auto border border-[var(--border-primary)] rounded-md">
                {filteredProducts.length === 0 ? (
                  <p className="p-3 text-xs text-[var(--text-tertiary)] text-center">
                    محصولی یافت نشد یا همه به لیست اضافه شده‌اند
                  </p>
                ) : (
                  filteredProducts.map((p) => (
                    <button
                      key={p.id} type="button"
                      onClick={() => setSelectedProduct(p)}
                      className="w-full text-start p-2.5 border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--bg-secondary)]/40 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium tabular-nums" dir="ltr">{p.code}</span>
                        <span>—</span>
                        <span>{p.name}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between p-3 bg-[var(--bg-secondary)]/40 rounded-md">
                <div className="text-sm">
                  <p className="font-medium">{selectedProduct.name}</p>
                  <p className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
                    {selectedProduct.code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="text-xs text-[var(--accent,#3b82f6)] hover:underline"
                >
                  تغییر
                </button>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-tertiary)] mb-1">روش قیمت‌گذاری</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod('absolute')}
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                      method === 'absolute'
                        ? 'bg-[var(--accent,#3b82f6)] text-white'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                    }`}
                  >
                    مطلق (مبلغ ثابت)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('formula')}
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                      method === 'formula'
                        ? 'bg-[var(--accent,#3b82f6)] text-white'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                    }`}
                  >
                    فرمول (روی قیمت پایه)
                  </button>
                </div>
              </div>

              {method === 'absolute' ? (
                <div>
                  <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                    قیمت مطلق (ریال) <span className="text-[var(--danger)]">*</span>
                  </label>
                  <input
                    type="number" min={0} value={absolutePrice} dir="ltr"
                    onChange={(e) => setAbsolutePrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
                  />
                </div>
              ) : (
                <>
                  <Alert variant="info">
                    <div className="text-xs">
                      فرمول: <code dir="ltr">قیمت = پایه × ضریب + offset</code>
                      <div className="mt-1 space-y-0.5 text-[var(--text-tertiary)]">
                        <div>• ۱۰٪ تخفیف: ضریب = ۰٫۹</div>
                        <div>• ۱۰٪ افزایش: ضریب = ۱٫۱</div>
                        <div>• ۱۰۰۰ ریال کم: ضریب=۱، offset=-۱۰۰۰</div>
                      </div>
                    </div>
                  </Alert>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-tertiary)] mb-1">ضریب</label>
                      <input
                        type="number" step="0.001" value={multiplier} dir="ltr"
                        onChange={(e) => setMultiplier(e.target.value)}
                        placeholder="مثلاً 0.9"
                        className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--text-tertiary)] mb-1">offset (ریال)</label>
                      <input
                        type="number" value={offset} dir="ltr"
                        onChange={(e) => setOffset(e.target.value)}
                        placeholder="مثبت یا منفی"
                        className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                  حداقل مقدار (برای bulk pricing)
                </label>
                <input
                  type="number" min={0} step="0.01" value={minQuantity} dir="ltr"
                  onChange={(e) => setMinQuantity(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
                />
                <p className="text-xs text-[var(--text-tertiary)] mt-1">
                  ۰ = هر مقدار. می‌توانید چند ردیف per محصول با حداقل‌های مختلف داشته باشید
                </p>
              </div>

              {error && <Alert variant="danger">{error}</Alert>}

              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" onClick={onClose}>انصراف</Button>
                <Button
                  variant="primary" onClick={handleAdd} loading={pending}
                  iconStart={<Save size={14} />}
                >
                  افزودن
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
