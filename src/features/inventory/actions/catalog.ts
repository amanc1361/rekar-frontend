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
} from '../api';
import type { ProductCategory, Product, ProductUnit, InvDocType, InvDocStatus } from '@/types/api';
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
  input: { parent_id?: string | null; name: string; description?: string }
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
  input: { name: string; description?: string }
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

export async function searchProductsAction(tenantId: string, query: string): Promise<ActionResult<Product[]>> {
  try {
    const data = await apiAuthed<Product[]>('/inventory/products/search', {
      tenantId, query: { q: query },
    });
    return { status: 'success', data };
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
