'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type {
  Attribute, CatalogUnit, PriceList, ProductDetail, ProductListRow, SaveProductRequest, TaxProfile, UnitGroup,
  VariantInfo, VariantInput,
} from './types';

// ── API کاتالوگ کالا ───────────────────────────────────────────────────

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const productsPath = (tenantId: string) => `/tenants/${tenantId}/inventory/products`;

export async function listCatalogProductsAction(tenantId: string, params: ListParams): Promise<ListPage<ProductListRow> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<ProductListRow[]>(`/inventory/products?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}

export async function getProductDetailAction(tenantId: string, id: string): Promise<ActionResult<ProductDetail>> {
  return run(() => apiAuthed<ProductDetail>(`/inventory/products/${id}`, { tenantId }));
}

export async function createProductAction(tenantId: string, body: SaveProductRequest): Promise<ActionResult<ProductDetail>> {
  const r = await run(() => apiAuthed<ProductDetail>('/inventory/products', { tenantId, method: 'POST', body }));
  if (r.status === 'success') revalidatePath(productsPath(tenantId));
  return r;
}

export async function updateProductAction(tenantId: string, id: string, body: SaveProductRequest): Promise<ActionResult<ProductDetail>> {
  const r = await run(() => apiAuthed<ProductDetail>(`/inventory/products/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') revalidatePath(productsPath(tenantId), 'layout');
  return r;
}

export async function deleteProductAction(tenantId: string, id: string): Promise<ActionResult<null>> {
  const r = await run(() => apiAuthed<null>(`/inventory/products/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') revalidatePath(productsPath(tenantId));
  return r;
}

export async function nextProductCodeAction(tenantId: string): Promise<string> {
  try {
    return (await apiAuthed<{ code: string }>('/inventory/products/next-code', { tenantId })).code;
  } catch {
    return '';
  }
}

/** ترکیب‌ها به ترتیب قطعی، با حفظ گونه‌های موجود (بدون ذخیره) */
export async function generateVariantsAction(
  tenantId: string,
  attributes: { attribute_id: string; value_ids: string[] }[],
  existing: VariantInput[],
): Promise<ActionResult<VariantInput[]>> {
  return run(() => apiAuthed<VariantInput[]>('/inventory/products/variants/generate', { tenantId, method: 'POST', body: { attributes, existing } }));
}

export async function searchVariantsAction(tenantId: string, q: string, limit = 20): Promise<ActionResult<VariantInfo[]>> {
  return run(() => apiAuthed<VariantInfo[]>('/inventory/variants/search', { tenantId, query: { q, limit } }));
}

export async function getVariantAction(tenantId: string, id: string): Promise<ActionResult<VariantInfo>> {
  return run(() => apiAuthed<VariantInfo>(`/inventory/variants/${id}`, { tenantId }));
}

// ── فهرست‌های پایه ──────────────────────────────────────────────────────

export async function listUnitsAction(tenantId: string): Promise<ActionResult<CatalogUnit[]>> {
  return run(() => apiAuthed<CatalogUnit[]>('/inventory/units', { tenantId }));
}

export async function createUnitAction(tenantId: string, name: string, group: UnitGroup): Promise<ActionResult<CatalogUnit>> {
  return run(() => apiAuthed<CatalogUnit>('/inventory/units', { tenantId, method: 'POST', body: { name, group } }));
}

export async function listAttributesAction(tenantId: string): Promise<ActionResult<Attribute[]>> {
  return run(() => apiAuthed<Attribute[]>('/inventory/attributes', { tenantId }));
}

export async function saveAttributeAction(
  tenantId: string, id: string | null,
  body: { code: string; name: string; is_active: boolean; values: { id?: string | null; code: string; value: string; is_active: boolean }[] },
): Promise<ActionResult<Attribute>> {
  return run(() => apiAuthed<Attribute>(id ? `/inventory/attributes/${id}` : '/inventory/attributes', { tenantId, method: id ? 'PUT' : 'POST', body }));
}

export async function listTaxProfilesAction(tenantId: string): Promise<ActionResult<TaxProfile[]>> {
  return run(() => apiAuthed<TaxProfile[]>('/inventory/tax-profiles', { tenantId }));
}

export async function saveTaxProfileAction(tenantId: string, id: string | null, body: Omit<TaxProfile, 'id'>): Promise<ActionResult<TaxProfile>> {
  return run(() => apiAuthed<TaxProfile>(id ? `/inventory/tax-profiles/${id}` : '/inventory/tax-profiles', { tenantId, method: id ? 'PUT' : 'POST', body }));
}

export async function listPriceListsAction(tenantId: string): Promise<ActionResult<PriceList[]>> {
  return run(() => apiAuthed<PriceList[]>('/inventory/price-lists', { tenantId }));
}

export async function savePriceListAction(tenantId: string, id: string | null, body: Omit<PriceList, 'id'>): Promise<ActionResult<PriceList>> {
  return run(() => apiAuthed<PriceList>(id ? `/inventory/price-lists/${id}` : '/inventory/price-lists', { tenantId, method: id ? 'PUT' : 'POST', body }));
}

export async function resolvePriceAction(
  tenantId: string, variantId: string, opts: { price_list_id?: string; unit_id?: string; date?: string } = {},
): Promise<ActionResult<{ price: string; price_list_id: string; derived: boolean; from_base_unit: boolean }>> {
  return run(() => apiAuthed('/inventory/prices/resolve', { tenantId, query: { variant_id: variantId, ...opts } }));
}
