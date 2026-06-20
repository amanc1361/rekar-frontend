'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listPriceListsApi, getPriceListApi, createPriceListApi, updatePriceListApi, deletePriceListApi,
  listItemsApi, upsertItemApi, deleteItemApi, bulkUpsertItemsApi, resolvePriceApi,
  setCustomerPriceListApi,
  listCouponsApi, getCouponApi, createCouponApi, updateCouponApi, deleteCouponApi, validateCouponApi,
  type PriceList, type CreatePriceListRequest,
  type PriceListItem, type UpsertItemRequest,
  type ResolvePriceRequest, type ResolvePriceResponse,
  type Coupon, type CreateCouponRequest,
  type ValidateCouponRequest, type ValidateCouponResponse,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

const revalidate = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/sales/pricing`, 'layout');
};

// ── Price Lists ─────────────────────────────────────────────────

export async function listPriceListsAction(
  tenantId: string, onlyActive?: boolean, search?: string,
): Promise<ActionResult<PriceList[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listPriceListsApi({ accessToken, tenantId }, onlyActive, search);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getPriceListAction(
  tenantId: string, id: string,
): Promise<ActionResult<PriceList>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getPriceListApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createPriceListAction(
  tenantId: string, req: CreatePriceListRequest,
): Promise<ActionResult<PriceList>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createPriceListApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updatePriceListAction(
  tenantId: string, id: string, req: CreatePriceListRequest,
): Promise<ActionResult<PriceList>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updatePriceListApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deletePriceListAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deletePriceListApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Items ──────────────────────────────────────────────────────

export async function listItemsAction(
  tenantId: string, priceListId: string, search?: string,
): Promise<ActionResult<PriceListItem[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listItemsApi({ accessToken, tenantId }, priceListId, search);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function upsertItemAction(
  tenantId: string, priceListId: string, req: UpsertItemRequest,
): Promise<ActionResult<PriceListItem>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await upsertItemApi({ accessToken, tenantId }, priceListId, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteItemAction(
  tenantId: string, priceListId: string, itemId: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteItemApi({ accessToken, tenantId }, priceListId, itemId);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function bulkUpsertItemsAction(
  tenantId: string, priceListId: string, items: UpsertItemRequest[],
): Promise<ActionResult<{ upserted: number }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await bulkUpsertItemsApi({ accessToken, tenantId }, priceListId, items);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function resolvePriceAction(
  tenantId: string, req: ResolvePriceRequest,
): Promise<ActionResult<ResolvePriceResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await resolvePriceApi({ accessToken, tenantId }, req);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function setCustomerPriceListAction(
  tenantId: string, customerId: string, priceListId: string | null,
): Promise<ActionResult<{ updated: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await setCustomerPriceListApi({ accessToken, tenantId }, customerId, priceListId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Coupons ─────────────────────────────────────────────────────

export async function listCouponsAction(
  tenantId: string, onlyActive?: boolean, onlyValid?: boolean, search?: string,
): Promise<ActionResult<Coupon[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listCouponsApi({ accessToken, tenantId }, onlyActive, onlyValid, search);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getCouponAction(
  tenantId: string, id: string,
): Promise<ActionResult<Coupon>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getCouponApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createCouponAction(
  tenantId: string, req: CreateCouponRequest,
): Promise<ActionResult<Coupon>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createCouponApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateCouponAction(
  tenantId: string, id: string, req: CreateCouponRequest,
): Promise<ActionResult<Coupon>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateCouponApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteCouponAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteCouponApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function validateCouponAction(
  tenantId: string, req: ValidateCouponRequest,
): Promise<ActionResult<ValidateCouponResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await validateCouponApi({ accessToken, tenantId }, req);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
