'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import {
  listCategoriesApi, createCategoryApi, updateCategoryApi, deleteCategoryApi,
  listProductsApi, searchProductsApi, getProductApi,
  createProductApi, updateProductApi, deleteProductApi,
  deleteProductImageApi,
  type CreateProductInput, type UpdateProductInput, type ProductUnitInput,
  type ProductImage,
} from '../api';
import type { ProductCategory, Product, ProductUnit, InvDocType, InvDocStatus, ProductOption, OptionKind, OptionRole, PriceDeltaMode, PricingMode, OptionSelection, PriceQuote } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

function errorToResult<T>(e: unknown): ActionResult<T> {
  return { status: 'error', message: getErrorMessage(e) };
}

// ── Categories ──────────────────────────────────────────────────

export async function listCategoriesAction(tenantId: string): Promise<ActionResult<ProductCategory[]>> {
  try {
    const data = await apiAuthed<ProductCategory[]>('/inventory/categories', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function createCategoryAction(
  tenantId: string,
  input: { parent_id?: string | null; code?: string; name: string; description?: string }
): Promise<ActionResult<ProductCategory>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createCategoryApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function updateCategoryAction(
  tenantId: string, id: string,
  input: { code?: string; name: string; description?: string }
): Promise<ActionResult<ProductCategory>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateCategoryApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function deleteCategoryAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteCategoryApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return errorToResult(e);
  }
}

// ── Products ────────────────────────────────────────────────────

export async function listProductsAction(
  tenantId: string,
  opts: { category?: string; type?: string; search?: string; active?: boolean; page?: number; perPage?: number } = {}
): Promise<ActionResult<Product[]> & { meta?: { page: number; per_page: number; total: number } }> {
  try {
    const { data, meta } = await apiAuthedWithMeta<Product[]>('/inventory/products', {
      tenantId,
      query: {
        category: opts.category, type: opts.type, search: opts.search,
        active: opts.active ? 'true' : undefined,
        page: opts.page, per_page: opts.perPage,
      },
    });
    return { status: 'success', data, meta };
  } catch (e) {
    return errorToResult(e);
  }
}

/**
 * searchProductsAction — منبع ProductPicker (فرم فرمول ساخت و دستور تولید؛ تولید در سطح «کالا» کار می‌کند).
 * از جست‌وجوی گونه می‌خواند ولی شناسه‌ی «کالا» (product_id) برمی‌گرداند، هر کالا یک بار؛ شناسه‌ی گونه اینجا
 * فرمول را با شناسه‌ی نامعتبر ثبت می‌کرد («فرمول ساخت یافت نشد»). فاکتورها و ویزیتور انتخابگر گونه‌ی خودشان را دارند.
 * فیلدهای قیمت و مالیات قدیمی پر نمی‌شوند.
 */
export async function searchProductsAction(tenantId: string, query: string): Promise<ActionResult<Product[]>> {
  try {
    const data = await apiAuthed<{ variant_id: string; product_id: string; code: string; name: string; display_name: string; base_unit: string; product_type: string; is_active: boolean }[]>(
      '/inventory/variants/search', { tenantId, query: { q: query } });
    // انتخابگر «کالا» (فرمول ساخت، دستور تولید): شناسه‌ی کالا — نه گونه — و هر کالا یک بار (کالای چندگونه‌ای چند ردیف جست‌وجو دارد)
    const seen = new Set<string>();
    return {
      status: 'success',
      data: data.filter((v) => !seen.has(v.product_id) && !!seen.add(v.product_id))
        .map((v) => ({ id: v.product_id, code: v.code, name: v.name || v.display_name, base_unit: v.base_unit, product_type: v.product_type, is_active: v.is_active }) as Product),
    };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function getProductAction(tenantId: string, id: string): Promise<ActionResult<Product>> {
  try {
    const data = await apiAuthed<Product>(`/inventory/products/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function createProductAction(tenantId: string, input: CreateProductInput): Promise<ActionResult<Product>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createProductApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

/** کد پیشنهادی کالای جدید (بر اساس کد گروه، در صورت وجود) */
export async function nextProductCodeAction(tenantId: string, categoryId?: string | null): Promise<ActionResult<string>> {
  try {
    const q = categoryId ? `?category_id=${encodeURIComponent(categoryId)}` : '';
    const data = await apiAuthed<{ code: string }>(`/inventory/products/next-code${q}`, { tenantId });
    return { status: 'success', data: data.code };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function updateProductAction(tenantId: string, id: string, input: UpdateProductInput): Promise<ActionResult<Product>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateProductApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function deleteProductAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteProductApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return errorToResult(e);
  }
}

// ════════════════════════════════════════════════════════════════
// Phase 4.2: Image upload helpers
// ════════════════════════════════════════════════════════════════

/**
 * getUploadCredentialsAction — token و tenantId را به client برمی‌گرداند
 * (چون upload عکس مستقیم از browser به API می‌رود، نه از server action)
 */
export async function getUploadCredentialsAction(): Promise<
  ActionResult<{ accessToken: string }>
> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  return { status: 'success', data: { accessToken } };
}

export async function deleteProductImageAction(
  tenantId: string, productId: string,
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteProductImageApi({ accessToken, tenantId }, productId);
    return { status: 'success', data: undefined as void };
  } catch (e) {
    return errorToResult(e);
  }
}

// ── Product Units (واحدهای فرعی) ────────────────────────────────

export async function listProductUnitsAction(tenantId: string, productId: string): Promise<ActionResult<ProductUnit[]>> {
  try {
    const data = await apiAuthed<ProductUnit[]>(`/inventory/products/${productId}/units`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function replaceProductUnitsAction(
  tenantId: string, productId: string, units: ProductUnitInput[]
): Promise<ActionResult<ProductUnit[]>> {
  try {
    const data = await apiAuthed<ProductUnit[]>(`/inventory/products/${productId}/units`, {
      tenantId, method: 'PUT', body: { units },
    });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

// ── افزوده‌های محلی: گزینه‌ها، واریانت، گالری، تولید ──────────

export type ProductOptionInput = {
  key: string;
  label: string;
  kind: OptionKind;
  role?: OptionRole;
  is_required: boolean;
  min_value?: string | null;
  max_value?: string | null;
  step_value?: string | null;
  default_value?: string | null;
  unit_label?: string;
  addon_price?: string;
  addon_price_mode?: PriceDeltaMode;
  values?: Array<{ value: string; price_delta?: string; delta_mode?: PriceDeltaMode }>;
};

export async function listVariantsAction(tenantId: string, parentId: string): Promise<ActionResult<Product[]>> {
  try {
    const data = await apiAuthed<Product[]>(`/inventory/products/${parentId}/variants`, { tenantId });
    return { status: 'success', data };
  } catch (e) { return errorToResult(e); }
}

export async function generateVariantsAction(tenantId: string, parentId: string, optionKeys: string[] = []): Promise<ActionResult<Product[]>> {
  try {
    const data = await apiAuthed<Product[]>(`/inventory/products/${parentId}/variants/generate`, {
      tenantId, method: 'POST', body: { option_keys: optionKeys },
    });
    return { status: 'success', data };
  } catch (e) { return errorToResult(e); }
}

export async function updateVariantAction(tenantId: string, variantId: string, input: { barcode: string; is_active: boolean }): Promise<ActionResult<{ ok: boolean }>> {
  try {
    const data = await apiAuthed<{ ok: boolean }>(`/inventory/products/variants/${variantId}`, { tenantId, method: 'PATCH', body: input });
    return { status: 'success', data };
  } catch (e) { return errorToResult(e); }
}

export async function listGalleryImagesAction(tenantId: string, productId: string): Promise<ActionResult<ProductImage[]>> {
  try {
    const data = await apiAuthed<ProductImage[]>(`/inventory/products/${productId}/images`, { tenantId });
    return { status: 'success', data };
  } catch (e) { return errorToResult(e); }
}

export async function deleteGalleryImageAction(tenantId: string, imageId: string): Promise<ActionResult<void>> {
  try {
    await apiAuthed(`/inventory/products/images/${imageId}`, { tenantId, method: 'DELETE' });
    return { status: 'success', data: undefined as void };
  } catch (e) { return errorToResult(e); }
}

export async function setPrimaryGalleryImageAction(tenantId: string, productId: string, imageId: string): Promise<ActionResult<void>> {
  try {
    await apiAuthed(`/inventory/products/images/${imageId}/primary`, { tenantId, method: 'PUT', body: { product_id: productId } });
    return { status: 'success', data: undefined as void };
  } catch (e) { return errorToResult(e); }
}

export async function reorderGalleryImagesAction(tenantId: string, productId: string, ids: string[]): Promise<ActionResult<void>> {
  try {
    await apiAuthed(`/inventory/products/${productId}/images/order`, { tenantId, method: 'PUT', body: { ids } });
    return { status: 'success', data: undefined as void };
  } catch (e) { return errorToResult(e); }
}

export async function replaceProductOptionsAction(
  tenantId: string, productId: string, options: ProductOptionInput[],
): Promise<ActionResult<ProductOption[]>> {
  try {
    const data = await apiAuthed<ProductOption[]>(`/inventory/products/${productId}/options`, {
      tenantId, method: 'PUT', body: { options },
    });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function updateProductPricingAction(
  tenantId: string, productId: string,
  input: { pricing_mode: PricingMode; base_price: string; pricing_unit_label?: string },
): Promise<ActionResult<Product>> {
  try {
    const data = await apiAuthed<Product>(`/inventory/products/${productId}/pricing`, {
      tenantId, method: 'PUT', body: input,
    });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

export async function priceQuoteAction(
  tenantId: string, productId: string, selections: OptionSelection[],
): Promise<ActionResult<PriceQuote>> {
  try {
    const data = await apiAuthed<PriceQuote>(`/inventory/products/${productId}/price-quote`, {
      tenantId, method: 'POST', body: { selections },
    });
    return { status: 'success', data };
  } catch (e) {
    return errorToResult(e);
  }
}

/** updateProductionModeAction — «ساخت بر اساس سفارش» */
export async function updateProductionModeAction(
  tenantId: string, productId: string,
  input: { production_mode: 'none' | 'on_order' | 'manual'; mto_quantity_source?: 'quantity' | 'base_units' },
): Promise<ActionResult<Product>> {
  try {
    const data = await apiAuthed<Product>(`/inventory/products/${productId}/production-mode`, {
      tenantId, method: 'PUT', body: input,
    });
    return { status: 'success', data };
  } catch (e) { return errorToResult(e); }
}
